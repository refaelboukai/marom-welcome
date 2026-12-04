import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.21";
import type {} from "./ai-gateway/models.d.ts";

/** Runs one structured request and returns the parsed JSON object. The stream is read to its end on the server. */
export async function requestJson<T>(instructions: string, input: string, name: string, schema: Record<string, unknown>): Promise<T> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  if (!text.trim()) throw new Error("לא התקבלה תשובה מהשירות");
  return JSON.parse(text) as T;
}

/** Maps a failure to a short Hebrew message and an HTTP status for the app. */
export function describeFailure(e: unknown): { status: number; message: string } {
  if (e instanceof GatewayError) {
    console.error("gateway error", JSON.stringify(e.toJSON()));
    if (e.httpStatus === 429) return { status: 429, message: "השירות עמוס כרגע. נסו שוב בעוד מספר דקות." };
    if (e.httpStatus === 402) return { status: 402, message: "אזלה יתרת השימוש בשירות הניתוח." };
    if (e.httpStatus === 403) return { status: 403, message: "הגישה לשירות הניתוח נחסמה." };
    return { status: 502, message: "שירות הניתוח לא החזיר תשובה. נסו שוב." };
  }
  console.error("function error", e);
  return { status: 500, message: e instanceof Error ? e.message : "שגיאה לא צפויה" };
}
