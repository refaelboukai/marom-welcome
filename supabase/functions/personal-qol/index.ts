import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isParticipantName, isCompleteResponses } from "./validation.ts";

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "בקשה לא תקינה" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json({ error: "הבקשה גדולה מדי" }, 400);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "בקשה לא תקינה" }, 400);
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return json({ error: "השירות אינו זמין כרגע" }, 503);
    const db = createClient(url, key);

    if (body.action === "start") {
      if (!isParticipantName(body.name)) return json({ error: "יש לבחור זהבית או רפאל" }, 400);
      // Name-only entry creates a new capability; it never retrieves earlier answers.
      const { data, error } = await db.from("personal_qol_rounds").insert({ participant_name: body.name }).select("id,access_token").single();
      if (error) throw error;
      return json({ round: data });
    }
    if (body.action === "submit") {
      if (typeof body.token !== "string" || !UUID.test(body.token) || !isCompleteResponses(body.responses)) return json({ error: "יש להשלים את כל 32 השאלות בתשובות בין 1 ל־5" }, 400);
      const submittedAt = new Date().toISOString();
      const { data, error } = await db.from("personal_qol_rounds").update({ responses: body.responses, status: "submitted", submitted_at: submittedAt }).eq("access_token", body.token).eq("status", "draft").select("id,submitted_at").maybeSingle();
      if (error) throw error;
      if (data) return json({ round: data });
      // Retrying a successful submission is harmless: completed rounds are immutable.
      const { data: existing, error: readError } = await db.from("personal_qol_rounds").select("id,submitted_at").eq("access_token", body.token).eq("status", "submitted").maybeSingle();
      if (readError) throw readError;
      return existing ? json({ round: existing }) : json({ error: "לא נמצא סבב פעיל; יש לפתוח מילוי חדש" }, 404);
    }
    if (body.action === "admin_list") {
      const adminCode = Deno.env.get("QOL_ADMIN_ACCESS_CODE");
      if (!adminCode) return json({ error: "יש להגדיר קוד ניהול לצפייה בשאלונים" }, 503);
      if (typeof body.admin_code !== "string" || body.admin_code !== adminCode) return json({ error: "קוד הניהול אינו תקין" }, 403);
      const { data, error } = await db.from("personal_qol_rounds").select("id,participant_name,responses,submitted_at").eq("status", "submitted").order("submitted_at", { ascending: false });
      if (error) throw error;
      return json({ rounds: data });
    }
    return json({ error: "פעולה לא תקינה" }, 400);
  } catch {
    return json({ error: "לא ניתן להשלים את הפעולה כרגע. נסו שוב." }, 500);
  }
});