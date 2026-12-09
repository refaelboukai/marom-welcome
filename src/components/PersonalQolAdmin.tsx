import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Eye, Loader2, RefreshCw, Plus } from "lucide-react";
import { listPersonalQol, PERSONAL_QOL_NAMES, PERSONAL_QOL_PATH, type PersonalQolRound } from "@/lib/personal-qol";
import StaffQolAssessment from "@/pages/StaffQolAssessment";

export default function PersonalQolAdmin() {
  const [code, setCode] = useState("");
  const [access, setAccess] = useState("");
  const [rounds, setRounds] = useState<PersonalQolRound[]>([]);
  const [selected, setSelected] = useState<PersonalQolRound | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async (value: string) => {
    setBusy(true); setError("");
    try { const data = await listPersonalQol(value); setRounds(data.rounds); setAccess(value); }
    catch (err) { setError(err instanceof Error ? err.message : "לא ניתן לטעון מילויים"); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (!access) return;
    const refresh = () => { void listPersonalQol(access).then((data) => setRounds(data.rounds)).catch(() => setError("לא ניתן לרענן כרגע; הנתונים המוצגים הם מהטעינה האחרונה.")); };
    const timer = setInterval(refresh, 20000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [access]);

  if (selected) return <div>
    <Button variant="ghost" className="gap-2 mb-3" onClick={() => setSelected(null)}><ArrowRight className="w-4 h-4" />חזרה למילויים שהתקבלו</Button>
    <StaffQolAssessment key={selected.id} savedMode={{ name: selected.participant_name, responses: selected.responses, submittedAt: selected.submitted_at }} />
  </div>;
  return <div className="space-y-5">
    {!access ? <form className="max-w-sm space-y-3" onSubmit={(event) => { event.preventDefault(); void load(code); }}>
      <label htmlFor="personal-qol-admin-code" className="block text-sm font-semibold">קוד ניהול לצפייה במילויים</label>
      <Input id="personal-qol-admin-code" type="password" autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} />
      <Button disabled={!code || busy} type="submit" className="gap-2">{busy && <Loader2 className="w-4 h-4 animate-spin" />}צפייה במילויים</Button>
    </form> : <>
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h3 className="font-semibold">מילויים שהתקבלו</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => void load(access)} className="gap-2"><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />רענון</Button>
          <Button asChild className="gap-2"><a href={PERSONAL_QOL_PATH} target="_blank" rel="noreferrer"><Plus className="w-4 h-4" />פתיחת סבב נוסף</a></Button>
        </div>
      </div>
      {PERSONAL_QOL_NAMES.map((name) => {
        const personalRounds = rounds.filter((round) => round.participant_name === name);
        return <section key={name} className="border-t border-border pt-4">
          <h4 className="font-heading font-bold text-lg mb-3">{name} <span className="text-sm font-normal text-muted-foreground">· {personalRounds.length} מילויים</span></h4>
          {!personalRounds.length && <p className="text-sm text-muted-foreground">עדיין לא התקבלו מילויים.</p>}
          <div className="space-y-2">{personalRounds.map((round, index) => <div key={round.id} className="flex flex-wrap gap-3 justify-between items-center border-b border-border py-3">
            <div><p className="text-sm font-semibold">סבב {personalRounds.length - index}</p><time className="text-sm text-muted-foreground" dateTime={round.submitted_at}>{new Date(round.submitted_at).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" })}</time></div>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => setSelected(round)}><Eye className="w-4 h-4" />תמונת מצב</Button>
          </div>)}</div>
        </section>;
      })}
    </>}
    {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
  </div>;
}