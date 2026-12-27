// WhatsApp deep-link helper. Opens the WhatsApp app (mobile) or WhatsApp Web (desktop).
// We rely on wa.me click-to-chat — no API key required.

export const WELCOME_MESSAGE = `ברוכים הבאים לבית הספר

לצורך תהליך קליטה מיטיבי אתם נדרשים למלא את השאלות. אין תשובות נכונות או לא נכונות אלא רק תשובות שנראה לכם מתאימות עבורכם. בהצלחה.

צוות בית הספר`;

export const REMINDER_MESSAGE = `שלום,

תזכורת ידידותית למילוי השאלונים במערכת הקליטה של בית הספר.
המילוי לוקח כמה דקות בלבד ומסייע לנו להכיר אתכם טוב יותר.

תודה,
צוות בית הספר`;

/**
 * Normalize an Israeli phone number to E.164 without the leading "+".
 * - Strips spaces, dashes, parentheses and the invisible direction marks phones add when a contact is pasted.
 * - Converts leading "0" to country code 972.
 * - Strips a leading "+" if present.
 */
export function normalizePhone(raw: string): string | null {
  if (!raw) return null;
  let p = raw.replace(/[\s\-()\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "972" + p.slice(1);
  if (!/^\d{8,15}$/.test(p)) return null;
  return p;
}

/** True on phones/tablets, where the native WhatsApp app is the better target. */
function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Windows Phone|Silk|Kindle|PlayBook|BB10/i.test(ua)) return true;
  // iPadOS 13+ reports a desktop "Macintosh" UA — detect it via touch support.
  const touchPoints = (navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints || 0;
  if (/Macintosh/i.test(ua) && touchPoints > 1) return true;
  // Any touch-first device (tablets in general) → native app.
  if (touchPoints > 1 && typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches) return true;
  return false;
}

export function buildWhatsAppUrl(phone: string, message: string = WELCOME_MESSAGE): string | null {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  const text = encodeURIComponent(message);
  // Always use wa.me click-to-chat — opens the native WhatsApp app on every device.
  return `https://wa.me/${normalized}?text=${text}`;
}

export function openWhatsApp(
  phone: string,
  message: string = WELCOME_MESSAGE,
  preOpened?: Window | null
): boolean {
  const url = buildWhatsAppUrl(phone, message);
  if (!url) {
    if (preOpened && !preOpened.closed) preOpened.close();
    return false;
  }
  // On mobile the wa.me redirect chain fails inside a JS-opened tab (ERR_FAILED on iOS).
  // Navigating the current tab lets the OS hand the universal link to the WhatsApp app.
  if (isMobileDevice()) {
    if (preOpened && !preOpened.closed) preOpened.close();
    window.location.href = url;
    return true;
  }
  if (preOpened && !preOpened.closed) {
    preOpened.location.href = url;
    return true;
  }
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) window.location.href = url;
  return true;
}

/** Open a blank tab synchronously inside a click handler, before any await (desktop only). */
export function preOpenTab(): Window | null {
  if (isMobileDevice()) return null;
  try {
    return window.open("", "_blank");
  } catch {
    return null;
  }
}

