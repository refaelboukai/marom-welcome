import logo from "@/assets/logo.jpeg";
import type { ClassAggregate, ClassSnapshot } from "@/lib/class-aggregations";
import { QOL_SUBDOMAIN_LABELS, LC_SUBDOMAIN_LABELS } from "@/lib/types";
import type { DocumentOutputOptions } from "@/lib/print-document";

export interface ReportMove { kind: "move" | "swap"; studentId: string; toClassKey: string; swapWithStudentId: string; rationale: string; priority: "high" | "medium" | "low"; }
export interface ReportOverall {
  overview: string;
  schoolSocial: string[]; schoolEmotional: string[]; schoolLearning: string[];
  classes: Array<{ classKey: string; picture: string; strengths: string[]; concerns: string[]; social: string[]; emotional: string[]; learning: string[] }>;
  moves: ReportMove[];
  groups: Array<{ name: string; focus: string; studentIds: string[]; format: string; rationale: string }>;
  integrations: Array<{ studentId: string; activity: string; withClassKey: string; rationale: string }>;
  flags: string[];
}
export interface ReportStudent { studentId: string; picture: string; social: string; emotional: string; learning: string; }
export interface ReportClassData { key: string; label: string; teacher?: string; teacherGrades: string[]; aggregate: ClassAggregate; snapshot: ClassSnapshot; }
export interface PlacementReport { createdAt: string; overall: ReportOverall; students: ReportStudent[]; classes: ReportClassData[]; }

const DOMAINS: Array<[string, string]> = [
  ["qualityOfLife", "איכות חיים"], ["selfEfficacy", "מסוגלות עצמית"], ["locusOfControl", "מיקוד שליטה"],
  ["cognitiveFlexibility", "גמישות קוגניטיבית"], ["learningCharacteristics", "מאפייני למידה"],
];

const gradeLetters = (g: string) => (g || "").replace(/[^א-ת]/g, "");

/**
 * Whether a student's grade fits the grades the class teacher teaches.
 * Returns null when it cannot be told (no grade on the student or none set for the class).
 */
export function gradeFit(studentGrade: string | undefined, classGrades: string[] | undefined): boolean | null {
  const g = gradeLetters(studentGrade || "");
  const list = (classGrades || []).map(gradeLetters).filter(Boolean);
  if (!g || list.length === 0) return null;
  return list.includes(g);
}

/** Average of the given values, ignoring missing (0 or negative) ones. 0 when none. */
export function meanOf(values: number[]): number {
  const v = values.filter((x) => x > 0);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : 0;
}

/** School-wide average of each questionnaire domain across all students with data. */
export function schoolAverages(classes: ReportClassData[]): Record<string, number> {
  const all = classes.flatMap((c) => c.aggregate.studentProfiles);
  return Object.fromEntries(DOMAINS.map(([k]) => [k, meanOf(all.map((p) => p.scores[k] ?? 0))]));
}

