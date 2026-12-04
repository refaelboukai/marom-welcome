import { describe, expect, it } from "vitest";
import { gradeFit, meanOf, packByHeight } from "./placement-report";

describe("gradeFit — marks a move that does not match the student's grade", () => {
  it("fits when the class teaches the student's grade, with or without an apostrophe", () => {
    expect(gradeFit("ח", ["ז", "ח"])).toBe(true);
    expect(gradeFit("ח'", ["ח"])).toBe(true);
    expect(gradeFit("י\"א", ["יא"])).toBe(true);
  });
  it("does not fit when the class teaches other grades", () => {
    expect(gradeFit("ט", ["ז", "ח"])).toBe(false);
    expect(gradeFit("י", ["יא"])).toBe(false);
  });
  it("is unknown when the grade or the class grades are missing", () => {
    expect(gradeFit("", ["ז"])).toBeNull();
    expect(gradeFit("ז", [])).toBeNull();
  });
});

describe("report helpers", () => {
  it("averages only students who have a score", () => {
    expect(meanOf([4, 2, 0, -1])).toBe(3);
    expect(meanOf([0, 0])).toBe(0);
  });
  it("never splits a block and starts a new page when the next block does not fit", () => {
    expect(packByHeight([400, 400, 300, 1200, 100], 960)).toEqual([[0, 1], [2], [3], [4]]);
  });
});
