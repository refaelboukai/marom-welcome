import { describe, it, expect } from "vitest";
import { buildIntakeMessage } from "./intake-message";
import { normalizePhone } from "./whatsapp";
import { MARIA_INTAKE_ID } from "@/data/intake-russian";

describe("intake WhatsApp message", () => {
  it.each(["student", "parent"] as const)("puts Russian above the Hebrew for Maria's %s link", (role) => {
    for (const kind of ["welcome", "reminder"] as const) {
      const msg = buildIntakeMessage({ sessionId: MARIA_INTAKE_ID, role, kind, hebrew: "ברוכים הבאים", code: "ABC" });
      expect(msg.search(/[А-Яа-я]/)).toBeLessThan(msg.indexOf("ברוכים הבאים"));
      expect(msg).toContain("/?code=ABC&lang=ru");
    }
  });
  it("leaves everyone else's message in Hebrew only", () => {
    const msg = buildIntakeMessage({ sessionId: "other", role: "parent", kind: "welcome", hebrew: "שלום", code: "ABC" });
    expect(msg).toBe("שלום\n\nקוד אישי: ABC\nכניסה ישירה: https://marom-welcome.lovable.app/?code=ABC");
  });
  it("accepts a phone pasted with invisible direction marks", () => {
    expect(normalizePhone("\u202d0501234567\u202c")).toBe("972501234567");
  });
});
