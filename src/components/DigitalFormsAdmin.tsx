import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { getOnlyCoach, setOnlyCoach } from "@/lib/forms-visibility";
import { ArrowRight, Brain, Clock, Copy, Eye, FileText, ListChecks, School, Settings2, Footprints, MapPin, HeartPulse, MessageCircleHeart } from "lucide-react";
import { toast } from "sonner";
import { copyText, labeledLink } from "@/lib/clipboard";
import EnrollmentFormsAdmin from "@/components/EnrollmentFormsAdmin";
import ShortDayAdmin from "@/components/ShortDayAdmin";
import InclusionAdmin from "@/components/InclusionAdmin";
import ExitAdmin from "@/components/ExitAdmin";
import TripAdmin from "@/components/TripAdmin";
import ParentCoachAdmin from "@/components/ParentCoachAdmin";
import PersonalQolAdmin from "@/components/PersonalQolAdmin";
import { PERSONAL_QOL_PATH, PERSONAL_QOL_TITLE } from "@/lib/personal-qol";
import FormEditor from "@/components/FormEditor";
import { APP_URL } from "@/lib/app-url";
import { Button } from "@/components/ui/button";

type FormKey = "enrollment" | "short-day" | "inclusion" | "exit" | "trip" | "coach" | "personal-qol" | null;
type Tab = "manage" | "edit" | "preview";

const CARDS = [
  { key: "enrollment" as const, icon: FileText, title: "טופס קליטה לתלמיד/ה חדש/ה", desc: "שליחת הזמנות להורים, מעקב אחר מילוי הטופס, צפייה במסמכים והפקת PDF.", link: `${APP_URL}/enroll` },
  { key: "short-day" as const, icon: Clock, title: "בקשה לקיצור יום לימודים", desc: "בקשות הורים לקיצור יום הלימודים, רישום החלטת בית הספר וחתימות הצוות.", link: `${APP_URL}/forms/short-day` },
  { key: "inclusion" as const, icon: School, title: "אישור הורים — שילוב לימודי", desc: "אישור הורים לשילוב לימודי בבית ספר קולט — פרטי השילוב, יעד חזרה וחתימות ההורים.", link: `${APP_URL}/forms/inclusion-consent` },
  { key: "exit" as const, icon: Footprints, title: "אישור יציאה עצמאית — ללא ליווי וללא הסעה", desc: "אישור הורים לשחרור התלמיד/ה ללא ליווי הורי וללא הסעה, כולל חתימות ואימות עו\"ד ב-PDF.", link: `${APP_URL}/forms/independent-exit` },
  { key: "coach" as const, icon: MessageCircleHeart, title: "תרגול תקשורת מקרבת — הורים", desc: "צ'אט אימון להורים בכניסה עם שמות בלבד. תיקייה לכל הורה עם כל התרגולים, ניהול סימולציות ועצירת התשובות.", link: `${APP_URL}/forms/parent-coach` },
  { key: "trip" as const, icon: MapPin, title: "אישור הורים — יציאה לטיול", desc: "פרטי הטיול, ציוד נדרש והתאמות, הצהרת בריאות וחתימת הורה — כולל PDF.", link: `${APP_URL}/forms/trip-consent` },
];

const STAFF_LINK = `${APP_URL}/forms/staff-reflection`;
const STAFF_QOL_LINK = `${APP_URL}/forms/staff-qol`;
const STAFF_STUDENT_QOL_LINK = `${APP_URL}/forms/staff-student-qol`;

