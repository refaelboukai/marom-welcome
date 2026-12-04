import * as XLSX from "xlsx";

export const NARRATIVE_FILE_ACCEPT = ".pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

export function isNarrativeSpreadsheet(filename: string): boolean {
  return /\.(xlsx|xls)$/i.test(filename);
}

/** Keep sheet names and row boundaries so student summaries cannot blend together. */
export function extractNarrativeSpreadsheet(data: ArrayBuffer): string {
  const workbook = XLSX.read(data, { type: "array" });
  const sections = workbook.SheetNames.flatMap((name) => {
    const sheet = workbook.Sheets[name];
    if (!sheet) return [];
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1, raw: false, defval: "", blankrows: false,
    }).filter((row) => row.some((cell) => String(cell).trim()));
    if (!rows.length) return [];
    return [`גיליון: ${name}\n${rows.map((row) => JSON.stringify(row)).join("\n")}`];
  });
  if (!sections.length) throw new Error("קובץ האקסל ריק — לא נמצאו נתונים בגיליונות.");
  return sections.join("\n\n");
}

// ---------- Large workbooks: collect each student's rows locally ----------

export interface RosterStudent { id: string; name: string; }
export interface StudentMaterial { studentId: string; studentName: string; material: string; rowCount: number; }
export interface GroupedWorkbook { students: StudentMaterial[]; unmatchedNames: string[]; hasStudentColumn: boolean; }

const LONG_CELL = 60;
const MAX_CELL_CHARS = 2500;
const MAX_SHEET_CHARS = 6000;
export const MAX_STUDENT_MATERIAL_CHARS = 18000;

