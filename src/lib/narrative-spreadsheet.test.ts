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