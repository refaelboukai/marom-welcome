import { describe, expect, it } from "vitest";
import { ITEM_IDS, isParticipantName, isCompleteResponses } from "../../supabase/functions/personal-qol/validation";
import { STAFF_QOL_ITEMS } from "./staff-qol";

describe("personal quality-of-life rounds", () => {
  it("accepts only Zehavit and Rafael", () => {
    expect(isParticipantName("זהבית")).toBe(true);
    expect(isParticipantName("רפאל")).toBe(true);
    expect(isParticipantName("שם אחר")).toBe(false);
  });
  it("requires all 32 existing quality-of-life answers", () => {
    expect(ITEM_IDS).toEqual(STAFF_QOL_ITEMS.map((item) => item.id));
    const answers = Object.fromEntries(ITEM_IDS.map((id) => [id, 4]));
    expect(isCompleteResponses(answers)).toBe(true);
    delete answers.emotional_1;
    expect(isCompleteResponses(answers)).toBe(false);
  });
  it("rejects invalid and out-of-scale answers", () => {
    const answers = Object.fromEntries(ITEM_IDS.map((id) => [id, 4]));
    for (const value of [0, 6, 2.5, "4", null]) {
      expect(isCompleteResponses({ ...answers, emotional_1: value })).toBe(false);
    }
  });
});