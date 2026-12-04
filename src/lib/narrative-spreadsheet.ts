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