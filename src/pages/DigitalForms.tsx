import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getOnlyCoach } from "@/lib/forms-visibility";
import { ArrowLeft, HeartPulse, Clock, FileText, Brain, School, Footprints, MapPin, MessageCircleHeart } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import moeLogo from "@/assets/moe-state.png";
import { ACADEMIC_YEAR } from "@/lib/short-day";

const FORMS = [
  {
    to: "/forms/personal-qol",
    icon: HeartPulse,
    title: "שאלון איכות חיים — זהבית ורפאל",
    desc: "איכות חיים אישית בשמונה תחומים.",
    tag: "זהבית ורפאל",
  },
  {
    to: "/forms/staff-student-qol",
    icon: HeartPulse,
    title: "שאלון איכות חיים לתלמיד/ה — הערכת צוות",
    desc: "שמונת ממדי איכות החיים מנקודת המבט של הצוות.",
    tag: "לצוות בלבד",
  },
  {
    to: "/enroll",
    icon: FileText,
    title: "טופס קליטה לתלמיד/ה חדש/ה",
    desc: "פרטי התלמיד/ה וההורים, רקע רפואי, הצהרות והסכמות והעלאת מסמכים — נשמר אוטומטית וניתן להוריד כ-PDF.",
    tag: "טופס רב-שלבי",
  },
  {
    to: "/forms/short-day",
    icon: Clock,
    title: "בקשת הורים לקיצור יום לימודים",
    desc: "בקשה לקיצור קבוע של יום הלימודים — שעה וימים מבוקשים, נימוק מקצועי, הצהרת הורים וחתימות.",
    tag: `שנה"ל ${ACADEMIC_YEAR}`,
  },
  {
    to: "/forms/inclusion-consent",
    icon: School,
    title: "אישור הורים — שילוב לימודי",
    desc: "אישור הורים לשילוב לימודי בבית ספר קולט במסגרת החינוך הרגיל — פרטי השילוב, יעד חזרה וחתימות ההורים.",
    tag: `שנה"ל ${ACADEMIC_YEAR}`,
  },
  {
    to: "/forms/independent-exit",
    icon: Footprints,
    title: "אישור יציאה עצמאית — ללא ליווי וללא הסעה",
    desc: "אישור הורים לשחרור התלמיד/ה מבית הספר ללא ליווי הורי וללא הסעה, עם חתימות ההורים והורדת PDF לאימות עו\"ד.",
    tag: "אישור הורים",
  },
  {
    to: "/forms/parent-coach",
    icon: MessageCircleHeart,
    title: "רגע לפני — תרגול תקשורת מקרבת",
    desc: "מרחב תרגול להורים: בדיקת הודעה לפני שליחה, תרגול שיחה, התבוננות עצמית ותיקון אחרי ריב. כניסה עם שמות בלבד.",
    tag: "להורים",
  },
  {
    to: "/forms/trip-consent",
    icon: MapPin,
    title: "אישור הורים — יציאה לטיול",
    desc: "פרטי הטיול והציוד הנדרש, הצהרת בריאות וחתימת הורה — עם הורדת PDF.",
    tag: "אישור הורים",
  },
  {
    to: "/forms/staff-reflection",
    icon: Brain,
    title: "שאלון רפלקציה אישי — אנשי צוות",
    desc: "גמישות מחשבתית, מיקוד שליטה ומסוגלות עצמית. בסיום מתקבלת תמונת מצב אישית עם דירוגים, חוזקות והמלצות להורדה.",
    tag: "לצוות בלבד",
  },
  {
    to: "/forms/staff-qol",
    icon: HeartPulse,
    title: "שאלון איכות חיים — אנשי צוות",
    desc: "רווחה רגשית, יחסים בין־אישיים, רווחה חומרית, התפתחות אישית, רווחה פיזית, הכוונה עצמית, הכלה חברתית וזכויות. בסיום מתקבלת תמונת מצב אישית עם המלצות להורדה.",
    tag: "לצוות בלבד",
  },
];


const DigitalForms = () => {
  const [onlyCoach, setOnly] = useState<boolean | null>(null);
  useEffect(() => {
    const load = () => getOnlyCoach().then(setOnly).catch(() => setOnly(false));
    load();
    const id = setInterval(load, 20000);
    window.addEventListener("focus", load);
    return () => { clearInterval(id); window.removeEventListener("focus", load); };
  }, []);
  const forms = onlyCoach === null ? [] : onlyCoach ? FORMS.filter((f) => f.to === "/forms/parent-coach") : FORMS;
  return (
  <div className="min-h-screen bg-gradient-to-b from-primary/5 to-background">
    <div className="bg-card border-b border-border">
      <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
        <img src={logo} alt="בית אקשטיין" className="w-11 h-11 rounded-xl object-cover" />
        <div className="flex-1">
          <h1 className="font-heading font-bold text-lg leading-tight">טפסים דיגיטליים</h1>
          <p className="text-[11px] text-muted-foreground">בית ספר מרום — בית אקשטיין יבנה</p>
        </div>
        <img src={moeLogo} alt="משרד החינוך" loading="lazy" className="h-10 w-auto object-contain" />
      </div>
    </div>

    <div className="max-w-4xl mx-auto px-4 py-7">
      <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
        בחרו את הטופס שברצונכם למלא. כל טופס נשלח ישירות למזכירות בית הספר וניתן להוריד ממנו עותק PDF.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {forms.map((f) => {
          const Icon = f.icon;
          return (
            <Link key={f.to} to={f.to}
              className="intake-card-soft group text-right hover:border-primary/50 hover:shadow-lg transition-all">
              <div className="flex items-start gap-3">
                <span className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-6 h-6 text-primary" />
                </span>
                <div className="flex-1">
                  <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-muted text-muted-foreground mb-1">{f.tag}</span>
                  <h2 className="font-heading font-semibold text-base leading-tight mb-1">{f.title}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                למילוי הטופס <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  </div>
  );
};

export default DigitalForms;