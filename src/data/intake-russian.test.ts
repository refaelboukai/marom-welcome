import { describe, it, expect, vi } from "vitest";
import { isRussianEntry, registerRuleTranslations, isRussianIntake, MARIA_INTAKE_ID, russianItems, translateIntakeRussian } from "./intake-russian";
import { questionnaireItems, likertLabels, likertLabelsCharacterizes } from "./questionnaires";
import { OPEN_QUESTION_LABELS } from "@/lib/types";
import { DEFAULT_SCHOOL_RULES } from "@/lib/supabase-storage";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

describe("Maria's bilingual intake", () => {
  it("enables Russian only for Maria's exact existing record", () => {
    expect(isRussianIntake(MARIA_INTAKE_ID)).toBe(true);
    for (const id of [undefined, "", "מריה", "another-record", `${MARIA_INTAKE_ID}x`]) {
      expect(isRussianIntake(id)).toBe(false);
    }
  });
  it("covers every existing question separately for the student and parent without new IDs", () => {
    expect(Object.keys(russianItems).sort()).toEqual(questionnaireItems.map(item => item.id).sort());
    for (const item of questionnaireItems) {
      expect(translateIntakeRussian(item.studentTextFemale || item.studentText)).toBe(russianItems[item.id][0]);
      expect(translateIntakeRussian(item.parentText)).toBe(russianItems[item.id][1]);
      expect(russianItems[item.id][0]).toMatch(/[А-Яа-яЁё]/);
      expect(russianItems[item.id][1]).toMatch(/[А-Яа-яЁё]/);
    }
  });
  it("covers both original 1–5 scales and all open-question labels", () => {
    for (const labels of [likertLabels, likertLabelsCharacterizes]) {
      expect(labels.map(label => label.value)).toEqual([1, 2, 3, 4, 5]);
      for (const label of labels) {
        expect(translateIntakeRussian(label.labelFemale || label.label)).toMatch(/[А-Яа-яЁё]/);
      }
    }
    for (const label of Object.values(OPEN_QUESTION_LABELS)) {
      expect(translateIntakeRussian(label)).toMatch(/[А-Яа-яЁё]/);
    }
  });
  it("translates every school rule", () => {
    registerRuleTranslations(DEFAULT_SCHOOL_RULES);
    const translated = DEFAULT_SCHOOL_RULES.map(translateIntakeRussian);
    expect(new Set(translated).size).toBe(DEFAULT_SCHOOL_RULES.length);
    for (const rule of translated) expect(rule).toMatch(/[А-Яа-яЁё]/);
  });
  it("switches the shared entry page to Russian only through Maria's link", () => {
    expect(isRussianEntry("?code=ABC&lang=ru")).toBe(true);
    for (const search of ["", "?code=ABC", "?lang=he"]) expect(isRussianEntry(search)).toBe(false);
  });
});
