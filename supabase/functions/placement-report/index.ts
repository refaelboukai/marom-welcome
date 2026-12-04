import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { describeFailure, requestJson } from "../_shared/gateway-json.ts";

const ClassIn = z.object({
  key: z.string().min(1).max(120),
  label: z.string().max(200),
  students: z.array(z.object({ id: z.string().min(1).max(80), name: z.string().max(200) }).passthrough()).max(40),
}).passthrough();

const Body = z.discriminatedUnion("part", [
  z.object({ part: z.literal("school"), classes: z.array(ClassIn).min(1).max(15) }),
  z.object({ part: z.literal("groups"), classes: z.array(ClassIn).min(1).max(15) }),
  z.object({ part: z.literal("class"), classes: z.array(ClassIn).length(1) }),
]);

const strings = { type: "array", items: { type: "string" } };

const SCHOOL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["overview", "schoolSocial", "schoolEmotional", "schoolLearning", "moves", "flags"],
  properties: {
    overview: { type: "string" },
    schoolSocial: strings,
    schoolEmotional: strings,
    schoolLearning: strings,
    moves: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "studentId", "toClassKey", "swapWithStudentId", "rationale", "priority"],
        properties: {
          kind: { type: "string", enum: ["move", "swap"] },
          studentId: { type: "string" },
          toClassKey: { type: "string" },
          swapWithStudentId: { type: "string" },
          rationale: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
        },
      },
    },
    flags: strings,
  },
};

const GROUPS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["groups", "integrations"],
  properties: {
    groups: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "focus", "studentIds", "format", "rationale"],
        properties: {
          name: { type: "string" },
          focus: { type: "string" },
          studentIds: strings,
          format: { type: "string" },
          rationale: { type: "string" },
        },
      },
    },
    integrations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["studentId", "activity", "withClassKey", "rationale"],
        properties: {
          studentId: { type: "string" },
          activity: { type: "string" },
          withClassKey: { type: "string" },
          rationale: { type: "string" },
        },
      },
    },
  },
};

const CLASS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["picture", "strengths", "concerns", "social", "emotional", "learning", "students"],
  properties: {
    picture: { type: "string" },
    strengths: strings,
    concerns: strings,
    social: strings,
    emotional: strings,
    learning: strings,
    students: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["studentId", "picture", "social", "emotional", "learning"],
        properties: {
          studentId: { type: "string" },
          picture: { type: "string" },
          social: { type: "string" },
          emotional: { type: "string" },
          learning: { type: "string" },
        },
      },
    },
  },
};

const RULES = `כללים: הטקסט מודפס בדוח למנהל בית הספר ולצוות — לעולם לא לכתוב שמות שדות טכניים, מפתחות או מזהים (כגון teacherGrades, avoid, prefer, narrativeSummary, ערכי key או id); לכנות כיתה רק בשם התצוגה שלה (label) ותלמיד רק בשמו; להסתמך רק על המידע שסופק ולציין כשחסר מידע; לא לאבחן; הצעות מעשיות וספציפיות שאפשר ליישם בשבוע הקרוב, לא סיסמאות; להשתמש רק ב-studentId וב-classKey שסופקו; עברית מקצועית וחמה; לא להזכיר "בינה מלאכותית"; לא להשתמש בביטוי "לא מוותרים על אף ילד".`;

const SCHOOL = `את/ה יועץ/ת פדגוגי-טיפולי בבית ספר מרום בית אקשטיין (חינוך מיוחד, כיתות ז–יב).
קיבלת את החלוקה הנוכחית לכיתות: לכל כיתה מחנכת (כולל שכבות שהיא מלמדת), מדדי שאלונים ממוצעים (סולם 1–5), ולכל תלמיד ציוני שאלונים, מדדי התנהגות וסיכום מילולי עדכני מנתוני השטח.
יש להחזיר:
1. overview — 4–6 משפטים על תמונת המצב של בית הספר כולו: מה עולה מהמדדים ומהסיכומים, מוקדי כוח ומוקדי קושי.
2. schoolSocial / schoolEmotional / schoolLearning — 2–4 הצעות רוחביות בכל תחום (חברתי, רגשי, לימודי), משפט או שניים כל אחת.
3. moves — הצעות למעבר כיתה או להחלפה, עד 6, מהחשובה לפחות חשובה. kind="move" מעביר תלמיד אחד ל-toClassKey (swapWithStudentId ריק ""). kind="swap" מחליף בין studentId לבין swapWithStudentId, כאשר toClassKey היא הכיתה הנוכחית של swapWithStudentId. חשוב: מותר ורצוי להציע גם מעבר שאינו תואם את שכבת הגיל של התלמיד, כאשר ההתאמה החברתית, הרגשית או הלימודית מצדיקה זאת — ובמקרה כזה לכתוב במפורש ב-rationale שהמעבר אינו תואם שכבת גיל ומה נדרש כדי שיצליח. כל rationale — 2–3 משפטים: מה בנתוני התלמיד ובהרכב הכיתות מצדיק, ומה המחיר האפשרי. לכבד אילוצי הימנעות בין תלמידים. לא להעביר תלמיד לכיתה שבה הוא כבר נמצא.
4. flags — עד 5 נקודות לתשומת לב (חוסר מידע, תלמיד שלפי הסיכום עזב, כיתה ללא תלמיד "עוגן" וכדומה), משפט אחד כל אחת.
${RULES}`;