function nameTokens(name: string): string[] {
  return String(name || "").replace(/[׳'"״`.,()]/g, "").split(/[\s\-–]+/).map((t) => t.trim()).filter(Boolean);
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** Match a name from the file to one roster student: exact, then contained name, then one-letter spelling variants. Ambiguous names match nobody. */
export function matchStudentName(raw: string, roster: RosterStudent[]): RosterStudent | null {
  const tokens = nameTokens(raw);
  if (tokens.length < 2) return null;
  const key = tokens.join(" ");
  const withTokens = roster.map((s) => ({ s, t: nameTokens(s.name) })).filter((x) => x.t.length >= 2);
  const only = (list: typeof withTokens) => (list.length === 1 ? list[0].s : null);

  const exact = withTokens.filter((x) => x.t.join(" ") === key);
  if (exact.length) return only(exact);
  const contained = withTokens.filter((x) => {
    const [small, big] = x.t.length <= tokens.length ? [x.t, tokens] : [tokens, x.t];
    return small.every((t) => big.includes(t));
  });
  if (contained.length) return only(contained);
  const close = withTokens.filter((x) => x.t.length === tokens.length && x.t.every((t, i) => editDistance(t, tokens[i]) <= 1));
  return only(close);
}

function studentNamesInCell(header: string, cell: string): string[] {
  const value = String(cell || "").trim();
  if (!value) return [];
  if (/מעורבים/.test(header)) {
    const m = value.match(/תלמידים\s*:\s*([^|]*)/);
    if (!m) return [];
    return m[1].split(/[,،;]/).map((n) => n.trim()).filter(Boolean);
  }
  return [value];
}

function findStudentColumn(headers: string[]): number {
  const clean = headers.map((h) => String(h || "").trim());
  let idx = clean.findIndex((h) => /^תלמיד(\/ה|ה)?$/.test(h) || /^שם (ה)?תלמיד/.test(h) || h === "שם מלא" || h === "שם");
  if (idx === -1) idx = clean.findIndex((h) => /מעורבים/.test(h));
  return idx;
}

/** Turn one student's rows in one sheet into a short digest: counts for repeated short values, most recent text for long ones. */
function digestSheet(sheetName: string, headers: string[], rows: string[][], skipCol: number): string {
  const lines: string[] = [];
  const dateCol = headers.findIndex((h) => /^תאריך/.test(String(h).trim()));
  headers.forEach((header, col) => {
    if (col === skipCol || col === dateCol) return;
    const values = rows.map((r) => String(r[col] ?? "").trim()).map((v, i) => ({ v, date: dateCol >= 0 ? String(rows[i][dateCol] ?? "").trim() : "" })).filter((x) => x.v);
    if (!values.length) return;
    const label = String(header || `עמודה ${col + 1}`).trim();
    const longOnes = values.filter((x) => x.v.length > LONG_CELL);
    if (longOnes.length) {
      longOnes.slice(0, 5).forEach((x) => {
        const text = x.v.length > MAX_CELL_CHARS ? x.v.slice(0, MAX_CELL_CHARS) + "…" : x.v;
        lines.push(`${label}${x.date ? ` (${x.date})` : ""}: ${text}`);
      });
      if (longOnes.length > 5) lines.push(`(${label}: עוד ${longOnes.length - 5} רשומות ישנות יותר לא נכללו)`);
    }
    const shortOnes = values.filter((x) => x.v.length <= LONG_CELL);
    if (shortOnes.length) {
      const counts = new Map<string, number>();
      shortOnes.forEach((x) => counts.set(x.v, (counts.get(x.v) || 0) + 1));
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
      lines.push(`${label}: ${top.map(([v, n]) => (n > 1 ? `${v} ×${n}` : v)).join(" | ")}`);
    }
  });
  if (!lines.length) return "";
  let body = lines.join("\n");
  if (body.length > MAX_SHEET_CHARS) body = body.slice(0, MAX_SHEET_CHARS) + "…";
  return `### ${sheetName} (${rows.length} רשומות)\n${body}`;
}

/**
 * Reads a workbook and gathers, per roster student, a compact digest of every sheet row that names them.
 * Sheets without a student column (school-wide lists, contact details) are left out.
 */
export function groupSpreadsheetByStudent(data: ArrayBuffer, roster: RosterStudent[]): GroupedWorkbook {
  const workbook = XLSX.read(data, { type: "array" });
  const perStudent = new Map<string, { sections: string[]; rowCount: number }>();
  const unmatched = new Set<string>();
  const matchCache = new Map<string, RosterStudent | null>();
  let hasStudentColumn = false;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: "", blankrows: false });
    if (rows.length < 2) continue;
    const headers = rows[0].map((h) => String(h ?? ""));
    const col = findStudentColumn(headers);
    if (col === -1) continue;
    hasStudentColumn = true;
    const byStudent = new Map<string, string[][]>();
    for (const row of rows.slice(1)) {
      for (const name of studentNamesInCell(headers[col], String(row[col] ?? ""))) {
        if (!matchCache.has(name)) matchCache.set(name, matchStudentName(name, roster));
        const student = matchCache.get(name);
        if (!student) { if (/תלמיד/.test(headers[col])) unmatched.add(name); continue; }
        if (!byStudent.has(student.id)) byStudent.set(student.id, []);
        byStudent.get(student.id)!.push(row.map((c) => String(c ?? "")));
      }
    }
    for (const [id, studentRows] of byStudent) {
      const section = digestSheet(sheetName, headers, studentRows, /מעורבים/.test(headers[col]) ? -1 : col);
      if (!section) continue;
      const entry = perStudent.get(id) || { sections: [], rowCount: 0 };
      entry.sections.push(section);
      entry.rowCount += studentRows.length;
      perStudent.set(id, entry);
    }
  }

  const students = roster.filter((s) => perStudent.has(s.id)).map((s) => {
    const entry = perStudent.get(s.id)!;
    // Text-rich sheets first, so the size cap drops attendance-style tallies last.
    // ID and phone numbers are never needed for a placement summary.
    let material = [...entry.sections].sort((a, b) => b.length - a.length).join("\n\n")
      .replace(/0\d{1,2}[- ]?\d{7}|\b\d{8,9}\b/g, "[הוסר]");
    if (material.length > MAX_STUDENT_MATERIAL_CHARS) material = material.slice(0, MAX_STUDENT_MATERIAL_CHARS) + "…";
    return { studentId: s.id, studentName: s.name, material, rowCount: entry.rowCount };
  });
  return { students, unmatchedNames: [...unmatched].filter((n) => n !== "לא ידוע"), hasStudentColumn };
}

/** Split long text on line boundaries so each part stays small enough to process reliably. */
export function chunkNarrativeText(text: string, maxChars = 30000): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const line of text.split("\n")) {
    const piece = line.length > maxChars ? line.slice(0, maxChars) : line;
    if (current && current.length + piece.length + 1 > maxChars) { chunks.push(current); current = ""; }
    current += (current ? "\n" : "") + piece;
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}
