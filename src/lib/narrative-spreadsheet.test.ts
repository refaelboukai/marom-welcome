import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { extractNarrativeSpreadsheet, isNarrativeSpreadsheet } from "./narrative-spreadsheet";

function spreadsheet(sheets: Record<string, string[][]>, bookType: "xlsx" | "xls" = "xlsx"): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return XLSX.write(workbook, { type: "array", bookType });
}

describe("narrative Excel uploads", () => {
  it.each(["xlsx", "xls"] as const)("reads Hebrew student names and summaries from %s", (format) => {
    const text = extractNarrativeSpreadsheet(spreadsheet({ תלמידים: [["שם", "סיכום"], ["תלמיד בדיקה", "זקוק לתמיכה\nומצליח בשיח אישי"]] }, format));
    expect(text).toContain('גיליון: תלמידים');
    expect(text).toContain(JSON.stringify(["תלמיד בדיקה", "זקוק לתמיכה\nומצליח בשיח אישי"]));
  });
  it("reads every populated sheet without merging rows", () => {
    const text = extractNarrativeSpreadsheet(spreadsheet({ ראשון: [["א", "סיכום א"]], שני: [["ב", "סיכום ב"]], ריק: [] }));
    expect(text).toBe('גיליון: ראשון\n["א","סיכום א"]\n\nגיליון: שני\n["ב","סיכום ב"]');
  });
  it("reports an empty workbook", () => {
    expect(() => extractNarrativeSpreadsheet(spreadsheet({ ריק: [] }))).toThrow("קובץ האקסל ריק");
  });
  it("recognizes both Excel extensions without treating Word as Excel", () => {
    expect(isNarrativeSpreadsheet("סיכומים.XLSX")).toBe(true);
    expect(isNarrativeSpreadsheet("סיכומים.xls")).toBe(true);
    expect(isNarrativeSpreadsheet("סיכומים.docx")).toBe(false);
  });
});
import { chunkNarrativeText, groupSpreadsheetByStudent, matchStudentName } from "./narrative-spreadsheet";

describe("large workbook grouping by student", () => {
  const roster = [
    { id: "1", name: "רוני אביגיא" }, { id: "2", name: "מאיה רבי " }, { id: "3", name: "נועה כהן" }, { id: "4", name: "היילי כהן " },
  ];
  it("matches spelling variants and longer names, never an ambiguous or unknown one", () => {
    expect(matchStudentName("רוני אביגא", roster)?.id).toBe("1");
    expect(matchStudentName("מאיה בובה רבי", roster)?.id).toBe("2");
    expect(matchStudentName("נועה כהן", roster)?.id).toBe("3");
    expect(matchStudentName("כהן", roster)).toBeNull();
    expect(matchStudentName("לא ידוע", roster)).toBeNull();
  });
  it("gathers each student's rows from every sheet and keeps other students' rows out", () => {
    const data = spreadsheet({
      "דיווחי שיעורים": [["תאריך", "תלמיד/ה", "נוכחות"], ["1.12.2026", "נועה כהן", "חיסור"], ["2.12.2026", "נועה כהן", "חיסור"], ["2.12.2026", "רוני אביגא", "נוכחות מלאה"]],
      "אירועים חריגים": [["תאריך", "תיאור", "מעורבים"], ["3.12.2026", "ויכוח בהפסקה", "תלמידים: נועה כהן, מאיה בובה רבי | צוות: מורה"]],
      "תלמידים": [["שם פרטי", "שם משפחה", "טלפון אם"], ["נועה", "כהן", "050-0000000"]],
      "סיכומי פגישות": [["תאריך", "תלמיד/ה", "סיכום"], ["1.12.2026", "תלמיד אחר", "לא רלוונטי"]],
    });
    const out = groupSpreadsheetByStudent(data, roster);
    const noa = out.students.find((s) => s.studentId === "3")!;
    expect(noa.rowCount).toBe(3);
    expect(noa.material).toContain("חיסור ×2");
    expect(noa.material).toContain("ויכוח בהפסקה");
    expect(noa.material).not.toContain("נוכחות מלאה");
    expect(noa.material).not.toContain("050-0000000");
    expect(out.students.map((s) => s.studentId).sort()).toEqual(["1", "2", "3"]);
    expect(out.unmatchedNames).toEqual(["תלמיד אחר"]);
  });
  it("splits long text into parts within the size limit without losing lines", () => {
    const text = Array.from({ length: 50 }, (_, i) => `שורה ${i} ` + "א".repeat(90)).join("\n");
    const parts = chunkNarrativeText(text, 1000);
    expect(parts.every((p) => p.length <= 1000)).toBe(true);
    expect(parts.join("\n")).toBe(text);
  });
});