/* ---------- document ---------- */
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const G = "#2f7d68", INK = "#1f2937", MUTE = "#6b7280", LINE = "#dfe7e4";
const tone = (v: number) => v <= 0 ? ["#f3f4f6", MUTE] : v < 2.5 ? ["#fdecea", "#b4483c"] : v < 3.5 ? ["#fdf5e2", "#96690f"] : ["#e6f4ee", "#256b57"];
const score = (v: number) => { const [bg, fg] = tone(v); return `<span style="display:inline-block;min-width:34px;padding:2px 6px;border-radius:6px;background:${bg};color:${fg};font-weight:700;text-align:center;">${v > 0 ? v.toFixed(1) : "—"}</span>`; };
const bar = (label: string, v: number, labelWidth = 150) => { const [, fg] = tone(v); return `<div style="display:flex;align-items:center;gap:8px;margin:3px 0;font-size:11px;"><span style="width:${labelWidth}px;flex-shrink:0;">${esc(label)}</span><span style="flex:1;height:8px;background:#eef2f1;border-radius:4px;overflow:hidden;"><span style="display:block;height:8px;width:${Math.max(0, Math.min(100, (v / 5) * 100))}%;background:${fg};border-radius:4px;"></span></span><span style="width:30px;font-weight:700;color:${fg};">${v > 0 ? v.toFixed(1) : "—"}</span></div>`; };
const h2 = (t: string) => `<h2 style="font-size:16px;color:${G};margin:0 0 8px;padding-bottom:5px;border-bottom:2px solid ${G};">${esc(t)}</h2>`;
const card = (inner: string, bg = "#fff") => `<div style="border:1px solid ${LINE};border-radius:10px;padding:11px 13px;margin-bottom:9px;background:${bg};">${inner}</div>`;
const list = (title: string, items: string[], color = INK) => items?.length ? `<div style="margin-top:6px;"><div style="font-weight:700;font-size:11.5px;color:${color};margin-bottom:2px;">${esc(title)}</div>${items.map((i) => `<div style="font-size:11.5px;padding-right:10px;">• ${esc(i)}</div>`).join("")}</div>` : "";
const chip = (t: string, bg = "#eef2f1", fg = INK) => `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${bg};color:${fg};font-size:10.5px;font-weight:600;margin-left:4px;">${esc(t)}</span>`;
const PRIORITY: Record<string, string> = { high: "עדיפות גבוהה", medium: "עדיפות בינונית", low: "עדיפות נמוכה" };

