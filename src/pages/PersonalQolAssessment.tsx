import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, HeartPulse } from "lucide-react";
import StaffQolAssessment from "./StaffQolAssessment";
import { PERSONAL_QOL_NAMES, PERSONAL_QOL_TITLE, startPersonalQol, submitPersonalQol } from "@/lib/personal-qol";
import logo from "@/assets/logo.jpeg";

export default function PersonalQolAssessment() {
  const [name, setName] = useState("");
  const [round, setRound] = useState<{ id: string; access_token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const start = async () => {
    if (!name || busy) return;
    setBusy(true); setError("");
    try { const data = await startPersonalQol(name); setRound(data.round); window.scrollTo({ top: 0 }); }
    catch (err) { setError(err instanceof Error ? err.message : "לא ניתן להתחיל כרגע"); }
    finally { setBusy(false); }
  };
  if (round) return <StaffQolAssessment key={round.id} savedMode={{ name,
    onSubmit: async (responses) => (await submitPersonalQol(round.access_token, responses)).round.submitted_at,
    onNewRound: () => { setRound(null); setError(""); window.scrollTo({ top: 0 }); },
  }} />;

  return <div className="min-h-screen bg-background px-4 py-10" dir="rtl">
    <div className="max-w-lg mx-auto">
      <img src={logo} alt="מרום" className="w-16 h-16 object-contain mx-auto mb-5" />
      <div className="flex items-center justify-center gap-2 mb-3"><HeartPulse className="text-primary w-6 h-6" /><h1 className="text-2xl font-heading font-bold text-center">{PERSONAL_QOL_TITLE}</h1></div>
      <p className="text-muted-foreground text-center leading-relaxed mb-8">32 שאלות · שמונת ממדי איכות החיים<br />החיים האישיים, המשפחתיים, החברתיים והזוגיים — ללא התמקדות בעבודה</p>
      <fieldset disabled={busy}>
        <legend className="text-base font-semibold mb-3">מי ממלא/ת היום?</legend>
        <div className="grid grid-cols-2 gap-3">
          {PERSONAL_QOL_NAMES.map((person) => <Button key={person} variant={name === person ? "default" : "outline"} aria-pressed={name === person} className="h-14 text-lg" onClick={() => setName(person)}>{person}</Button>)}
        </div>
      </fieldset>
      <p className="text-sm text-muted-foreground leading-relaxed mt-5">כל מילוי נשמר בנפרד עם תאריך ושעת ההשלמה, וניתן לפתוח סבב נוסף בכל עת. התשובות זמינות לצפייה בניהול בית הספר בלבד; בחירת שם אינה פותחת מילויים קודמים.</p>
      {error && <p role="alert" className="text-destructive text-sm mt-4">{error}</p>}
      <Button disabled={!name || busy} className="w-full mt-6 h-12 gap-2" onClick={start}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}התחלת סבב חדש</Button>
    </div>
  </div>;
}