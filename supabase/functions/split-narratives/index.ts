import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { describeFailure, requestJson } from "../_shared/gateway-json.ts";

const MAX_MATERIALS = 4;
const MAX_MATERIAL_CHARS = 20000;

const SUMMARY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["results"],
  properties: {
    results: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["studentId", "summary"],
        properties: { studentId: { type: "string" }, summary: { type: "string" } },
      },
    },
  },
};

const SUMMARY_INSTRUCTIONS = `את/ה יועץ/ת פדגוגי-טיפולי בבית ספר לחינוך מיוחד (כיתות ז–יב).
לכל תלמיד מצורף חומר גולמי מתוך ייצוא נתוני בית הספר: דיווחי שיעורים, נוכחות, אירועים חריגים, סיכומי פגישות, הערכות, מילים טובות ועוד.
כתוב/כתבי לכל תלמיד סיכום מילולי אחד בעברית, 120–200 מילים, שישמש לשיבוץ בכיתה ולהבנת מצבו העדכני. הסיכום יכלול, רק כשיש לכך בסיס בחומר:
נוכחות והתמדה; התנהגות וקבלת סמכות וכללים; ויסות רגשי ומצב רגשי; קשרים חברתיים (כולל תלמידים שעמם יש חיכוך או קשר טוב); תפקוד לימודי; אירועים חריגים משמעותיים; חוזקות; ומה חשוב לדעת לקראת שיבוץ (סוג מחנכת/קבוצה מתאימה, ממי להרחיק או למי לקרב).
כללים: להסתמך רק על החומר; לא להמציא; לא לאבחן; לא לכלול מספרי זהות, טלפונים או כתובות; ניסוח מכבד ומקצועי; לציין במפורש אם התלמיד עזב או עומד לעזוב את בית הספר; לא להזכיר "בינה מלאכותית".
החזר/י תוצאה אחת לכל studentId שסופק, באותו מזהה בדיוק.`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const body = await req.json();
    if (Array.isArray(body?.materials)) {
      const materials = body.materials
        .filter((m: any) => typeof m?.studentId === "string" && typeof m?.studentName === "string" && typeof m?.material === "string" && m.material.trim())
        .slice(0, MAX_MATERIALS)
        .map((m: any) => ({ studentId: m.studentId.slice(0, 80), studentName: m.studentName.slice(0, 120), material: m.material.slice(0, MAX_MATERIAL_CHARS) }));
      if (!materials.length) {
        return new Response(JSON.stringify({ error: "לא התקבל חומר לסיכום" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      try {
        const input = materials.map((m: any) => `===== תלמיד/ה: ${m.studentName} (studentId: ${m.studentId}) =====\n${m.material}`).join("\n\n");
        const out = await requestJson<{ results: Array<{ studentId: string; summary: string }> }>(SUMMARY_INSTRUCTIONS, input, "student_summaries", SUMMARY_SCHEMA);
        const results = materials.map((m: any) => {
          const summary = (out.results.find((r) => r.studentId === m.studentId)?.summary || "").trim();
          return { studentId: m.studentId, studentName: m.studentName, found: !!summary, summary };
        });
        return new Response(JSON.stringify({ results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e) {
        const f = describeFailure(e);
        return new Response(JSON.stringify({ error: f.message }), { status: f.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }
    const { text, students } = body;
    if (!text || !Array.isArray(students) || students.length === 0) {
      return new Response(JSON.stringify({ error: "חסרים טקסט או רשימת תלמידים" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `אתה עוזר שמפצל מסמך אחד המכיל תיאורים על מספר תלמידים לפי שמות.
קיבלת רשימת תלמידים (עם id ושם) וטקסט מסמך.
המשימה: עבור כל תלמיד ברשימה, חלץ מהטקסט את הקטע/הקטעים שמתייחסים אליו והחזר סיכום מילולי נקי בעברית (לא ציטוט מודגש, אלא הטקסט הרלוונטי בשלמותו, כולל אבחונים/רקע/המלצות אם מופיעים).
כללים:
- זהה התאמות גם על סמך שם פרטי, שם משפחה, ראשי תיבות, או וריאציות כתיב.
- אם לא מצאת כלום עבור תלמיד — החזר summary ריק ("") ו-found=false.
- אל תמציא מידע. אל תכתוב פרשנויות משלך.
- החזר JSON תקין בלבד.

פורמט:
{
  "results": [
    { "studentId": "...", "studentName": "...", "found": true|false, "summary": "..." }
  ]
}`;

    const userPrompt = `רשימת תלמידים:\n${JSON.stringify(students, null, 2)}\n\nטקסט המסמך:\n"""\n${text}\n"""`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("split-narratives gateway error:", response.status, t);
      if (response.status === 429) return new Response(JSON.stringify({ error: "השירות עמוס, נסה שוב" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "אזלו הקרדיטים לשירות" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ error: "שגיאה בפיצול הקובץ" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    let parsed: any;
    try { parsed = JSON.parse(content); } catch { parsed = { results: [] }; }
    return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("split-narratives error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});