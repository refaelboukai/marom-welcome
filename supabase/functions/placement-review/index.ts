import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { describeFailure, requestJson } from "../_shared/gateway-json.ts";

const Body = z.object({
  classes: z.array(z.object({
    key: z.string().min(1).max(120),
    label: z.string().max(200),
    students: z.array(z.object({ id: z.string().min(1).max(80), name: z.string().max(200) }).passthrough()).max(40),
  }).passthrough()).min(2).max(15),
});

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["overview", "classes", "moves", "flags"],
  properties: {
    overview: { type: "string" },
    classes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["classKey", "picture", "strengths", "concerns"],
        properties: {
          classKey: { type: "string" },
          picture: { type: "string" },
          strengths: { type: "array", items: { type: "string" } },
          concerns: { type: "array", items: { type: "string" } },
        },
      },
    },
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
    flags: { type: "array", items: { type: "string" } },
  },
};

const INSTRUCTIONS = `את/ה יועץ/ת פדגוגי-טיפולי בבית ספר מרום בית אקשטיין (חינוך מיוחד, כיתות ז–יב).
קיבלת את החלוקה הנוכחית לכיתות: לכל כיתה מחנכת (כולל שכבות שהיא מלמדת ומדדים), ולכל תלמיד פרופיל שאלונים, מדדי התנהגות וסיכום מילולי עדכני (narrativeSummary) המבוסס על נתוני השטח האחרונים.
המשימה:
1. overview — פסקה קצרה (3–5 משפטים) על תמונת המצב העדכנית של החלוקה כולה.
2. classes — לכל כיתה שסופקה: picture (2–3 משפטים קצרים על מצב הכיתה היום: אקלים, עומס התנהגותי/רגשי, דינמיקה חברתית), strengths (עד 2, משפט קצר כל אחד), concerns (עד 2, משפט קצר כל אחד).
3. moves — הצעות לשיבוץ מחדש, רק כשיש תועלת ברורה ומנומקת. kind="move" מעביר תלמיד אחד ל-toClassKey (swapWithStudentId ריק ""). kind="swap" מחליף בין studentId לבין swapWithStudentId, כאשר toClassKey היא הכיתה הנוכחית של swapWithStudentId. עד 5 הצעות, מהחשובה לפחות חשובה. אם החלוקה טובה — החזר/י רשימה ריקה ואמור/אמרי זאת ב-overview.
4. flags — נקודות לתשומת לב (למשל תלמיד שלפי הסיכום עזב את בית הספר, כיתה ללא תלמיד "עוגן", חוסר מידע).
שיקולים, לפי סדר: כיתת היעד חייבת להתאים לשכבת התלמיד לפי teacherGrades של המחנכת (אם אינו ריק); אי-התאמת שכבה בשיבוץ קיים איננה כשלעצמה סיבה להעברה — אם יש כאלה, ציין/י זאת פעם אחת ב-flags והמלץ/המליצי לבדוק את הגדרת השכבות של המחנכות; אילוצי avoid ב-relationships (קשיח) ו-prefer (רך); פיזור תלמידים עם קושי משמעותי בסמכות/ויסות או באירועים חריגים חוזרים, כך שלא יצטברו בכיתה אחת; התאמה בין צורכי התלמיד לסגנון המחנכת; איזון מגדרי וגודל כיתה; שמירה על קשרים חברתיים מיטיבים.
כללים: הטקסט מוצג למנהל בית הספר — לעולם לא לכתוב שמות שדות טכניים או מפתחות (כגון teacherGrades, avoid, prefer, narrativeSummary, או ערכי key של כיתות); לכנות כיתה רק בשם התצוגה שלה (label) ולנסח בעברית רגילה; flags — עד 5, משפט אחד כל אחד; להסתמך רק על המידע שסופק; לא לאבחן; כל rationale — 2–3 משפטים ספציפיים שמזכירים מה בנתוני התלמיד ובהרכב הכיתות מצדיק את השינוי ומה המחיר האפשרי; להשתמש רק ב-studentId וב-classKey שסופקו; לא להעביר תלמיד לכיתה שבה הוא כבר נמצא; עברית מקצועית; לא להזכיר "בינה מלאכותית"; לא להשתמש בביטוי "לא מוותרים על אף ילד".`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "נתוני הכיתות חסרים או שגויים", details: parsed.error.flatten().fieldErrors }, 400);
    const input = `החלוקה הנוכחית לכיתות:\n${JSON.stringify(parsed.data.classes)}`.slice(0, 180000);
    return json(await requestJson(INSTRUCTIONS, input, "placement_review", SCHEMA));
  } catch (e) {
    const f = describeFailure(e);
    return json({ error: f.message }, f.status);
  }
});
