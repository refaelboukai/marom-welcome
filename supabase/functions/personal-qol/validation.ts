export const PARTICIPANT_NAMES = ["זהבית", "רפאל"] as const;
export const QOL_DOMAINS = ["emotional", "interpersonal", "material", "development", "physical", "self_determination", "inclusion", "rights"] as const;
export const ITEM_IDS = QOL_DOMAINS.flatMap((domain) => [1, 2, 3, 4].map((n) => `${domain}_${n}`));

export function isParticipantName(value: unknown): value is typeof PARTICIPANT_NAMES[number] {
  return typeof value === "string" && PARTICIPANT_NAMES.some((name) => name === value);
}

export function isCompleteResponses(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const answers = value as Record<string, unknown>;
  return Object.keys(answers).length === 32 && ITEM_IDS.every((id) => {
    const answer = answers[id];
    return typeof answer === "number" && Number.isInteger(answer) && answer >= 1 && answer <= 5;
  });
}