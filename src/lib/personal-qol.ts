import { supabase } from "@/integrations/supabase/client";

export const PERSONAL_QOL_NAMES = ["זהבית", "רפאל"] as const;
export const PERSONAL_QOL_PATH = "/forms/personal-qol";
export const PERSONAL_QOL_TITLE = "שאלון איכות חיים — זהבית ורפאל";
export function personalQolWording(text: string, name: string) {
  return text.replace(/([א-ת]+)\/([הת])/g, (_match, base: string, suffix: string) => {
    if (name !== "זהבית") return base;
    const stem = base.replace(/[ךםןףץ]$/, (letter) => ({ "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" }[letter] ?? letter));
    return stem + suffix;
  });
}
export interface PersonalQolRound {
  id: string;
  participant_name: string;
  responses: Record<string, number>;
  submitted_at: string;
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("personal-qol", { body });
  if (error) {
    let message = "לא ניתן להתחבר כרגע. נסו שוב.";
    if (error.context instanceof Response) {
      const details = await error.context.json().catch(() => null);
      if (typeof details?.error === "string") message = details.error;
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export const startPersonalQol = (name: string) => call<{ round: { id: string; access_token: string } }>({ action: "start", name });
export const submitPersonalQol = (token: string, responses: Record<string, number>) => call<{ round: { id: string; submitted_at: string } }>({ action: "submit", token, responses });
export const listPersonalQol = (adminCode: string) => call<{ rounds: PersonalQolRound[] }>({ action: "admin_list", admin_code: adminCode });