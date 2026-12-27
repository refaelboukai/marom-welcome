import { APP_URL } from "@/lib/app-url";
import { isRussianIntake, RUSSIAN_ENTRY_PARAM } from "@/data/intake-russian";

type Role = "student" | "parent";
type Kind = "welcome" | "reminder";

const RUSSIAN: Record<Kind, Record<Role, string>> = {
  welcome: {
    student: `Мария, добро пожаловать в нашу школу!

Чтобы лучше узнать тебя и подобрать поддержку, которая подойдёт именно тебе, мы просим тебя уделить несколько минут и заполнить анкету.

Здесь нет правильных и неправильных ответов — просто отмечай то, что лучше всего отражает твои мысли и чувства.

Спасибо и удачи!

Коллектив школы`,
    parent: `Здравствуйте! Добро пожаловать в нашу школу!

Чтобы лучше узнать вас и подобрать наиболее подходящую поддержку для вашей дочери, мы просим вас уделить несколько минут и заполнить анкету.

Здесь нет правильных и неправильных ответов — просто отмечайте то, что лучше всего отражает ваши мысли и чувства.

Спасибо за сотрудничество!

Коллектив школы`,
  },
  reminder: {
    student: `Здравствуй, Мария!

По-дружески напоминаем: пожалуйста, заполни школьную анкету.
Это займёт всего несколько минут и поможет нам лучше узнать тебя.

Спасибо!
Коллектив школы`,
    parent: `Здравствуйте!

По-дружески напоминаем: пожалуйста, заполните школьную анкету.
Это займёт всего несколько минут и поможет нам лучше узнать вас и вашу дочь.

Спасибо!
Коллектив школы`,
  },
};

/** WhatsApp text with the personal code and link. Only Maria's record gets Russian
 * above the current Hebrew wording; every other record keeps the Hebrew text as is. */
export function buildIntakeMessage({ sessionId, role, kind, hebrew, code }: {
  sessionId?: string; role: Role; kind: Kind; hebrew: string; code: string;
}): string {
  const link = `${APP_URL}/?code=${code}`;
  const hebrewBlock = (url: string) => `${hebrew}\n\nקוד אישי: ${code}\nכניסה ישירה: ${url}`;
  if (!isRussianIntake(sessionId)) return hebrewBlock(link);
  const russianLink = `${link}&${RUSSIAN_ENTRY_PARAM}`;
  return `${RUSSIAN[kind][role]}\n\nЛичный код: ${code}\nПрямая ссылка для входа: ${russianLink}\n\n———\n\n${hebrewBlock(russianLink)}`;
}