const DigitalFormsAdmin = () => {
  const [open, setOpen] = useState<FormKey>(null);
  const [tab, setTab] = useState<Tab>("manage");
  const [onlyCoach, setOnlyCoachState] = useState(false);
  useEffect(() => { getOnlyCoach().then(setOnlyCoachState); }, []);

  if (open === "personal-qol") return <div className="space-y-4">
    <Button variant="ghost" className="gap-2" onClick={() => setOpen(null)}><ArrowRight className="w-4 h-4" />חזרה לטפסים הדיגיטליים</Button>
    <h2 className="font-heading font-bold text-lg">{PERSONAL_QOL_TITLE}</h2>
    <PersonalQolAdmin />
  </div>;

  if (open === "coach") {
    return (
      <div className="space-y-4">
        <button onClick={() => setOpen(null)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
          <ArrowRight className="w-4 h-4" /> חזרה לטפסים הדיגיטליים
        </button>
        <h2 className="font-heading font-bold text-lg">תרגול תקשורת מקרבת — הורים</h2>
        <ParentCoachAdmin />
      </div>
    );
  }

  if (open) {
    const card = CARDS.find((c) => c.key === open);
    if (!card) return null;
    const previewUrl = open === "enrollment" ? "/enroll" : open === "inclusion" ? "/forms/inclusion-consent" : open === "exit" ? "/forms/independent-exit" : open === "trip" ? "/forms/trip-consent" : "/forms/short-day";
    const tabs = ([["manage", "ניהול ושליחה", ListChecks], ["edit", "עריכת הטופס", Settings2], ["preview", "תצוגה מקדימה", Eye]] as const)
      .filter(([k]) => k !== "edit" || (open !== "inclusion" && open !== "exit" && open !== "trip"));
    return (
      <div className="space-y-4">
        <button onClick={() => { setOpen(null); setTab("manage"); }}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
          <ArrowRight className="w-4 h-4" /> חזרה לטפסים הדיגיטליים
        </button>
        <h2 className="font-heading font-bold text-lg">{card.title}</h2>
        <div className="flex flex-wrap gap-2">
          {tabs.map(([k, l, Icon]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium border-2 transition-all inline-flex items-center gap-1.5 ${
                tab === k ? "bg-primary text-primary-foreground border-primary shadow-md" : "bg-card border-border hover:border-primary/40"}`}>
              <Icon className="w-4 h-4" /> {l}
            </button>
          ))}
        </div>
        {tab === "manage" && (open === "enrollment" ? <EnrollmentFormsAdmin /> : open === "inclusion" ? <InclusionAdmin /> : open === "exit" ? <ExitAdmin /> : open === "trip" ? <TripAdmin /> : <ShortDayAdmin />)}
        {tab === "edit" && open !== "inclusion" && open !== "exit" && open !== "trip" && <FormEditor form={open as any} />}
        {tab === "preview" && (
          <div className="rounded-2xl border-2 border-border overflow-hidden bg-card">
            <iframe title="תצוגה מקדימה" src={previewUrl} className="w-full h-[75vh]" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="intake-card-soft mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-sm">הצגת רק "תרגול תקשורת מקרבת" בעמוד הטפסים הציבורי</p>
          <p className="text-xs text-muted-foreground">כשפעיל — שאר הכרטיסים מוסתרים לכל המשתמשים.</p>
        </div>
        <Switch checked={onlyCoach} onCheckedChange={async (v) => {
          setOnlyCoachState(v);
          if (await setOnlyCoach(v)) toast.success(v ? "מוצג רק התרגול" : "כל הטפסים מוצגים");
          else { setOnlyCoachState(!v); toast.error("השמירה נכשלה"); }
        }} />
      </div>
      <p className="text-sm text-muted-foreground mb-4">בחרו טופס לניהול. הקישורים הציבורים ניתנים לשליחה להורים בוואטסאפ.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="intake-card-soft text-right">
          <div className="flex items-start gap-3">
            <HeartPulse className="w-7 h-7 text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-semibold text-base mb-1">{PERSONAL_QOL_TITLE}</h3>
              <p className="text-xs text-muted-foreground">מילויים אישיים לפי תאריך, בשמונת ממדי איכות החיים.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" className="gap-2" onClick={async () => { const ok = await copyText(labeledLink(PERSONAL_QOL_TITLE, `${APP_URL}${PERSONAL_QOL_PATH}`)); if (ok) toast.success("הקישור הועתק"); else toast.error("לא ניתן להעתיק את הקישור"); }}><Copy className="w-4 h-4" />העתקת קישור</Button>
                <Button size="sm" variant="outline" onClick={() => setOpen("personal-qol")}><ListChecks className="w-4 h-4 ml-2" />מילויים שהתקבלו</Button>
                <Button size="sm" variant="outline" asChild><a href={PERSONAL_QOL_PATH} target="_blank" rel="noreferrer"><Eye className="w-4 h-4 ml-2" />פתיחת השאלון</a></Button>
              </div>
            </div>
          </div>
        </div>
        <div className="intake-card-soft text-right">
          <div className="flex items-start gap-3">
            <span className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0"><HeartPulse className="w-6 h-6 text-primary" /></span>
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-semibold text-base leading-tight mb-1">שאלון איכות חיים לתלמיד/ה — הערכת צוות</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">שמונת ממדי איכות החיים מנקודת המבט של הצוות.</p>
              <p className="text-[10px] text-muted-foreground/70 mt-2 break-all">{STAFF_STUDENT_QOL_LINK}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" onClick={async () => {
                  const copied = await copyText(labeledLink("שאלון איכות חיים לתלמיד/ה — הערכת צוות", STAFF_STUDENT_QOL_LINK));
                  if (copied) toast.success("הקישור הועתק"); else toast.error("לא ניתן להעתיק את הקישור");
                }}><Copy /> העתקת קישור</Button>
                <Button size="sm" variant="outline" asChild><a href="/forms/staff-student-qol" target="_blank" rel="noreferrer"><Eye /> פתיחת השאלון</a></Button>
              </div>
            </div>
          </div>
        </div>
        {CARDS.map((c) => {
          const Icon = c.icon;
          return (
            <button key={c.key} onClick={() => setOpen(c.key)}
              className="intake-card-soft text-right hover:border-primary/50 hover:shadow-lg transition-all">
              <div className="flex items-start gap-3">
                <span className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-6 h-6 text-primary" />
                </span>
                <div className="flex-1">
                  <h3 className="font-heading font-semibold text-base leading-tight mb-1">{c.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{c.desc}</p>
                  <p className="text-[10px] text-muted-foreground/70 mt-2 break-all">{c.link}</p>
                  <span role="button" tabIndex={0}
                    onClick={async (e) => { e.stopPropagation(); toast[(await copyText(labeledLink(c.title, c.link))) ? "success" : "error"]("הקישור הועתק"); }}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">
                    <Copy className="w-3.5 h-3.5" /> העתקת קישור
                  </span>
                </div>
              </div>
            </button>
          );
        })}
        <a href={STAFF_LINK} target="_blank" rel="noreferrer"
          className="intake-card-soft text-right hover:border-primary/50 hover:shadow-lg transition-all block">
          <div className="flex items-start gap-3">
            <span className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Brain className="w-6 h-6 text-primary" />
            </span>
            <div className="flex-1">
              <h3 className="font-heading font-semibold text-base leading-tight mb-1">שאלון רפלקציה אישי — אנשי צוות</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">גמישות מחשבתית, מיקוד שליטה ומסוגלות עצמית — עם תמונת מצב אישית, דירוגים והמלצות להורדה. לשליחה לצוות בוואטסאפ.</p>
              <p className="text-[10px] text-muted-foreground/70 mt-2 break-all">{STAFF_LINK}</p>
              <span role="button" tabIndex={0}
                onClick={async (e) => { e.preventDefault(); e.stopPropagation(); toast[(await copyText(labeledLink("שאלון רפלקציה אישי — אנשי צוות", STAFF_LINK))) ? "success" : "error"]("הקישור הועתק"); }}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">
                <Copy className="w-3.5 h-3.5" /> העתקת קישור
              </span>
            </div>
          </div>
        </a>

        <a href={STAFF_QOL_LINK} target="_blank" rel="noreferrer"
          className="intake-card-soft text-right hover:border-primary/50 hover:shadow-lg transition-all block">
          <div className="flex items-start gap-3">
            <span className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <HeartPulse className="w-6 h-6 text-primary" />
            </span>
            <div className="flex-1">
              <h3 className="font-heading font-semibold text-base leading-tight mb-1">שאלון איכות חיים — אנשי צוות</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">רווחה רגשית, יחסים בין־אישיים, רווחה חומרית, התפתחות אישית, רווחה פיזית, הכוונה עצמית, הכלה חברתית וזכויות — עם תמונת מצב אישית והמלצות להורדה. לשליחה לצוות בוואטסאפ.</p>
              <p className="text-[10px] text-muted-foreground/70 mt-2 break-all">{STAFF_QOL_LINK}</p>
              <span role="button" tabIndex={0}
                onClick={async (e) => { e.preventDefault(); e.stopPropagation(); toast[(await copyText(labeledLink("שאלון איכות חיים — אנשי צוות", STAFF_QOL_LINK))) ? "success" : "error"]("הקישור הועתק"); }}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">
                <Copy className="w-3.5 h-3.5" /> העתקת קישור
              </span>
            </div>
          </div>
        </a>
      </div>
    </div>
  );
};

export default DigitalFormsAdmin;