/** The report as a list of blocks; each block is kept whole on a page. */
export function buildReportBlocks(r: PlacementReport): string[] {
  const { overall: o, classes } = r;
  const label = new Map(classes.map((c) => [c.key, c.label]));
  const byKey = new Map(classes.map((c) => [c.key, c]));
  const student = new Map(classes.flatMap((c) => c.aggregate.studentProfiles.map((p) => [p.id, { ...p, classKey: c.key }] as const)));
  const name = (id: string) => student.get(id)?.name || "";
  const total = classes.reduce((n, c) => n + c.aggregate.studentCount, 0);
  const school = schoolAverages(classes);
  const th = `padding:5px 4px;border-bottom:2px solid ${G};font-size:10.5px;text-align:center;color:${G};`;
  const td = `padding:4px;border-bottom:1px solid ${LINE};font-size:11px;text-align:center;`;
  const blocks: string[] = [];
  // A section heading always travels with the first card after it, so it is never left alone at the foot of a page.
  let pending = "";
  const head = (t: string) => { pending = h2(t); };
  const push = (html: string) => { blocks.push(pending + html); pending = ""; };

  blocks.push(`<div style="background:${G};color:#fff;border-radius:12px;padding:18px 20px;margin-bottom:10px;">
    <div style="font-size:22px;font-weight:800;">דוח מקיף — תמונת מצב כיתות והצעות לעבודה</div>
    <div style="font-size:12px;opacity:.9;margin-top:4px;">מרום בית אקשטיין · הופק ב־${esc(new Date(r.createdAt).toLocaleDateString("he-IL"))} · ${classes.length} כיתות · ${total} תלמידים</div>
  </div>${card(`<div style="font-weight:700;margin-bottom:4px;">תמונת מצב כללית</div><div style="font-size:12px;">${esc(o.overview)}</div>`, "#f6faf8")}
  <div style="font-size:10.5px;color:${MUTE};margin-bottom:8px;">המדדים מבוססים על שאלוני התלמידים וההורים בסולם 1–5 (גבוה = מצב טוב יותר). ההצעות נשענות על המדדים ועל הסיכומים המילוליים, והן חומר לדיון צוותי — לא החלטה.</div>`);

  blocks.push(`${h2("מדדי השאלונים — כלל בית הספר")}${card(DOMAINS.map(([k, l]) => bar(l, school[k])).join(""))}`);

  blocks.push(`${h2("מדדי הכיתות — השוואה")}<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><thead><tr>
    <th style="${th}text-align:right;">כיתה</th><th style="${th}">תלמידים</th>${DOMAINS.map(([, l]) => `<th style="${th}">${l}</th>`).join("")}<th style="${th}">לכידות</th><th style="${th}">בסיכון</th></tr></thead><tbody>
    ${classes.map((c) => `<tr><td style="${td}text-align:right;font-weight:700;">${esc(c.label)}</td><td style="${td}">${c.aggregate.studentCount}</td>${DOMAINS.map(([k]) => `<td style="${td}">${score(c.aggregate.avgScores[k] || 0)}</td>`).join("")}<td style="${td}">${c.snapshot.cohesion}%</td><td style="${td}">${c.snapshot.riskPercent}%</td></tr>`).join("")}
    <tr><td style="${td}text-align:right;font-weight:800;">כלל בית הספר</td><td style="${td}font-weight:700;">${total}</td>${DOMAINS.map(([k]) => `<td style="${td}">${score(school[k])}</td>`).join("")}<td style="${td}">—</td><td style="${td}">—</td></tr>
    </tbody></table>`);

  const three = (s: string[], e: string[], l: string[]) => `${list("הצעות חברתיות", s, "#256b57")}${list("הצעות רגשיות", e, "#7a4f9a")}${list("הצעות לימודיות", l, "#2c5f8a")}`;
  if (o.schoolSocial.length + o.schoolEmotional.length + o.schoolLearning.length > 0)
    blocks.push(`${h2("הצעות רוחביות לבית הספר")}${card(three(o.schoolSocial, o.schoolEmotional, o.schoolLearning))}`);

  // per class
  for (const c of classes) {
    const a = c.aggregate, s = c.snapshot, t = o.classes.find((x) => x.classKey === c.key);
    const grades = Object.entries(a.gradeDistribution).filter(([k]) => k !== "—").map(([k, n]) => `${k} (${n})`).join(", ");
    const qol = Object.entries(a.avgQol).filter(([, v]) => v > 0);
    const lc = Object.entries(a.avgLearning).filter(([, v]) => v > 0);
    blocks.push(`${h2(`כיתה: ${c.label}`)}${card(`
      <div style="margin-bottom:6px;">${c.teacher ? chip(`מחנכ/ת: ${c.teacher}`) : ""}${chip(`${a.studentCount} תלמידים`)}${chip(s.genderBalance)}${grades ? chip(`שכבות: ${grades}`) : ""}${chip(`לכידות ${s.cohesion}%`, "#e6f4ee", "#256b57")}${chip(`מגוון ${s.diversity}%`, "#e8f0f8", "#2c5f8a")}${chip(`${s.riskPercent}% בסיכון`, "#fdf5e2", "#96690f")}${chip(`מילאו שאלון: ${a.completedCount}/${a.studentCount}`)}</div>
      ${t?.picture ? `<div style="font-size:12px;margin-bottom:6px;">${esc(t.picture)}</div>` : ""}
      <div style="font-weight:700;font-size:11.5px;margin-top:4px;">מדדי השאלונים של הכיתה</div>
      ${DOMAINS.map(([k, l]) => bar(l, a.avgScores[k] || 0)).join("")}
      <div style="display:flex;gap:18px;margin-top:6px;">
        ${qol.length ? `<div style="flex:1;"><div style="font-weight:700;font-size:11.5px;">תחומי איכות חיים</div>${qol.map(([k, v]) => bar(QOL_SUBDOMAIN_LABELS[k] || k, v, 105)).join("")}</div>` : ""}
        ${lc.length ? `<div style="flex:1;"><div style="font-weight:700;font-size:11.5px;">מאפייני למידה</div>${lc.map(([k, v]) => bar(LC_SUBDOMAIN_LABELS[k] || k, v, 150)).join("")}</div>` : ""}
      </div>`)}`);
    if (t) {
      blocks.push(card(`<div style="font-weight:800;font-size:12.5px;color:${G};">${esc(c.label)} — חוזקות ונקודות לתשומת לב</div>${list("חוזקות", t.strengths)}${list("לתשומת לב", t.concerns, "#96690f")}`));
      blocks.push(card(`<div style="font-weight:800;font-size:12.5px;color:${G};">${esc(c.label)} — הצעות לעבודה</div>${three(t.social, t.emotional, t.learning)}`));
    }
  }

  // moves
  const moves = o.moves.filter((m) => student.has(m.studentId) && byKey.has(m.toClassKey));
  head("הצעות למעבר בין כיתות");
  if (!moves.length) push(card(`<div style="font-size:12px;">לא נמצאו מעברים שיש בהם תועלת ברורה כרגע.</div>`));
  moves.forEach((m, i) => {
    const st = student.get(m.studentId)!;
    const fit = gradeFit(st.grade, byKey.get(m.toClassKey)!.teacherGrades);
    const other = m.kind === "swap" ? student.get(m.swapWithStudentId) : undefined;
    const otherFit = other ? gradeFit(other.grade, byKey.get(st.classKey)?.teacherGrades) : null;
    const mismatch = fit === false || otherFit === false;
    push(card(`<div style="font-weight:800;font-size:12.5px;">${i + 1}. ${m.kind === "swap" && other ? `החלפה: ${esc(st.name)} ⇄ ${esc(other.name)}` : `מעבר: ${esc(st.name)}`}</div>
      <div style="font-size:11.5px;margin:3px 0;">${esc(label.get(st.classKey) || "")} ← ${esc(label.get(m.toClassKey) || "")}${st.grade ? ` · שכבה ${esc(st.grade)}` : ""}</div>
      <div style="margin:4px 0;">${chip(PRIORITY[m.priority] || "")}${mismatch ? chip("לא תואם שכבת גיל", "#fdecea", "#b4483c") : fit === true ? chip("תואם שכבת גיל", "#e6f4ee", "#256b57") : chip("התאמת שכבה לא ידועה")}</div>
      <div style="font-size:11.5px;">${esc(m.rationale)}</div>`, mismatch ? "#fffaf9" : "#fff"));
  });

  // groups
  if (o.groups.length) head("הצעות לקבוצות חברתיות ממוקדות");
  o.groups.forEach((g) => {
    const members = g.studentIds.filter((id) => student.has(id)).map((id) => `${name(id)} (${label.get(student.get(id)!.classKey) || ""})`);
    if (!members.length) return;
    push(card(`<div style="font-weight:800;font-size:12.5px;color:${G};">${esc(g.name)}</div>
      <div style="font-size:11.5px;margin-top:2px;"><b>מיקוד:</b> ${esc(g.focus)}</div>
      <div style="font-size:11.5px;margin-top:2px;"><b>משתתפים מוצעים:</b> ${esc(members.join(" · "))}</div>
      <div style="font-size:11.5px;margin-top:2px;"><b>מתכונת:</b> ${esc(g.format)}</div>
      <div style="font-size:11.5px;margin-top:2px;"><b>נימוק:</b> ${esc(g.rationale)}</div>`));
  });

  // integrations
  const ints = o.integrations.filter((x) => student.has(x.studentId));
  pending = "";
  if (ints.length) head("הצעות לשילובים בפעילויות");
  ints.forEach((x) => {
    const st = student.get(x.studentId)!;
    const target = byKey.get(x.withClassKey);
    const fit = target ? gradeFit(st.grade, target.teacherGrades) : null;
    push(card(`<div style="font-weight:800;font-size:12.5px;">${esc(st.name)} <span style="font-weight:500;color:${MUTE};">(${esc(label.get(st.classKey) || "")})</span></div>
      <div style="font-size:11.5px;margin-top:2px;"><b>הפעילות:</b> ${esc(x.activity)}${target ? ` — עם ${esc(target.label)}` : ""}</div>
      ${fit === false ? `<div style="margin-top:3px;">${chip("לא תואם שכבת גיל", "#fdecea", "#b4483c")}</div>` : ""}
      <div style="font-size:11.5px;margin-top:2px;">${esc(x.rationale)}</div>`));
  });

  pending = "";
  // per student
  const recs = new Map(r.students.map((s) => [s.studentId, s]));
  for (const c of classes) {
    const ps = c.aggregate.studentProfiles;
    if (!ps.length) continue;
    blocks.push(`${h2(`מדדים והצעות לפי תלמיד — ${c.label}`)}<table style="width:100%;border-collapse:collapse;margin-bottom:8px;"><thead><tr><th style="${th}text-align:right;">תלמיד/ה</th><th style="${th}">שכבה</th>${DOMAINS.map(([, l]) => `<th style="${th}">${l}</th>`).join("")}</tr></thead><tbody>
      ${ps.map((p) => `<tr><td style="${td}text-align:right;font-weight:600;">${esc(p.name)}</td><td style="${td}">${esc(p.grade || "—")}</td>${DOMAINS.map(([k]) => `<td style="${td}">${score(p.scores[k] || 0)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    for (const p of ps) {
      const s = recs.get(p.id);
      if (!s) continue;
      blocks.push(card(`<div style="font-weight:800;font-size:12px;">${esc(p.name)}</div>
        ${s.picture ? `<div style="font-size:11.5px;margin:2px 0 4px;">${esc(s.picture)}</div>` : ""}
        <div style="font-size:11.5px;"><b style="color:#256b57;">חברתי:</b> ${esc(s.social)}</div>
        <div style="font-size:11.5px;"><b style="color:#7a4f9a;">רגשי:</b> ${esc(s.emotional)}</div>
        <div style="font-size:11.5px;"><b style="color:#2c5f8a;">לימודי:</b> ${esc(s.learning)}</div>`));
    }
  }

  if (o.flags.length) blocks.push(`${h2("נקודות לתשומת לב")}${card(o.flags.map((f) => `<div style="font-size:11.5px;">• ${esc(f)}</div>`).join(""), "#fffbf0")}`);
  return blocks;
}

async function toDataUrl(url: string) {
  try { const b = await (await fetch(url)).blob(); return await new Promise<string>((res) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.readAsDataURL(b); }); } catch { return ""; }
}

/** Pack blocks into pages by measured height, so no block is cut between pages. */
export function packByHeight(heights: number[], maxHeight: number): number[][] {
  const pages: number[][] = [];
  let cur: number[] = [], used = 0;
  heights.forEach((h, i) => {
    if (cur.length && used + h > maxHeight) { pages.push(cur); cur = []; used = 0; }
    cur.push(i); used += h;
  });
  if (cur.length) pages.push(cur);
  return pages;
}

const PAGE_HEIGHT = 930; // content height in px that fits one A4 page at 700px width, below the page header

export async function generatePlacementReportPDF(r: PlacementReport, opts?: DocumentOutputOptions) {
  const { renderPagedHTMLToPDF } = await import("@/lib/pdf-export");
  const blocks = buildReportBlocks(r);
  const lg = await toDataUrl(logo);
  const style = `font-family:'Heebo',Arial,sans-serif;direction:rtl;width:700px;box-sizing:border-box;color:${INK};line-height:1.6;background:#fff;font-size:12px;`;
  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;left:-9999px;top:0;${style}padding:0 30px;`;
  probe.innerHTML = blocks.map((b) => `<div style="display:flow-root;">${b}</div>`).join("");
  document.body.appendChild(probe);
  await document.fonts.ready;
  const heights = Array.from(probe.children).map((el) => (el as HTMLElement).offsetHeight);
  document.body.removeChild(probe);
  const groups = packByHeight(heights, PAGE_HEIGHT);
  const pages = groups.map((idx, n) => `<div style="${style}padding:20px 30px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid ${LINE};">
      ${lg ? `<img src="${lg}" style="height:34px;"/>` : "<span></span>"}<span style="font-size:10px;color:${MUTE};">דוח מקיף — תמונת מצב והצעות · עמוד ${n + 1} מתוך ${groups.length}</span></div>
    ${idx.map((i) => `<div data-section style="display:flow-root;">${blocks[i]}</div>`).join("")}</div>`);
  await renderPagedHTMLToPDF(pages, `דוח_מקיף_כיתות_${new Date(r.createdAt).toISOString().slice(0, 10)}.pdf`, opts);
}
