import { RUSSIAN_ENTRY_PARAM, isRussianIntake } from "@/data/intake-russian";
import { russianBilingualView } from "@/components/IntakeRussianView";
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { getSessionDB, updateSessionDB, getActiveRoundForSession, updateAssessmentRound, AssessmentRound } from "@/lib/supabase-storage";
import { IntakeSession } from "@/lib/types";
import QuestionnaireFlow from "@/components/QuestionnaireFlow";
import logo from "@/assets/logo.jpeg";
import { Heart, Star, Loader2, LogOut, ChevronRight } from "lucide-react";

type Step = "welcome" | "questionnaire" | "complete";

const ParentFlow = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bilingualRussian = isRussianIntake(sessionId);
  const home = bilingualRussian ? `/?${RUSSIAN_ENTRY_PARAM}` : "/";
  const backTo = searchParams.get("from") === "viewer" ? "/viewer" : home;
  const [session, setSession] = useState<IntakeSession | null>(null);
  const [step, setStep] = useState<Step>("welcome");
  const [loading, setLoading] = useState(true);
  const [isReassessment, setIsReassessment] = useState(false);
  const [activeRound, setActiveRound] = useState<AssessmentRound | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    getSessionDB(sessionId).then(async (s) => {
      if (!s) { setLoading(false); navigate("/"); return; }
      setSession(s);

      // Check for active assessment round
      const round = await getActiveRoundForSession(sessionId, 'parent');
      if (round) {
        setActiveRound(round);
        setIsReassessment(true);
        setLoading(false);
        setStep("welcome");
        return;
      }

      // Legacy reassessment check
      const rStatus = s.reassessmentStatus;
      if (rStatus === "open" || rStatus === "student_completed") {
        if (!s.reassessmentParentResponses || Object.keys(s.reassessmentParentResponses).length < 52) {
          setIsReassessment(true);
          setLoading(false);
          setStep("welcome");
          return;
        }
      }

      // Only the parent's own answers decide whether the parent is done.
      const parentAnswered = Object.keys(s.parentResponses || {}).length;
      if (parentAnswered > 0 && ["parent_completed", "under_review", "completed"].includes(s.status)) {
        setStep("complete");
      } else if (parentAnswered > 0) {
        setStep("questionnaire");
      }

      setLoading(false);
    });
  }, [sessionId, navigate]);

  const handleStart = useCallback(async () => {
    if (!session) return;
    if (isReassessment) {
      setStep("questionnaire");
      return;
    }
    if (!["parent_started", "parent_completed"].includes(session.status)) {
      await updateSessionDB(session.id, { status: "parent_started" });
      setSession((prev) => prev ? { ...prev, status: "parent_started" } : null);
    }
    setStep("questionnaire");
  }, [session, isReassessment]);

  const handleUpdateResponse = useCallback(async (itemId: string, value: number) => {
    if (!session) return;
    if (isReassessment && activeRound) {
      const updated = { ...activeRound.parent_responses, [itemId]: value };
      setActiveRound((prev) => prev ? { ...prev, parent_responses: updated } : null);
      await updateAssessmentRound(activeRound.id, { parent_responses: updated } as any);
      return;
    }
    if (isReassessment) {
      const current = session.reassessmentParentResponses || {};
      const updated = { ...current, [itemId]: value };
      setSession((prev) => prev ? { ...prev, reassessmentParentResponses: updated } : null);
      await updateSessionDB(session.id, { reassessmentParentResponses: updated });
      return;
    }
    const updated = { ...session.parentResponses, [itemId]: value };
    setSession((prev) => prev ? { ...prev, parentResponses: updated } : null);
    await updateSessionDB(session.id, { parentResponses: updated });
  }, [session, isReassessment, activeRound]);

  const handleUpdateOpenResponse = useCallback(async (key: string, value: string) => {
    if (!session) return;
    await updateSessionDB(session.id, { parentOpenResponse: value });
    setSession((prev) => prev ? { ...prev, parentOpenResponse: value } : null);
  }, [session]);

  const handleComplete = useCallback(async () => {
    if (!session) return;
    if (isReassessment && activeRound) {
      const studentDone = activeRound.student_status === 'completed' || activeRound.student_status === 'not_required';
      await updateAssessmentRound(activeRound.id, {
        parent_status: 'completed',
        completed_at: studentDone ? new Date().toISOString() : undefined,
      } as any);
      setStep("complete");
      return;
    }
    if (isReassessment) {
      const studentDone = session.reassessmentStatus === "student_completed";
      const newStatus = studentDone ? "completed" : "parent_completed";
      await updateSessionDB(session.id, {
        reassessmentStatus: newStatus,
        reassessmentDate: new Date().toISOString(),
      });
      setStep("complete");
      return;
    }
    await updateSessionDB(session.id, { status: "parent_completed" });
    setSession((prev) => prev ? { ...prev, status: "parent_completed" } : null);
    setStep("complete");
  }, [session, isReassessment, activeRound]);

  const handleSaveAndExit = useCallback(() => { navigate(backTo); }, [navigate, backTo]);

  if (loading) {
    return russianBilingualView((
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    ), bilingualRussian);
  }

  if (!session) return null;

  if (step === "welcome") {
    return russianBilingualView((
      <div className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 bg-background relative safe-top safe-bottom">
        <button onClick={() => navigate(home)} className="absolute top-4 left-4 p-2 rounded-xl hover:bg-muted transition-colors" title="התנתק">
          <LogOut className="w-5 h-5 text-muted-foreground" />
        </button>
        <div className="w-full max-w-md md:max-w-lg animate-fade-in text-center">
          <img src={logo} alt="מרום" className="h-16 mx-auto mb-6" />
          <h1 className="text-2xl font-heading font-bold mb-3">שלום, הורה יקר</h1>
          {isReassessment && (
            <div className="intake-card border-primary/30 mb-4">
              <p className="text-sm text-primary font-medium">📋 סיכום שנתי — מילוי שאלונים חוזר</p>
              <p className="text-xs text-muted-foreground mt-1">השאלונים ישמשו להשוואה עם תוצאות הקליטה ולבדיקת התקדמות {session.studentName}</p>
            </div>
          )}
          <p className="text-muted-foreground leading-relaxed mb-2">
            כחלק מ{isReassessment ? "הסיכום השנתי" : "תהליך הקליטה"} של <strong>{session.studentName}</strong>, נשמח לשמוע את התפיסה שלך בנוגע לתפקוד ילדך.
          </p>
          <div className="intake-card mt-6 text-right space-y-2 text-sm text-muted-foreground">
            <p>✓ השאלון קצר וממוקד</p>
            <p>✓ אין תשובות נכונות או לא נכונות</p>
            <p>✓ שיתוף הפעולה שלך חשוב מאוד</p>
          </div>
          <div className="intake-card mt-4 text-right space-y-2 text-sm border-primary/20">
            <h3 className="font-heading font-semibold text-primary text-base mb-2">🌱 על התכנית</h3>
            <p className="text-muted-foreground leading-relaxed">
              התכנית מבוססת על תפיסת <strong>איכות חיים</strong> — גישה הרואה בכל אדם בעל רצונות, שאיפות, אהבות ויכולות.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              מטרת התכנית היא לבסס יחד עם התלמידים הזדמנויות לקדם את עצמם, תוך איתור משותף של תחומי החיים אותם יש לשמר או לשפר.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              השאלון שלפניך עוזר לנו להבין את תפיסתך כהורה, ומשמש חלק בלתי נפרד מבניית תכנית אישית לקידום איכות החיים של ילדך.
            </p>
            <p className="text-xs text-muted-foreground/70 mt-2">
              ככל שהפער בין צרכיו של האדם לבין מציאות חייו קטן יותר — כך איכות החיים גבוהה יותר.
            </p>
          </div>
          <button onClick={handleStart}
            className="btn-intake w-full bg-primary text-primary-foreground shadow-md hover:shadow-lg text-lg py-4 mt-6">
            {isReassessment ? "המשך לשאלונים" : "התחל"}
          </button>
        </div>
      </div>
    ), bilingualRussian);
  }

  if (step === "questionnaire") {
    const responses = isReassessment && activeRound ? activeRound.parent_responses : isReassessment ? (session.reassessmentParentResponses || {}) : session.parentResponses;
    return russianBilingualView((
      <div className="min-h-screen py-6 px-0 sm:px-2 bg-background relative safe-top safe-bottom">
        <div className="absolute top-4 left-4 z-30 flex items-center gap-2">
          <button onClick={handleSaveAndExit} className="p-2 rounded-xl hover:bg-muted transition-colors" title="שמור וצא">
            <LogOut className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
        <button
          onClick={() => setStep("welcome")}
          className="absolute top-4 right-4 z-30 flex items-center gap-1 text-sm text-foreground bg-card border border-border px-3 py-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ChevronRight className={`w-4 h-4 ${bilingualRussian ? "rotate-180" : ""}`} /> חזרה
        </button>
        <QuestionnaireFlow
          role="parent"
          bilingualRussian={bilingualRussian}
          responses={responses}
          openResponses={isReassessment ? {} : (session.parentOpenResponse ? { parent_comment: session.parentOpenResponse } : {})}
          onUpdateResponse={handleUpdateResponse}
          onUpdateOpenResponse={handleUpdateOpenResponse}
          onComplete={handleComplete}
          onSaveAndExit={handleSaveAndExit}
          allowedSections={activeRound?.sections}
        />
      </div>
    ), bilingualRussian);
  }

  return russianBilingualView((
    <div className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 bg-background relative safe-top safe-bottom">
      <button onClick={() => navigate(home)} className="absolute top-4 left-4 p-2 rounded-xl hover:bg-muted transition-colors" title="התנתק">
        <LogOut className="w-5 h-5 text-muted-foreground" />
      </button>
      <div className="w-full max-w-md md:max-w-lg animate-fade-in text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-success/15 flex items-center justify-center">
          <Heart className="w-10 h-10 text-success" />
        </div>
        <h1 className="text-2xl font-heading font-bold mb-3">תודה רבה!</h1>
        <p className="text-muted-foreground leading-relaxed mb-2">
          {isReassessment
            ? "תודה על מילוי השאלונים לסיכום השנתי. המידע יעזור לנו לבדוק את ההתקדמות."
            : "תודה על שיתוף הפעולה. המידע שמסרת חשוב לתהליך ההיכרות והתמיכה בתלמיד."}
        </p>
        <div className="intake-card mt-6">
          <p className="text-sm text-muted-foreground">💚 אנחנו מעריכים את המעורבות שלך</p>
        </div>
        <button onClick={() => navigate(home)} className="btn-intake bg-secondary text-secondary-foreground mt-4">
          חזרה למסך הראשי
        </button>
      </div>
    </div>
  ), bilingualRussian);
};

export default ParentFlow;