const GROUPS = `את/ה יועץ/ת פדגוגי-טיפולי בבית ספר מרום בית אקשטיין (חינוך מיוחד, כיתות ז–יב).
קיבלת את החלוקה הנוכחית לכיתות: לכל כיתה מחנכת (כולל שכבות שהיא מלמדת), מדדי שאלונים ממוצעים (סולם 1–5), ולכל תלמיד ציוני שאלונים, מדדי התנהגות וסיכום מילולי עדכני מנתוני השטח.
יש להחזיר:
1. groups — 3–6 הצעות לקבוצות חברתיות/טיפוליות חוצות כיתות, כל אחת ממוקדת בתחום מסוים (למשל ויסות רגשי, מיומנויות חברתיות, ביטחון עצמי, מנהיגות, תחום עניין משותף). name — שם קצר לקבוצה; focus — התחום והמטרה; studentIds — 3–6 תלמידים מתאימים; format — תדירות, משך ומי מומלץ שינחה; rationale — מדוע דווקא התלמידים האלה יחד (2 משפטים). לכבד אילוצי הימנעות בין תלמידים.
2. integrations — 4–8 הצעות לשילוב תלמיד מסוים בפעילות מסוימת מחוץ לכיתת האם (שיעור מקצועי, הפסקה פעילה, סדנה, פרויקט, תפקיד בית-ספרי, חונכות). withClassKey — הכיתה שבה ישתלב, או "" כשהפעילות אינה כיתתית; activity — הפעילות והיקפה; rationale — מה התלמיד ירוויח (משפט או שניים). מותר לשלב גם עם כיתה שאינה בשכבת הגיל של התלמיד, ואז לציין זאת.
${RULES}`;

const CLASS = `את/ה יועץ/ת פדגוגי-טיפולי בבית ספר מרום בית אקשטיין (חינוך מיוחד, כיתות ז–יב).
קיבלת כיתה אחת: מחנכת, מדדי שאלונים ממוצעים (סולם 1–5), ולכל תלמיד ציוני שאלונים, מדדי התנהגות וסיכום מילולי עדכני מנתוני השטח.
יש להחזיר על הכיתה: picture (2–3 משפטים על אקלים, עומס רגשי/התנהגותי ודינמיקה), strengths (עד 3), concerns (עד 3), ולכל אחד מהתחומים social, emotional, learning — 1–3 הצעות מעשיות המותאמות להרכב הכיתה.
ולכל תלמיד שסופק (students): picture — משפט או שניים על תמונת המצב העדכנית שלו; social — הצעה חברתית אחת; emotional — הצעה רגשית אחת; learning — הצעה לימודית אחת. כל הצעה במשפט אחד, מעשית ומותאמת אישית לנתונים שלו. כשאין מספיק מידע על תלמיד — לכתוב זאת בקצרה במקום לנחש.
${RULES}`;

const PARTS = {
  school: [SCHOOL, "placement_report_school", SCHOOL_SCHEMA],
  groups: [GROUPS, "placement_report_groups", GROUPS_SCHEMA],
  class: [CLASS, "placement_report_class", CLASS_SCHEMA],
} as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "נתוני הכיתות חסרים או שגויים", details: parsed.error.flatten().fieldErrors }, 400);
    const { part, classes } = parsed.data;
    const input = `${part === "class" ? "הכיתה" : "החלוקה הנוכחית לכיתות"}:\n${JSON.stringify(classes)}`.slice(0, 180000);
    const [instructions, name, schema] = PARTS[part];
    return json(await requestJson(instructions, input, name, schema));
  } catch (e) {
    const f = describeFailure(e);
    return json({ error: f.message }, f.status);
  }
});
