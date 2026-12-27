import { describe, it, expect } from "vitest";
import { isRussianIntake, MARIA_INTAKE_ID, russianItems, translateIntakeRussian } from "./intake-russian";
import { questionnaireItems, likertLabels, likertLabelsCharacterizes } from "./questionnaires";
import { OPEN_QUESTION_LABELS } from "@/lib/types";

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
});
