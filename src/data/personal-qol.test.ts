import { describe, expect, it } from "vitest";
import { ITEM_IDS, isParticipantName, isCompleteResponses } from "../../supabase/functions/personal-qol/validation";
import { STAFF_QOL_ITEMS } from "./staff-qol";
import { PERSONAL_QOL_ITEMS, PERSONAL_QOL_DOMAINS, computePersonalQolResults, usesPersonalQolProfile } from "./personal-qol";

describe("personal quality-of-life rounds", () => {
  it("keeps 32 personal answers in eight domains compatible with saved rounds", () => {
    expect(PERSONAL_QOL_ITEMS.map((item) => item.id)).toEqual(ITEM_IDS);
    expect(PERSONAL_QOL_DOMAINS).toHaveLength(8);
    for (const domain of PERSONAL_QOL_DOMAINS) {
      expect(PERSONAL_QOL_ITEMS.filter((item) => item.domain === domain.key)).toHaveLength(4);
    }
    const responses = Object.fromEntries(PERSONAL_QOL_ITEMS.map((item) => [item.id, item.isReverse ? 1 : 5]));
    expect(isCompleteResponses(responses)).toBe(true);
    const result = computePersonalQolResults(responses);
    expect(result.answered).toBe(32);
    expect(result.overall).toBe(5);
    expect(result.domains.map((domain) => domain.score)).toEqual([5, 5, 5, 5, 5, 5, 5, 5]);
  });
  it("retains the original profile for historical completed rounds", () => {
    expect(usesPersonalQolProfile("2026-12-08T12:00:00Z")).toBe(false);
    expect(usesPersonalQolProfile("2026-12-10T12:00:00Z")).toBe(true);
    expect(usesPersonalQolProfile()).toBe(true);
  });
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