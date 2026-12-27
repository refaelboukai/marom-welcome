import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { getSessionDB, updateSessionDB, getAssessmentRounds, createAssessmentRound, AssessmentRound, getSessionsDB } from "@/lib/supabase-storage";
import { deleteSessionDB, regenerateCodeDB } from "@/lib/supabase-storage";
import { ADMIN_CODE } from "@/data/students";
import { IntakeSession, SECTION_LABELS, OPEN_QUESTION_LABELS, QOL_SUBDOMAIN_LABELS, LC_SUBDOMAIN_LABELS, GASGoal } from "@/lib/types";
import { calculateScores, calculateQoLSubdomains, calculateLearningSubdomains, generateRiskFlags, generateInsights, generateGASGoals, getScoreLabel, getScoreColor, getTopFocusAreas } from "@/lib/scoring";
import { DOMAIN_DESCRIPTIONS, QOL_SUBDOMAIN_DESCRIPTIONS, LC_SUBDOMAIN_DESCRIPTIONS, getScoreInterpretation } from "@/lib/domain-descriptions";
import StatusBadge from "@/components/StatusBadge";
import { ArrowRight, AlertTriangle, Copy, CheckCircle, Lock, Unlock, FileText, Target, Lightbulb, TrendingUp, Users, Printer, MessageSquare, BarChart3, Shield, Loader2, RefreshCw, Download, PenLine, ScrollText, ClipboardList, Heart, Info, FileBarChart, Brain, Trash2, Archive, Eye, RotateCcw } from "lucide-react";
import { generateSemesterSummary, SEMESTER_LABELS, type SemesterType } from "@/lib/summary-generator";
import SupportPlans from "@/components/SupportPlans";
import AIRecommendations from "@/components/AIRecommendations";
import ResponsesViewer from "@/components/ResponsesViewer";
import { generateStudentPDF, generatePersonalPlanPDF, generateEmpoweringPlanPDF, generateEmpoweringPlanDOC, generatePerspectivePDF, PersonalPlanData } from "@/lib/pdf-export";
import { supabase } from "@/integrations/supabase/client";
import { questionnaireItems, studentParentItems, allQuestionnaireItems } from "@/data/questionnaires";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line } from "recharts";
import { copyText } from "@/lib/clipboard";
import { openWhatsApp, normalizePhone, preOpenTab } from "@/lib/whatsapp";
import { getWelcomeMessage } from "@/lib/supabase-storage";
import { buildIntakeMessage } from "@/lib/intake-message";


const StudentProfile = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const viewerMode = location.pathname.startsWith("/viewer");
  const [session, setSession] = useState<IntakeSession | null>(null);
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [notesSaved, setNotesSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [consentSignature, setConsentSignature] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<PersonalPlanData["aiRecommendations"] | null>(null);
  const [supportPlansData, setSupportPlansData] = useState<PersonalPlanData["supportPlans"]>([]);
  const [rounds, setRounds] = useState<AssessmentRound[]>([]);
  const [showNewRound, setShowNewRound] = useState(false);
  const [newRoundLabel, setNewRoundLabel] = useState("");
  const [newRoundParticipants, setNewRoundParticipants] = useState<string>("both");
  const [newRoundSections, setNewRoundSections] = useState<string[]>([
    "quality_of_life",
    "locus_of_control",
    "self_efficacy",
    "cognitive_flexibility",
    "learning_characteristics",
  ]);
  const printRef = useRef<HTMLDivElement>(null);
  const [summaryType, setSummaryType] = useState<SemesterType | null>(null);
  const [summaryText, setSummaryText] = useState("");
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [showResponses, setShowResponses] = useState(false);
  const [phonePrompt, setPhonePrompt] = useState<"student" | "parent" | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [regenerating, setRegenerating] = useState<"student" | "parent" | null>(null);


  // Peer chemistry (relationships)
  const [allSessions, setAllSessions] = useState<IntakeSession[]>([]);
  const [avoidIds, setAvoidIds] = useState<string[]>([]);
  const [preferIds, setPreferIds] = useState<string[]>([]);
  const [relNotes, setRelNotes] = useState("");
  const [relSaving, setRelSaving] = useState(false);
  const [relSaved, setRelSaved] = useState(false);
  const [relSearch, setRelSearch] = useState("");

  // Reset questionnaires dialog
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetTargets, setResetTargets] = useState<{ student: boolean; parent: boolean; staff: boolean }>({ student: false, parent: false, staff: false });
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleResetQuestionnaires = async () => {
    if (!session) return;
    if (resetPassword !== ADMIN_CODE) { setResetError("סיסמת מנהל שגויה"); return; }
    if (!resetTargets.student && !resetTargets.parent && !resetTargets.staff) {
      setResetError("יש לבחור לפחות שאלון אחד לאיפוס");
      return;
    }
    setResetting(true);
    const patch: Partial<IntakeSession> = {};
    if (resetTargets.student) {
      patch.studentResponses = {};
      patch.studentOpenResponses = {};
    }
    if (resetTargets.parent) {
      patch.parentResponses = {};
      patch.parentOpenResponse = "";
    }
    if (resetTargets.staff) {
      patch.staffResponses = {};
      patch.staffOpenResponses = {};
    }
    // Recompute status conservatively
    const nextStudent = resetTargets.student ? {} : session.studentResponses || {};
    const nextParent = resetTargets.parent ? {} : session.parentResponses || {};
    const studentDone = Object.keys(nextStudent).length > 0;
    const parentDone = Object.keys(nextParent).length > 0;
    let nextStatus: IntakeSession["status"] = "not_started";
    if (studentDone && parentDone) nextStatus = "parent_completed";
    else if (studentDone) nextStatus = "student_completed";
    else if (parentDone) nextStatus = "parent_started";
    if (session.status !== "archived") patch.status = nextStatus;

    const updated = await updateSessionDB(session.id, patch);
    setResetting(false);
    if (updated) {
      setSession(updated);
      setResetDone(true);
      setTimeout(() => {
        setShowResetDialog(false);
        setResetDone(false);
        setResetPassword("");
        setResetTargets({ student: false, parent: false, staff: false });
      }, 900);
    }
  };

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    studentName: "",
    studentIdNumber: "",
    grade: "",
    parentName: "",
    parentPhone: "",
    studentPhone: "",
    secondParentName: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editSaved, setEditSaved] = useState(false);

  const openEdit = () => {
    if (!session) return;
    setEditForm({
      studentName: session.studentName || "",
      studentIdNumber: session.studentIdNumber || "",
      grade: session.grade || "",
      parentName: session.parentName || "",
      parentPhone: session.parentPhone || "",
      studentPhone: session.studentPhone || "",
      secondParentName: session.secondParentName || "",
    });
    setEditSaved(false);
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!session) return;
    setEditSaving(true);
    const updated = await updateSessionDB(session.id, { ...editForm });
    setEditSaving(false);
    if (updated) {
      setSession(updated);
      setEditSaved(true);
      setTimeout(() => setEditOpen(false), 600);
    }
  };

  const handleArchive = async () => {
    if (!session) return;
    const isArchived = session.status === "archived";
    if (!isArchived && !confirm("להעביר את התלמיד לארכיון?")) return;
    setArchiving(true);
    await updateSessionDB(session.id, { status: isArchived ? "under_review" : "archived" });
    setArchiving(false);
    if (isArchived) {
      setSession((prev) => prev ? { ...prev, status: "under_review" } : null);
    } else {
      navigate("/admin");
    }
  };

  const handleDelete = async () => {
    if (!session) return;
    if (deletePassword !== ADMIN_CODE) {
      setDeleteError("סיסמת מנהל שגויה");
      return;
    }
    setDeleting(true);
    await deleteSessionDB(session.id);
    setDeleting(false);
    navigate("/admin");
  };

  const loadData = useCallback(async () => {
    if (!sessionId) return;
    const s = await getSessionDB(sessionId);
    if (!s) { navigate("/admin"); return; }
    setSession(s);
    setNotes(s.adminNotes || "");

    const [consentResult, roundsData] = await Promise.all([
      (supabase as any).from("intake_sessions").select("consent_signature").eq("id", sessionId).maybeSingle(),
      getAssessmentRounds(sessionId),
    ]);
    if (consentResult.data) {
      setConsentSignature(consentResult.data.consent_signature);
    }
    setRounds(roundsData);
    setLoading(false);

    // Load peer list for relationships
    try {
      const all = await getSessionsDB();
      setAllSessions(all);
    } catch (e) { console.error("peer list load failed", e); }
    const rel = (s as any).relationships || { avoid: [], prefer: [], notes: "" };
    setAvoidIds(Array.isArray(rel.avoid) ? rel.avoid : []);
    setPreferIds(Array.isArray(rel.prefer) ? rel.prefer : []);
    setRelNotes(rel.notes || "");
  }, [sessionId, navigate]);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const scores = calculateScores(session.studentResponses, session.parentResponses);
  const qolSubdomains = calculateQoLSubdomains(session.studentResponses, session.parentResponses);
  const lcSubdomains = calculateLearningSubdomains(session.studentResponses, session.parentResponses);
  const riskFlags = generateRiskFlags(scores);
  const insights = generateInsights(scores);
  const gasGoals = generateGASGoals(scores);
  const focusAreas = getTopFocusAreas(scores);

  const hasReassessment = session.reassessmentStudentResponses && Object.keys(session.reassessmentStudentResponses).length > 0;
  const reassessmentScores = hasReassessment
    ? calculateScores(session.reassessmentStudentResponses!, session.reassessmentParentResponses || {})
    : null;
  const reassessmentQoLSubdomains = hasReassessment
    ? calculateQoLSubdomains(session.reassessmentStudentResponses!, session.reassessmentParentResponses || {})
    : null;

  // Compute scores for all completed rounds
  const completedRounds = rounds.filter(r => 
    Object.keys(r.student_responses).length > 0 || Object.keys(r.parent_responses).length > 0
  );
  const roundsScores = completedRounds.map(r => ({
    round: r,
    scores: calculateScores(r.student_responses, r.parent_responses),
  }));

  // Fallback: if the base session has no responses but a round does, show the round's answers
  const latestRoundStudent = [...completedRounds].reverse().find(r => Object.keys(r.student_responses).length > 0);
  const latestRoundParent = [...completedRounds].reverse().find(r => Object.keys(r.parent_responses).length > 0);
  const viewerSession = {
    ...session,
    studentResponses: Object.keys(session.studentResponses || {}).length > 0
      ? session.studentResponses
      : (latestRoundStudent?.student_responses || {}),
    parentResponses: Object.keys(session.parentResponses || {}).length > 0
      ? session.parentResponses
      : (latestRoundParent?.parent_responses || {}),
  };



  const radarData = [
    { subject: "איכות חיים", student: scores.qualityOfLife.studentNormalized, parent: scores.qualityOfLife.parentNormalized },
    { subject: "מסוגלות עצמית", student: scores.selfEfficacy.studentNormalized, parent: scores.selfEfficacy.parentNormalized },
    { subject: "מיקוד שליטה", student: scores.locusOfControl.studentNormalized, parent: scores.locusOfControl.parentNormalized },
    { subject: "גמישות קוגניטיבית", student: scores.cognitiveFlexibility.studentNormalized, parent: scores.cognitiveFlexibility.parentNormalized },
    { subject: "מאפייני למידה", student: scores.learningCharacteristics.studentNormalized, parent: scores.learningCharacteristics.parentNormalized },
  ].map((d) => ({ ...d, student: d.student >= 0 ? d.student : 0, parent: d.parent >= 0 ? d.parent : 0 }));

  const hasStudentData = scores.qualityOfLife.studentNormalized >= 0;
  const hasParentData = scores.qualityOfLife.parentNormalized >= 0;

  // Build multi-round timeline data
  const multiRoundTimelineData = roundsScores.length > 0 ? (() => {
    const domains = [
      { key: "qualityOfLife" as const, label: SECTION_LABELS.quality_of_life },
      { key: "selfEfficacy" as const, label: SECTION_LABELS.self_efficacy },
      { key: "locusOfControl" as const, label: SECTION_LABELS.locus_of_control },
      { key: "cognitiveFlexibility" as const, label: SECTION_LABELS.cognitive_flexibility },
      { key: "learningCharacteristics" as const, label: SECTION_LABELS.learning_characteristics },
    ];
    // Each data point is a round
    const data = [
      { name: "קליטה", ...Object.fromEntries(domains.map(d => [d.label, scores[d.key].studentNormalized >= 0 ? scores[d.key].studentNormalized : 0])) },
      ...roundsScores.map(rs => ({
        name: rs.round.round_label,
        ...Object.fromEntries(domains.map(d => [d.label, rs.scores[d.key].studentNormalized >= 0 ? rs.scores[d.key].studentNormalized : 0])),
      })),
    ];
    return { data, domains };
  })() : null;

  const timelineData = !multiRoundTimelineData && reassessmentScores ? [
    { label: SECTION_LABELS.quality_of_life, קליטה: scores.qualityOfLife.studentNormalized >= 0 ? scores.qualityOfLife.studentNormalized : 0, סיכום: reassessmentScores.qualityOfLife.studentNormalized >= 0 ? reassessmentScores.qualityOfLife.studentNormalized : 0 },
    { label: SECTION_LABELS.self_efficacy, קליטה: scores.selfEfficacy.studentNormalized >= 0 ? scores.selfEfficacy.studentNormalized : 0, סיכום: reassessmentScores.selfEfficacy.studentNormalized >= 0 ? reassessmentScores.selfEfficacy.studentNormalized : 0 },
    { label: SECTION_LABELS.locus_of_control, קליטה: scores.locusOfControl.studentNormalized >= 0 ? scores.locusOfControl.studentNormalized : 0, סיכום: reassessmentScores.locusOfControl.studentNormalized >= 0 ? reassessmentScores.locusOfControl.studentNormalized : 0 },
    { label: SECTION_LABELS.cognitive_flexibility, קליטה: scores.cognitiveFlexibility.studentNormalized >= 0 ? scores.cognitiveFlexibility.studentNormalized : 0, סיכום: reassessmentScores.cognitiveFlexibility.studentNormalized >= 0 ? reassessmentScores.cognitiveFlexibility.studentNormalized : 0 },
    { label: SECTION_LABELS.learning_characteristics, קליטה: scores.learningCharacteristics.studentNormalized >= 0 ? scores.learningCharacteristics.studentNormalized : 0, סיכום: reassessmentScores.learningCharacteristics.studentNormalized >= 0 ? reassessmentScores.learningCharacteristics.studentNormalized : 0 },
  ] : null;

  const handleExportPersonalPlan = async (options?: { grayscale?: boolean }) => {
    // Auto-fetch personal insights if not yet generated
    let recs = aiResult;
    if (!recs && hasStudentData && scores.qualityOfLife.normalized >= 0) {
      try {
        const studentData = {
          name: session.studentName,
          qualityOfLife: { score: scores.qualityOfLife.normalized, student: scores.qualityOfLife.studentNormalized, parent: scores.qualityOfLife.parentNormalized },
          selfEfficacy: { score: scores.selfEfficacy.normalized, student: scores.selfEfficacy.studentNormalized, parent: scores.selfEfficacy.parentNormalized },
          locusOfControl: { score: scores.locusOfControl.normalized, student: scores.locusOfControl.studentNormalized, parent: scores.locusOfControl.parentNormalized },
          cognitiveFlexibility: { score: scores.cognitiveFlexibility.normalized, student: scores.cognitiveFlexibility.studentNormalized, parent: scores.cognitiveFlexibility.parentNormalized },
          learningCharacteristics: { score: scores.learningCharacteristics.normalized, student: scores.learningCharacteristics.studentNormalized, parent: scores.learningCharacteristics.parentNormalized },
        };
        const { data, error } = await supabase.functions.invoke("ai-recommendations", {
          body: {
            student: studentData,
            openResponses: session.studentOpenResponses,
            staffOpenResponses: session.staffOpenResponses,
          },
        });
        if (!error && data && !data.error) {
          recs = data;
          setAiResult(data);
        }
      } catch (e) {
        console.error("Failed to fetch recommendations:", e);
      }
    }
    await generatePersonalPlanPDF(session, {
      aiRecommendations: recs || undefined,
      supportPlans: supportPlansData,
    }, options);
  };

  const handleExportEmpoweringPlan = async (options?: { grayscale?: boolean }) => {
    // Reuse the same insight-fetch path so the student version also benefits from AI ideas
    let recs = aiResult;
    if (!recs && hasStudentData && scores.qualityOfLife.normalized >= 0) {
      try {
        const studentData = {
          name: session.studentName,
          qualityOfLife: { score: scores.qualityOfLife.normalized, student: scores.qualityOfLife.studentNormalized, parent: scores.qualityOfLife.parentNormalized },
          selfEfficacy: { score: scores.selfEfficacy.normalized, student: scores.selfEfficacy.studentNormalized, parent: scores.selfEfficacy.parentNormalized },
          locusOfControl: { score: scores.locusOfControl.normalized, student: scores.locusOfControl.studentNormalized, parent: scores.locusOfControl.parentNormalized },
          cognitiveFlexibility: { score: scores.cognitiveFlexibility.normalized, student: scores.cognitiveFlexibility.studentNormalized, parent: scores.cognitiveFlexibility.parentNormalized },
          learningCharacteristics: { score: scores.learningCharacteristics.normalized, student: scores.learningCharacteristics.studentNormalized, parent: scores.learningCharacteristics.parentNormalized },
        };
        const { data, error } = await supabase.functions.invoke("ai-recommendations", {
          body: {
            student: studentData,
            openResponses: session.studentOpenResponses,
            staffOpenResponses: session.staffOpenResponses,
          },
        });
        if (!error && data && !data.error) {
          recs = data;
          setAiResult(data);
        }
      } catch (e) {
        console.error("Failed to fetch recommendations:", e);
      }
    }
    await generateEmpoweringPlanPDF(session, {
      aiRecommendations: recs || undefined,
      supportPlans: supportPlansData,
    }, options);
  };

  const handleExportEmpoweringPlanDoc = async () => {
    await generateEmpoweringPlanDOC(session, {
      aiRecommendations: aiResult || undefined,
      supportPlans: supportPlansData,
    });
  };

  const handleCopy = (text: string, label: string) => {
    copyText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSaveNotes = async () => {
    await updateSessionDB(session.id, { adminNotes: notes });
    setSession((prev) => prev ? { ...prev, adminNotes: notes } : null);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  };


  const handleCloseIntake = async () => {
    await updateSessionDB(session.id, { status: "completed", closedAt: new Date().toISOString() });
    setSession((prev) => prev ? { ...prev, status: "completed", closedAt: new Date().toISOString() } : null);
  };

  const handleReopenIntake = async () => {
    await updateSessionDB(session.id, { status: "under_review", closedAt: undefined });
    setSession((prev) => prev ? { ...prev, status: "under_review", closedAt: undefined } : null);
  };

  const handleCreateRound = async () => {
    if (!newRoundLabel.trim()) return;
    if (newRoundSections.length === 0) return;
    const round = await createAssessmentRound(session.id, newRoundLabel, newRoundParticipants, newRoundSections);
    if (round) {
      setRounds((prev) => [...prev, round]);
      setShowNewRound(false);
      setNewRoundLabel("");
      setNewRoundParticipants("both");
      setNewRoundSections(["quality_of_life","locus_of_control","self_efficacy","cognitive_flexibility","learning_characteristics"]);
      // Refresh session to reflect re-enabled codes
      const updated = await getSessionDB(session.id);
      if (updated) setSession(updated);
    }
  };

  const handleToggleCode = async (type: "student" | "parent") => {
    const field = type === "student" ? "studentCodeActive" : "parentCodeActive";
    const current = type === "student" ? session.studentCodeActive !== false : session.parentCodeActive !== false;
    await updateSessionDB(session.id, { [field]: !current });
    setSession((prev) => prev ? { ...prev, [field]: !current } : null);
  };

  const sendQuestionnaireWhatsApp = async (
    type: "student" | "parent",
    phoneOverride?: string,
    codeOverride?: string,
    preOpened?: Window | null
  ) => {
    if (!session) return;
    const rawPhone = phoneOverride ?? (type === "student" ? session.studentPhone : session.parentPhone) ?? "";
    if (!normalizePhone(rawPhone)) {
      if (preOpened && !preOpened.closed) preOpened.close();
      setPhonePrompt(type);
      setPhoneInput(rawPhone);
      setPhoneError(rawPhone ? "מספר לא תקין — הזן מספר נייד תקין" : "");
      return;
    }
    const code = codeOverride ?? (type === "student" ? session.studentCode : session.parentCode);
    const base = await getWelcomeMessage();
    const msg = buildIntakeMessage({ sessionId: session.id, role: type, kind: "welcome", hebrew: base, code });
    openWhatsApp(rawPhone, msg, preOpened);
  };

  const handleRegenerateCode = async (type: "student" | "parent") => {
    if (!session) return;
    const label = type === "student" ? "התלמיד/ה" : "ההורה";
    if (!window.confirm(`ליצור קוד חדש עבור ${label}? הקוד הקודם יפסיק לעבוד.`)) return;
    const tab = preOpenTab();
    setRegenerating(type);
    const newCode = await regenerateCodeDB(session.id, type);
    setRegenerating(null);
    if (!newCode) {
      if (tab && !tab.closed) tab.close();
      return;
    }
    setSession((prev) =>
      prev
        ? type === "student"
          ? { ...prev, studentCode: newCode, studentCodeActive: true }
          : { ...prev, parentCode: newCode, parentCodeActive: true }
        : prev
    );
    await sendQuestionnaireWhatsApp(type, undefined, newCode, tab);
  };


  const handleSavePhoneAndSend = async () => {
    if (!session || !phonePrompt) return;
    if (!normalizePhone(phoneInput)) {
      setPhoneError("מספר לא תקין — לדוגמה 0541234567");
      return;
    }
    const tab = preOpenTab();
    const field = phonePrompt === "student" ? "studentPhone" : "parentPhone";
    await updateSessionDB(session.id, { [field]: phoneInput });
    setSession((prev) => prev ? { ...prev, [field]: phoneInput } : null);
    const type = phonePrompt;
    setPhonePrompt(null);
    setPhoneError("");
    await sendQuestionnaireWhatsApp(type, phoneInput, undefined, tab);
  };



  const handlePrint = () => { window.print(); };

  const handleGenerateSummary = (type: SemesterType) => {
    if (!session) return;
    const text = generateSemesterSummary(session, rounds, type);
    setSummaryType(type);
    setSummaryText(text);
    setSummaryCopied(false);
  };

  const handleCopySummary = () => {
    copyText(summaryText);
    setSummaryCopied(true);
    setTimeout(() => setSummaryCopied(false), 2000);
  };

  const scoreCards = [
    { key: "qualityOfLife" as const, label: SECTION_LABELS.quality_of_life, icon: BarChart3 },
    { key: "selfEfficacy" as const, label: SECTION_LABELS.self_efficacy, icon: TrendingUp },
    { key: "locusOfControl" as const, label: SECTION_LABELS.locus_of_control, icon: Target },
    { key: "cognitiveFlexibility" as const, label: SECTION_LABELS.cognitive_flexibility, icon: Lightbulb },
    { key: "learningCharacteristics" as const, label: SECTION_LABELS.learning_characteristics, icon: Brain },
  ];

  const comparisonData = reassessmentScores ? scoreCards.map(({ key, label }) => ({
    name: label,
    קליטה: scores[key].studentNormalized >= 0 ? scores[key].studentNormalized : 0,
    סיכום: reassessmentScores[key].studentNormalized >= 0 ? reassessmentScores[key].studentNormalized : 0,
  })) : null;

  const reassessmentStatusLabel = (() => {
    switch (session.reassessmentStatus) {
      case "open": return "פתוח — ממתין למילוי";
      case "student_completed": return "התלמיד מילא — ממתין להורה";
      case "parent_completed": return "ההורה מילא — ממתין לתלמיד";
      case "completed": return "הושלם";
      default: return null;
    }
  })();

  return (
    <div className="min-h-screen bg-background print:bg-white" ref={printRef}>
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-3 sticky top-0 z-20 print:static shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate(viewerMode ? "/viewer" : "/admin")} className="p-2 rounded-lg hover:bg-muted print:hidden">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-heading font-bold">{session.studentName}</h1>
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={session.status} />
              {session.grade && <span className="text-xs text-muted-foreground">כיתה {session.grade}</span>}
              {session.studentIdNumber && <span className="text-xs text-muted-foreground">ת.ז. {session.studentIdNumber}</span>}
            </div>
          </div>
          <div className="flex items-center gap-1 print:hidden">
            {!viewerMode && (
              <button onClick={() => navigate(`/staff/${session.id}`)} className="p-2 rounded-lg hover:bg-muted" title="שאלון צוות">
                <ClipboardList className="w-5 h-5 text-warning" />
              </button>
            )}
            <button onClick={() => setShowResponses(true)} className="p-2 rounded-lg hover:bg-muted" title="צפייה בתשובות">
              <Eye className="w-5 h-5 text-info" />
            </button>
            <button onClick={() => handleExportPersonalPlan()} className="p-2 rounded-lg hover:bg-muted" title="תכנית אישית — המלצות ודרכי פעולה">
              <ScrollText className="w-5 h-5 text-success" />
            </button>
            <button onClick={handlePrint} className="p-2 rounded-lg hover:bg-muted" title="הדפסה">
              <Printer className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 py-6 space-y-6">
        {/* Info Banner */}
        <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/15 rounded-2xl">
          <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">פרופיל תלמיד — תכנית אישית</p>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              דף זה מציג את תוצאות ההערכה בארבעה מדדים מרכזיים. כל ציון מלווה בפרשנות מילולית המסבירה את המשמעות ואת ההמלצות הנגזרות.
              סולם הציונים: 1–5 (1 = נמוך, 5 = גבוה).
            </p>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="intake-card-soft">
          <h3 className="font-heading font-semibold mb-3 text-sm">מעקב תהליך</h3>
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {(["not_started", "student_started", "student_completed", "parent_started", "parent_completed", "under_review", "completed"] as const).map((s, i) => {
              const isPast = ["not_started", "student_started", "student_completed", "parent_started", "parent_completed", "under_review", "completed"].indexOf(session.status) >= i;
              const isActive = s === session.status;
              return (
                <div key={s} className="flex items-center">
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isPast ? "bg-primary" : "bg-muted"} ${isActive ? "ring-2 ring-primary/30 ring-offset-2" : ""}`} />
                  {i < 6 && <div className={`w-4 h-0.5 ${isPast ? "bg-primary" : "bg-muted"}`} />}
                </div>
              );
            })}
          </div>
          <div className="flex gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
            <span>נוצר: {new Date(session.createdAt).toLocaleDateString("he-IL")}</span>
            <span>עדכון: {new Date(session.updatedAt).toLocaleDateString("he-IL")}</span>
            {session.closedAt && <span>נסגר: {new Date(session.closedAt).toLocaleDateString("he-IL")}</span>}
          </div>
          {reassessmentStatusLabel && (
            <div className="mt-2 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">סיכום שנתי: {reassessmentStatusLabel}</span>
              {session.reassessmentDate && (
                <span className="text-xs text-muted-foreground">({new Date(session.reassessmentDate).toLocaleDateString("he-IL")})</span>
              )}
            </div>
          )}
        </div>

        {/* Consent Signature */}
        {consentSignature && (
          <div className="intake-card-soft print:break-inside-avoid">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2 text-sm">
              <PenLine className="w-4 h-4 text-primary" />
              חתימת הסכמה לכללי בית הספר
            </h3>
            <div className="bg-card border border-border rounded-xl p-2 inline-block">
              <img src={consentSignature} alt="חתימת תלמיד" className="h-16" />
            </div>
          </div>
        )}

        {/* Codes */}
        {!viewerMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden">
          <div className={`intake-card-soft flex items-center justify-between ${session.studentCodeActive === false ? 'opacity-60' : ''}`}>
            <div>
              <p className="text-xs text-muted-foreground">קוד תלמיד</p>
              <p className="font-mono font-bold text-sm" dir="ltr">{session.studentCode}</p>
              {session.studentCodeActive === false && <p className="text-xs text-destructive mt-0.5">מושבת</p>}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => sendQuestionnaireWhatsApp("student")} className="p-2 rounded-lg hover:bg-success/10" title="שליחת השאלון בווטסאפ לתלמיד">
                <MessageSquare className="w-4 h-4 text-success" />
              </button>
              <button onClick={() => handleCopy(session.studentCode, "student")} className="p-2 rounded-lg hover:bg-muted">
                {copied === "student" ? <CheckCircle className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
              </button>
              <button onClick={() => handleToggleCode("student")} className="p-2 rounded-lg hover:bg-muted" title={session.studentCodeActive !== false ? "השבת קוד" : "הפעל קוד"}>
                {session.studentCodeActive !== false ? <Unlock className="w-4 h-4 text-success" /> : <Lock className="w-4 h-4 text-destructive" />}
              </button>
              <button onClick={() => handleRegenerateCode("student")} disabled={regenerating === "student"} className="p-2 rounded-lg hover:bg-muted disabled:opacity-50" title="יצירת קוד חדש ושליחה בווטסאפ">
                {regenerating === "student" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 text-info" />}
              </button>
            </div>
          </div>
          <div className={`intake-card-soft flex items-center justify-between ${session.parentCodeActive === false ? 'opacity-60' : ''}`}>
            <div>
              <p className="text-xs text-muted-foreground">קוד הורה</p>
              <p className="font-mono font-bold text-sm" dir="ltr">{session.parentCode}</p>
              {session.parentCodeActive === false && <p className="text-xs text-destructive mt-0.5">מושבת</p>}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => sendQuestionnaireWhatsApp("parent")} className="p-2 rounded-lg hover:bg-success/10" title="שליחת השאלון בווטסאפ להורה">
                <MessageSquare className="w-4 h-4 text-success" />
              </button>
              <button onClick={() => handleCopy(session.parentCode, "parent")} className="p-2 rounded-lg hover:bg-muted">
                {copied === "parent" ? <CheckCircle className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
              </button>
              <button onClick={() => handleToggleCode("parent")} className="p-2 rounded-lg hover:bg-muted" title={session.parentCodeActive !== false ? "השבת קוד" : "הפעל קוד"}>
                {session.parentCodeActive !== false ? <Unlock className="w-4 h-4 text-success" /> : <Lock className="w-4 h-4 text-destructive" />}
              </button>
              <button onClick={() => handleRegenerateCode("parent")} disabled={regenerating === "parent"} className="p-2 rounded-lg hover:bg-muted disabled:opacity-50" title="יצירת קוד חדש ושליחה בווטסאפ">
                {regenerating === "parent" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 text-info" />}
              </button>

            </div>
          </div>
        </div>
        )}

        {/* Missing phone prompt */}
        {!viewerMode && phonePrompt && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setPhonePrompt(null)}>
            <div className="bg-card rounded-2xl p-5 w-full max-w-sm space-y-3" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-heading font-bold text-sm">
                {phonePrompt === "parent" ? "חסר מספר נייד של ההורה" : "חסר מספר נייד של התלמיד"}
              </h3>
              <p className="text-xs text-muted-foreground">הזן מספר נייד כדי לשלוח את השאלון בווטסאפ. המספר יישמר בכרטיס.</p>
              <input
                autoFocus
                dir="ltr"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => { setPhoneInput(e.target.value); setPhoneError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") handleSavePhoneAndSend(); }}
                placeholder="0541234567"
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {phoneError && <p className="text-xs text-destructive">{phoneError}</p>}
              <div className="flex gap-2">
                <button onClick={handleSavePhoneAndSend} className="btn-intake bg-success text-success-foreground text-xs px-3 py-2 flex-1">שמירה ושליחה</button>
                <button onClick={() => { setPhonePrompt(null); setPhoneError(""); }} className="btn-intake bg-muted text-foreground text-xs px-3 py-2">ביטול</button>
              </div>
            </div>
          </div>
        )}


        {/* Edit Student Details */}
        <div className="intake-card-soft print:hidden">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <h3 className="font-heading font-semibold text-sm mb-1">פרטי תלמיד והורה</h3>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>תלמיד: {session.studentName} {session.studentPhone && <span dir="ltr" className="text-foreground">· {session.studentPhone}</span>}</div>
                <div>הורה: {session.parentName || "—"} {session.parentPhone && <span dir="ltr" className="text-foreground">· {session.parentPhone}</span>}</div>
              </div>
            </div>
            {!viewerMode && (
              <button onClick={openEdit} className="btn-intake bg-primary text-primary-foreground gap-2">
                <PenLine className="w-4 h-4" /> ערוך פרטים
              </button>
            )}
          </div>
        </div>

        {/* Completion Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="intake-card-soft text-center">
            <Users className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-xs text-muted-foreground">השלמת תלמיד</p>
            <p className="text-xl font-bold">{Object.keys(viewerSession.studentResponses).length}/{studentParentItems.length}</p>
            {Object.keys(session.studentResponses || {}).length === 0 && Object.keys(viewerSession.studentResponses).length > 0 && (
              <p className="text-[10px] text-muted-foreground mt-0.5">מולא בסבב הערכה</p>
            )}
            <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, (Object.keys(viewerSession.studentResponses).length / studentParentItems.length) * 100)}%` }} />
            </div>
          </div>
          <div className="intake-card-soft text-center">
            <Users className="w-5 h-5 mx-auto mb-1 text-info" />
            <p className="text-xs text-muted-foreground">השלמת הורה</p>
            <p className="text-xl font-bold">{Object.keys(viewerSession.parentResponses).length}/{studentParentItems.length}</p>
            {Object.keys(session.parentResponses || {}).length === 0 && Object.keys(viewerSession.parentResponses).length > 0 && (
              <p className="text-[10px] text-muted-foreground mt-0.5">מולא בסבב הערכה</p>
            )}
            <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-info rounded-full transition-all" style={{ width: `${Math.min(100, (Object.keys(viewerSession.parentResponses).length / studentParentItems.length) * 100)}%` }} />
            </div>
          </div>

        </div>

        {/* Staff completion */}
        {Object.keys(session.staffResponses).length > 0 && (
          <div className="intake-card-soft text-center">
            <ClipboardList className="w-5 h-5 mx-auto mb-1 text-warning" />
            <p className="text-xs text-muted-foreground">הערכת צוות</p>
            <p className="text-xl font-bold">{Object.keys(session.staffResponses).length}/{allQuestionnaireItems.length}</p>
            <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-warning rounded-full transition-all" style={{ width: `${(Object.keys(session.staffResponses).length / allQuestionnaireItems.length) * 100}%` }} />
            </div>
          </div>
        )}

        {/* Radar Chart */}
        {(hasStudentData || hasParentData) && (
          <div className="intake-card">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              פרופיל תלמיד — תחומים ראשיים
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              הגרף מציג את הציונים בארבעת המדדים המרכזיים. ככל שהנקודה קרובה יותר לקצה — הציון גבוה יותר (סולם 1–5).
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                {hasStudentData && <Radar name="תלמיד" dataKey="student" stroke="hsl(165, 35%, 42%)" fill="hsl(165, 35%, 42%)" fillOpacity={0.2} />}
                {hasParentData && <Radar name="הורה" dataKey="parent" stroke="hsl(200, 60%, 50%)" fill="hsl(200, 60%, 50%)" fillOpacity={0.15} />}
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Main Score Cards WITH verbal descriptions */}
        <div className="space-y-4">
          <h3 className="font-heading font-semibold text-base flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            ציוני המדדים — עם פרשנות מילולית
          </h3>
          {scoreCards.map(({ key, label, icon: Icon }) => {
            const s = scores[key];
            const desc = DOMAIN_DESCRIPTIONS[key];
            return (
              <div key={key} className="intake-card border-primary/10">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-7 h-7 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h4 className="font-heading font-semibold text-sm">{label}</h4>
                      <span className={`text-2xl font-bold ${getScoreColor(s.normalized)}`}>
                        {s.normalized >= 0 ? s.normalized.toFixed(2) : "—"}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        s.normalized >= 4 ? "bg-success/15 text-success" :
                        s.normalized >= 3 ? "bg-primary/10 text-primary" :
                        s.normalized >= 2 ? "bg-warning/15 text-warning" :
                        s.normalized >= 0 ? "bg-destructive/15 text-destructive" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {getScoreLabel(s.normalized)}
                      </span>
                    </div>
                    {/* Verbal description */}
                    <p className="text-xs text-muted-foreground leading-relaxed mt-2">
                      {desc?.description}
                    </p>
                    {/* Score interpretation */}
                    <p className="text-xs font-medium mt-1.5 leading-relaxed" style={{ color: s.normalized >= 4 ? 'hsl(var(--success))' : s.normalized >= 3 ? 'hsl(var(--primary))' : s.normalized >= 2 ? 'hsl(var(--warning))' : s.normalized >= 0 ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))' }}>
                      {getScoreInterpretation(s.normalized, key)}
                    </p>
                    {/* Student vs Parent */}
                    {s.studentNormalized >= 0 && s.parentNormalized >= 0 && (
                      <div className="flex gap-4 mt-2 text-[11px] text-muted-foreground">
                        <span>תלמיד: <strong>{s.studentNormalized.toFixed(2)}</strong></span>
                        <span>הורה: <strong>{s.parentNormalized.toFixed(2)}</strong></span>
                        <span className={Math.abs(s.studentNormalized - s.parentNormalized) > 1.0 ? "text-warning font-semibold" : ""}>
                          פער: {Math.abs(s.studentNormalized - s.parentNormalized).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* QoL Subdomain Breakdown */}
        {hasStudentData && (
          <div className="intake-card border-primary/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <Heart className="w-5 h-5 text-primary" />
              פירוט מדדי איכות חיים
            </h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              מדד איכות החיים מורכב משמונה תחומים. כל תחום נבדק בנפרד כדי לאפשר הבנה מעמיקה של תפקוד התלמיד.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {Object.entries(qolSubdomains).map(([key, score]) => (
                <div key={key} className="p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold">{QOL_SUBDOMAIN_LABELS[key]}</p>
                    <span className={`text-lg font-bold ${getScoreColor(score.normalized)}`}>
                      {score.normalized >= 0 ? score.normalized.toFixed(2) : "—"}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {QOL_SUBDOMAIN_DESCRIPTIONS[key]}
                  </p>
                  <p className="text-[10px] mt-1 font-medium" style={{ color: score.normalized >= 4 ? 'hsl(var(--success))' : score.normalized >= 3 ? 'hsl(var(--primary))' : score.normalized >= 2 ? 'hsl(var(--warning))' : score.normalized >= 0 ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))' }}>
                    {getScoreLabel(score.normalized)}
                  </p>
                  {score.normalized >= 0 && (
                    <p className="text-[10px] mt-1 text-muted-foreground italic leading-relaxed">
                      {getScoreInterpretation(score.normalized, key)}
                    </p>
                  )}
                  {score.studentNormalized >= 0 && score.parentNormalized >= 0 && (
                    <p className="text-[9px] text-muted-foreground mt-1">
                      ת: {score.studentNormalized.toFixed(1)} | ה: {score.parentNormalized.toFixed(1)}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {/* Low QoL subdomain alerts */}
            {Object.entries(qolSubdomains).filter(([, s]) => s.normalized >= 0 && s.normalized < 2.5).length > 0 && (
              <div className="p-3 bg-warning/10 border border-warning/20 rounded-xl mt-2">
                <p className="text-xs font-medium text-warning mb-1">⚠ תחומי איכות חיים הדורשים תשומת לב:</p>
                {Object.entries(qolSubdomains)
                  .filter(([, s]) => s.normalized >= 0 && s.normalized < 2.5)
                  .map(([key, s]) => (
                    <p key={key} className="text-xs text-muted-foreground">• {QOL_SUBDOMAIN_LABELS[key]} ({s.normalized.toFixed(2)}) — {QOL_SUBDOMAIN_DESCRIPTIONS[key]}</p>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Learning Characteristics Subdomain Breakdown */}
        {hasStudentData && Object.values(lcSubdomains).some(s => s.normalized >= 0) && (
          <div className="intake-card border-warning/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <Brain className="w-5 h-5 text-warning" />
              מאפייני למידה — אשכולות נוירו-פדגוגיים
            </h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              ארבעה אשכולות נוירו-פדגוגיים המאפשרים התאמת סביבת הלמידה ושיטות ההוראה לתלמיד. ציון נמוך באשכול מעיד על קושי הדורש התאמות פדגוגיות ייעודיות.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(lcSubdomains).map(([key, score]) => (
                <div key={key} className="p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold">{LC_SUBDOMAIN_LABELS[key]}</p>
                    <span className={`text-lg font-bold ${getScoreColor(score.normalized)}`}>
                      {score.normalized >= 0 ? score.normalized.toFixed(2) : "—"}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {LC_SUBDOMAIN_DESCRIPTIONS[key]}
                  </p>
                  {score.studentNormalized >= 0 && score.parentNormalized >= 0 && (
                    <p className="text-[9px] text-muted-foreground mt-1">
                      ת: {score.studentNormalized.toFixed(1)} | ה: {score.parentNormalized.toFixed(1)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reassessment QoL Subdomain Comparison */}
        {reassessmentQoLSubdomains && (
          <div className="intake-card border-info/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-info" />
              השוואת מדדי איכות חיים — קליטה ← סיכום שנתי
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              הטבלה משווה את הציונים מתחילת השנה לסוף השנה. שינוי חיובי מעיד על שיפור.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground border-b border-border">
                    <th className="text-right py-2 px-2">תחום</th>
                    <th className="text-center py-2 px-2">קליטה</th>
                    <th className="text-center py-2 px-2">סיכום</th>
                    <th className="text-center py-2 px-2">שינוי</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(qolSubdomains).map(([key, score]) => {
                    const reassessScore = reassessmentQoLSubdomains[key];
                    if (!reassessScore || score.normalized < 0 || reassessScore.normalized < 0) return null;
                    const diff = reassessScore.normalized - score.normalized;
                    return (
                      <tr key={key} className="border-b border-border/50">
                        <td className="py-2 px-2 font-medium text-xs">{QOL_SUBDOMAIN_LABELS[key]}</td>
                        <td className="py-2 px-2 text-center text-xs">{score.normalized.toFixed(2)}</td>
                        <td className="py-2 px-2 text-center text-xs">{reassessScore.normalized.toFixed(2)}</td>
                        <td className={`py-2 px-2 text-center text-xs font-bold ${diff > 0 ? "text-success" : diff < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                          {diff > 0 ? "+" : ""}{diff.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Reassessment Comparison - Main Domains */}
        {comparisonData && (
          <div className="intake-card border-primary/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-primary" />
              השוואת קליטה ← סיכום שנתי
            </h3>
            {session.reassessmentDate && (
              <p className="text-xs text-muted-foreground mb-3">תאריך סיכום: {new Date(session.reassessmentDate).toLocaleDateString("he-IL")}</p>
            )}
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={comparisonData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="קליטה" fill="hsl(200, 60%, 50%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="סיכום" fill="hsl(165, 35%, 42%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[hsl(200,60%,50%)]" /> קליטה</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[hsl(165,35%,42%)]" /> סיכום שנתי</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {scoreCards.map(({ key, label }) => {
                const initial = scores[key].studentNormalized;
                const final = reassessmentScores![key].studentNormalized;
                if (initial < 0 || final < 0) return null;
                const diff = final - initial;
                return (
                  <div key={key} className="p-2 bg-muted/30 rounded-lg text-center">
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                    <p className={`text-sm font-bold ${diff > 0 ? "text-success" : diff < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                      {diff > 0 ? "+" : ""}{diff.toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Progress Timeline */}
        {timelineData && (
          <div className="intake-card border-info/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-info" />
              ציר התקדמות — קליטה ← סיכום שנתי
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              הגרף מציג את ההתקדמות בין שתי נקודות המדידה לאורך השנה.
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="קליטה" stroke="hsl(200, 60%, 50%)" strokeWidth={2} dot={{ r: 5 }} />
                <Line type="monotone" dataKey="סיכום" stroke="hsl(165, 35%, 42%)" strokeWidth={2} dot={{ r: 5 }} />
                <Legend />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Discrepancy Table */}
        {hasStudentData && hasParentData && (
          <div className="intake-card">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <Users className="w-5 h-5 text-info" />
              השוואת תלמיד-הורה
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              פער גדול בין תפיסת התלמיד להורה (מעל 1.0) מומלץ לבירור בשיח משותף.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground border-b border-border">
                    <th className="text-right py-2 px-2">תחום</th>
                    <th className="text-center py-2 px-2">תלמיד</th>
                    <th className="text-center py-2 px-2">הורה</th>
                    <th className="text-center py-2 px-2">פער</th>
                  </tr>
                </thead>
                <tbody>
                  {scoreCards.map(({ key, label }) => {
                    const s = scores[key];
                    const gap = s.studentNormalized >= 0 && s.parentNormalized >= 0 ? Math.abs(s.studentNormalized - s.parentNormalized) : -1;
                    return (
                      <tr key={key} className="border-b border-border/50">
                        <td className="py-2 px-2 font-medium text-xs">{label}</td>
                        <td className="py-2 px-2 text-center">{s.studentNormalized >= 0 ? s.studentNormalized.toFixed(2) : "—"}</td>
                        <td className="py-2 px-2 text-center">{s.parentNormalized >= 0 ? s.parentNormalized.toFixed(2) : "—"}</td>
                        <td className={`py-2 px-2 text-center font-bold ${gap > 1.0 ? "text-warning" : ""}`}>{gap >= 0 ? gap.toFixed(2) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Insights */}
        {hasStudentData && (
          <div className="space-y-4">
            <div className="intake-card border-primary/20">
              <h3 className="font-heading font-semibold mb-2 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-primary" />תמונת מצב</h3>
              <p className="text-sm leading-relaxed">{insights.summary}</p>
            </div>
            {insights.strengths.length > 0 && (
              <div className="intake-card border-success/20">
                <h3 className="font-heading font-semibold mb-2 flex items-center gap-2 text-success"><TrendingUp className="w-5 h-5" />חוזקות</h3>
                <p className="text-xs text-muted-foreground mb-2">תחומים שבהם התלמיד מפגין ציונים גבוהים ויכולות שניתן לבנות עליהן.</p>
                <ul className="space-y-1">{insights.strengths.map((s, i) => (<li key={i} className="text-sm text-muted-foreground flex items-start gap-2"><span className="text-success mt-0.5">•</span>{s}</li>))}</ul>
              </div>
            )}
            {insights.areasForSupport.length > 0 && (
              <div className="intake-card border-warning/20">
                <h3 className="font-heading font-semibold mb-2 flex items-center gap-2 text-warning"><Target className="w-5 h-5" />תחומים לקידום</h3>
                <p className="text-xs text-muted-foreground mb-2">תחומים שבהם מומלץ לבנות תכנית ליווי ותמיכה מותאמת.</p>
                <ul className="space-y-1">{insights.areasForSupport.map((s, i) => (<li key={i} className="text-sm text-muted-foreground flex items-start gap-2"><span className="text-warning mt-0.5">•</span>{s}</li>))}</ul>
              </div>
            )}
            {insights.discrepancies.length > 0 && (
              <div className="intake-card border-info/20">
                <h3 className="font-heading font-semibold mb-2 flex items-center gap-2 text-info"><Users className="w-5 h-5" />פערים בין דיווחים</h3>
                <p className="text-xs text-muted-foreground mb-2">פערים בין תפיסת התלמיד לתפיסת ההורה. מומלץ לבחון בשיח משותף.</p>
                <ul className="space-y-1">{insights.discrepancies.map((s, i) => (<li key={i} className="text-sm text-muted-foreground flex items-start gap-2"><span className="text-info mt-0.5">•</span>{s}</li>))}</ul>
              </div>
            )}
            {insights.recommendations.length > 0 && (
              <div className="intake-card border-primary/20">
                <h3 className="font-heading font-semibold mb-2 flex items-center gap-2"><Lightbulb className="w-5 h-5 text-primary" />המלצות ראשוניות</h3>
                <ul className="space-y-1">{insights.recommendations.map((s, i) => (<li key={i} className="text-sm text-muted-foreground flex items-start gap-2"><span className="text-primary mt-0.5">{i + 1}.</span>{s}</li>))}</ul>
              </div>
            )}
            <div className="intake-card">
              <h3 className="font-heading font-semibold mb-2 flex items-center gap-2"><Shield className="w-5 h-5 text-muted-foreground" />פרשנות חינוכית-טיפולית</h3>
              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">{insights.interpretation}</p>
            </div>
            {focusAreas.length > 0 && (
              <div className="intake-card-soft border-primary/30">
                <h3 className="font-heading font-semibold mb-2 text-sm">תחומי מיקוד מומלצים (Top 3)</h3>
                <p className="text-xs text-muted-foreground mb-2">תחומים בעלי הציון הנמוך ביותר — יש להם עדיפות בתכנית האישית.</p>
                <div className="flex flex-wrap gap-2">
                  {focusAreas.map((area, i) => (
                    <span key={i} className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary">{i + 1}. {area}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Risk Flags */}
        {riskFlags.length > 0 && (
          <div className="intake-card border-warning/30">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-warning" />דגלי זהירות</h3>
            <p className="text-xs text-muted-foreground mb-3">
              דגלים אלה מזהים דפוסים או ציונים הדורשים תשומת לב. מומלץ לשוחח עם התלמיד וההורים.
            </p>
            <div className="space-y-2">
              {riskFlags.map((flag, i) => (
                <div key={i} className={`p-3 rounded-xl text-sm ${flag.severity === "urgent" ? "bg-destructive/10 border border-destructive/20" : flag.severity === "concern" ? "bg-warning/10 border border-warning/20" : "bg-accent border border-accent"}`}>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${flag.severity === "urgent" ? "bg-destructive/20 text-destructive" : flag.severity === "concern" ? "bg-warning/20 text-warning" : "bg-info/20 text-info"}`}>
                      {flag.severity === "urgent" ? "דורש תשומת לב" : flag.severity === "concern" ? "מומלץ בירור" : "לתשומת לב"}
                    </span>
                    <span className="text-xs font-medium">{flag.domain}</span>
                  </div>
                  <p className="text-muted-foreground text-xs">{flag.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GAS Goals */}
        {gasGoals.length > 0 && (
          <div className="intake-card">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2"><Target className="w-5 h-5 text-primary" />יעדי GAS מוצעים</h3>
            <p className="text-xs text-muted-foreground mb-3">
              יעדים מבוססי GAS (Goal Attainment Scaling) — סולם מדורג להערכת התקדמות. כל יעד מציג את המצב הנוכחי ושלוש רמות התקדמות צפויות.
            </p>
            <div className="space-y-4">
              {gasGoals.map((goal) => (
                <div key={goal.id} className="p-4 bg-muted/30 rounded-xl space-y-2">
                  <h4 className="font-semibold text-sm text-primary">{goal.area}</h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex gap-2"><span className="font-medium text-muted-foreground w-20 flex-shrink-0">מצב נוכחי:</span><span>{goal.current}</span></div>
                    <div className="flex gap-2"><span className="font-medium text-muted-foreground w-20 flex-shrink-0">יעד 0:</span><span>{goal.level0}</span></div>
                    <div className="flex gap-2"><span className="font-medium text-success w-20 flex-shrink-0">יעד +1:</span><span>{goal.level1}</span></div>
                    <div className="flex gap-2"><span className="font-medium text-success w-20 flex-shrink-0">יעד +2:</span><span>{goal.level2}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Support Plans */}
        <SupportPlans sessionId={session.id} />

        {/* Staff Open Responses */}
        {Object.values(session.staffOpenResponses).some(v => v) && (
          <div className="intake-card border-warning/20">
            <h3 className="font-heading font-semibold mb-3 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-warning" />
              הערכת צוות חינוכי
            </h3>
            <div className="space-y-3">
              {Object.entries(session.staffOpenResponses).map(([key, val]) => (
                val ? (
                  <div key={key} className="p-3 bg-warning/5 rounded-xl">
                    <p className="text-xs text-warning font-medium mb-1">
                      {key === "staff_behavioral" ? "תפקוד התנהגותי" :
                       key === "staff_social" ? "תפקוד חברתי" :
                       key === "staff_academic" ? "תפקוד לימודי" :
                       key === "staff_emotional" ? "תפקוד רגשי" :
                       key === "staff_recommendations" ? "המלצות הצוות" : key}
                    </p>
                    <p className="text-sm">{val}</p>
                  </div>
                ) : null
              ))}
            </div>
          </div>
        )}

        {/* Open-ended Responses */}
        {Object.keys(session.studentOpenResponses).length > 0 && (
          <div className="intake-card">
            <h3 className="font-heading font-semibold mb-3 flex items-center gap-2"><FileText className="w-5 h-5 text-primary" />תשובות פתוחות</h3>
            <div className="space-y-3">
              {Object.entries(session.studentOpenResponses).map(([key, val]) => (
                val ? (
                  <div key={key} className="p-3 bg-muted/50 rounded-xl">
                    <p className="text-xs text-muted-foreground font-medium mb-1">{OPEN_QUESTION_LABELS[key] || key}</p>
                    <p className="text-sm">{val}</p>
                  </div>
                ) : null
              ))}
            </div>
          </div>
        )}

        {/* Parent Comment */}
        {session.parentOpenResponse && (
          <div className="intake-card">
            <h3 className="font-heading font-semibold mb-3 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-info" />הערת הורה</h3>
            <div className="p-3 bg-muted/50 rounded-xl"><p className="text-sm">{session.parentOpenResponse}</p></div>
          </div>
        )}

        {/* Personal Plan Export */}
        <div className="print:hidden space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <button onClick={() => handleExportPersonalPlan()}
              className="btn-intake bg-success/10 text-success text-sm flex items-center justify-center gap-2 hover:bg-success/20 transition-colors w-full">
              <ScrollText className="w-4 h-4" /> הפק תכנית אישית — המלצות ודרכי פעולה
            </button>
            <button onClick={() => handleExportPersonalPlan({ grayscale: true })}
              className="btn-intake bg-muted text-foreground text-sm flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors w-full"
              title="גרסה ללא צבע — קובץ קטן יותר">
              <ScrollText className="w-4 h-4" /> הפק תכנית אישית — שחור לבן (קובץ קטן)
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            <button onClick={() => handleExportEmpoweringPlan()}
              className="btn-intake bg-primary/10 text-primary text-sm flex items-center justify-center gap-2 hover:bg-primary/20 transition-colors w-full"
              title="דף עבודה משותף בשפה מעצימה — לתלמיד/ה ולמחנכת">
              <ScrollText className="w-4 h-4" /> דף עבודה — תכנית משותפת (PDF)
            </button>
            <button onClick={() => handleExportEmpoweringPlan({ grayscale: true })}
              className="btn-intake bg-muted text-foreground text-sm flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors w-full"
              title="דף עבודה משותף בשחור לבן — קובץ קטן">
              <ScrollText className="w-4 h-4" /> דף עבודה משותף — שחור לבן
            </button>
          </div>
          <div>
            <button onClick={handleExportEmpoweringPlanDoc}
              className="btn-intake bg-accent/10 text-accent-foreground text-sm flex items-center justify-center gap-2 hover:bg-accent/20 transition-colors w-full border border-accent/30"
              title="הורדת דף העבודה כמסמך Word לעריכה">
              <ScrollText className="w-4 h-4" /> דף עבודה משותף — הורדה כ־Word (ניתן לעריכה)
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            <button onClick={() => generatePerspectivePDF(session, "parent")}
              disabled={Object.keys(session.parentResponses || {}).length === 0}
              className="btn-intake bg-info/10 text-info text-sm flex items-center justify-center gap-2 hover:bg-info/20 transition-colors w-full disabled:opacity-40"
              title="תמונת מצב המבוססת רק על תשובות ההורה">
              <ScrollText className="w-4 h-4" /> תמונת מצב — מצד ההורה בלבד
            </button>
            <button onClick={() => generatePerspectivePDF(session, "staff")}
              disabled={Object.keys(session.staffResponses || {}).length === 0}
              className="btn-intake bg-warning/10 text-warning text-sm flex items-center justify-center gap-2 hover:bg-warning/20 transition-colors w-full disabled:opacity-40"
              title="תמונת מצב המבוססת רק על תשובות הצוות">
              <ScrollText className="w-4 h-4" /> תמונת מצב — מצד הצוות בלבד
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            <button onClick={() => generatePerspectivePDF(session, "parent", { grayscale: true })}
              disabled={Object.keys(session.parentResponses || {}).length === 0}
              className="btn-intake bg-muted text-foreground text-sm flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors w-full disabled:opacity-40">
              <ScrollText className="w-4 h-4" /> תמונת מצב הורה — שחור לבן
            </button>
            <button onClick={() => generatePerspectivePDF(session, "staff", { grayscale: true })}
              disabled={Object.keys(session.staffResponses || {}).length === 0}
              className="btn-intake bg-muted text-foreground text-sm flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors w-full disabled:opacity-40">
              <ScrollText className="w-4 h-4" /> תמונת מצב צוות — שחור לבן
            </button>
          </div>
        </div>

        {!viewerMode && (
        <>
        {/* Admin Notes */}
        <div className="intake-card print:hidden">
          <h3 className="font-heading font-semibold mb-2">הערות צוות</h3>
          <p className="text-xs text-muted-foreground mb-3">הערות פנימיות — מופיעות בדוח הצוות ובתכנית האישית.</p>
          <textarea
            className="w-full bg-background border border-input rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            rows={4} value={notes}
            onChange={(e) => { setNotes(e.target.value); setNotesSaved(false); }}
            placeholder="הוסף הערות..."
          />
          <div className="flex items-center gap-2 mt-2">
            <button onClick={handleSaveNotes} className="btn-intake bg-secondary text-secondary-foreground text-sm">שמור הערות</button>
            {notesSaved && <span className="text-xs text-success flex items-center gap-1 animate-fade-in"><CheckCircle className="w-3 h-3" /> נשמר</span>}
          </div>
        </div>

        {/* Close / Reopen / Reassessment / Staff */}
        <div className="flex flex-col gap-3 print:hidden">
          <div className="flex gap-3">
            {session.status !== "completed" ? (
              <button onClick={handleCloseIntake} className="btn-intake bg-primary text-primary-foreground flex-1 flex items-center justify-center gap-2">
                <Lock className="w-4 h-4" /> סגור תהליך קליטה
              </button>
            ) : (
              <button onClick={handleReopenIntake} className="btn-intake bg-secondary text-secondary-foreground flex-1 flex items-center justify-center gap-2">
                <Unlock className="w-4 h-4" /> פתח מחדש
              </button>
            )}
          </div>
          <button onClick={() => navigate(`/staff/${session.id}`)}
            className="btn-intake bg-warning/10 text-warning flex items-center justify-center gap-2 border border-warning/20 hover:bg-warning/20 transition-colors">
            <ClipboardList className="w-4 h-4" /> מלא שאלון צוות עבור {session.studentName}
          </button>
        </div>

        {/* Semester Summary Generator */}
        <div className="intake-card border-info/20 print:hidden">
          <h3 className="font-heading font-semibold mb-3 flex items-center gap-2">
            <FileBarChart className="w-5 h-5 text-info" />
            תקציר לתעודה
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            הפקת תקציר מגמות וציונים למחצית א׳, מחצית ב׳ או סיכום שנתי. ניתן להעתיק ולהדביק באפליקציית התעודות.
          </p>
          <div className="flex gap-2 mb-4">
            {(["semester_a", "semester_b", "annual"] as SemesterType[]).map((type) => (
              <button
                key={type}
                onClick={() => handleGenerateSummary(type)}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all flex-1 ${
                  summaryType === type
                    ? "bg-info text-white shadow-md"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {SEMESTER_LABELS[type]}
              </button>
            ))}
          </div>

          {summaryText && (
            <div className="space-y-3">
              <div className="relative">
                <pre className="bg-card border border-border rounded-xl p-4 text-xs leading-relaxed whitespace-pre-wrap overflow-auto max-h-80 font-sans" dir="rtl">
                  {summaryText}
                </pre>
                <button
                  onClick={handleCopySummary}
                  className="absolute top-2 left-2 p-2 rounded-lg bg-background/80 hover:bg-muted border border-border transition-colors"
                  title="העתק תקציר"
                >
                  {summaryCopied ? <CheckCircle className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                </button>
              </div>
              {summaryCopied && (
                <p className="text-xs text-success flex items-center gap-1 animate-fade-in">
                  <CheckCircle className="w-3 h-3" /> התקציר הועתק ללוח
                </p>
              )}
            </div>
          )}
        </div>

        {/* Assessment Rounds Management */}
        <div className="intake-card border-primary/20 print:hidden">
          <h3 className="font-heading font-semibold mb-3 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" />
            סבבי הערכה — מעקב מגמות
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            ניתן לפתוח סבבי הערכה חוזרים לאורך השנה כדי למדוד שיפור והתקדמות. התלמיד וההורה ימלאו את השאלונים מחדש עם אותם קודים.
          </p>

          {/* Existing rounds */}
          {rounds.length > 0 && (
            <div className="space-y-2 mb-4">
              {rounds.map((r) => {
                const studentDone = r.student_status === 'completed' || r.student_status === 'not_required';
                const parentDone = r.parent_status === 'completed' || r.parent_status === 'not_required';
                const allDone = studentDone && parentDone;
                const studentCount = Object.keys(r.student_responses).length;
                const parentCount = Object.keys(r.parent_responses).length;
                return (
                  <div key={r.id} className={`p-3 rounded-xl border ${allDone ? "bg-success/5 border-success/20" : "bg-accent border-primary/10"}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{r.round_label}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">סבב {r.round_number}</span>
                      </div>
                      <span className={`text-xs font-medium ${allDone ? "text-success" : "text-primary"}`}>
                        {allDone ? "✓ הושלם" : "ממתין"}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-1 text-[11px] text-muted-foreground">
                      {r.participants !== 'parent' && (
                        <span>תלמיד: {studentDone ? `✓ ${studentCount}/${studentParentItems.length}` : `${studentCount}/${studentParentItems.length}`}</span>
                      )}
                      {r.participants !== 'student' && (
                        <span>הורה: {parentDone ? `✓ ${parentCount}/${studentParentItems.length}` : `${parentCount}/${studentParentItems.length}`}</span>
                      )}
                      <span>{new Date(r.created_at).toLocaleDateString("he-IL")}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* New round form */}
          {showNewRound ? (
            <div className="p-4 bg-muted/30 rounded-xl space-y-3">
              <input
                type="text"
                placeholder='שם הסבב (למשל: "אמצע שנה", "סוף שנה")'
                value={newRoundLabel}
                onChange={(e) => setNewRoundLabel(e.target.value)}
                className="w-full bg-background border border-input rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex gap-2">
                {[
                  { value: "both", label: "תלמיד + הורה" },
                  { value: "student", label: "תלמיד בלבד" },
                  { value: "parent", label: "הורה בלבד" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setNewRoundParticipants(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      newRoundParticipants === opt.value
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">בחר שאלונים לסבב זה:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "quality_of_life", label: "איכות חיים" },
                    { value: "locus_of_control", label: "מיקוד שליטה" },
                    { value: "self_efficacy", label: "מסוגלות עצמית" },
                    { value: "cognitive_flexibility", label: "גמישות קוגניטיבית" },
                    { value: "learning_characteristics", label: "מאפייני למידה" },
                  ].map((opt) => {
                    const active = newRoundSections.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        onClick={() =>
                          setNewRoundSections((prev) =>
                            prev.includes(opt.value)
                              ? prev.filter((s) => s !== opt.value)
                              : [...prev, opt.value]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-input hover:bg-muted/40"
                        }`}
                      >
                        {active ? "✓ " : ""}{opt.label}
                      </button>
                    );
                  })}
                </div>
                {newRoundSections.length === 0 && (
                  <p className="text-xs text-destructive">יש לבחור לפחות שאלון אחד</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateRound}
                  disabled={newRoundSections.length === 0 || !newRoundLabel.trim()}
                  className="btn-intake bg-primary text-primary-foreground text-sm flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  פתח סבב
                </button>
                <button onClick={() => setShowNewRound(false)} className="btn-intake bg-muted text-muted-foreground text-sm">
                  ביטול
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowNewRound(true)}
              className="btn-intake bg-accent text-accent-foreground flex items-center justify-center gap-2 border border-primary/20 hover:bg-accent/80 transition-colors w-full"
            >
              <RefreshCw className="w-4 h-4" /> פתח סבב הערכה חדש
            </button>
          )}
        </div>

        {/* Multi-Round Trend Chart */}
        {multiRoundTimelineData && multiRoundTimelineData.data.length > 1 && (
          <div className="intake-card border-info/20">
            <h3 className="font-heading font-semibold mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-info" />
              מגמות לאורך זמן — כל סבבי ההערכה
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              הגרף מציג את ההתקדמות בארבעת המדדים לאורך כל סבבי ההערכה.
            </p>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={multiRoundTimelineData.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                {multiRoundTimelineData.domains.map((d, i) => {
                  const colors = ["hsl(165, 35%, 42%)", "hsl(200, 60%, 50%)", "hsl(35, 80%, 50%)", "hsl(280, 50%, 55%)"];
                  return (
                    <Line key={d.key} type="monotone" dataKey={d.label} stroke={colors[i]} strokeWidth={2} dot={{ r: 4 }} />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Peer chemistry — relationships */}
        <div className="intake-card">
          <h3 className="font-heading font-semibold mb-1 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            כימיה חברתית ושיבוץ עם עמיתים
          </h3>
          <p className="text-xs text-muted-foreground mb-3">
            סמן/י תלמידים שכדאי <span className="font-bold">להימנע</span> משיבוץ יחד באותה כיתה, ותלמידים שרצוי לשבץ יחד. הנתונים ישולבו במנוע השיבוץ ובבדיקות ההעברה.
          </p>
          <input
            value={relSearch}
            onChange={(e) => setRelSearch(e.target.value)}
            placeholder="חיפוש תלמיד/ה..."
            dir="rtl"
            className="w-full bg-background border border-input rounded-lg px-3 py-1.5 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <div className="max-h-64 overflow-y-auto border border-border rounded-xl divide-y divide-border mb-3">
            {allSessions
              .filter((p) => p.id !== session.id && p.status !== "archived")
              .filter((p) => !relSearch.trim() || p.studentName.includes(relSearch.trim()))
              .slice(0, 200)
              .map((p) => {
                const isAvoid = avoidIds.includes(p.id);
                const isPrefer = preferIds.includes(p.id);
                return (
                  <div key={p.id} className="flex items-center gap-2 px-3 py-1.5">
                    <span className="flex-1 text-sm truncate">{p.studentName} {p.classGroup && <span className="text-[10px] text-muted-foreground">· {p.classGroup}</span>}</span>
                    <button
                      onClick={() => {
                        setPreferIds((prev) => prev.filter((x) => x !== p.id));
                        setAvoidIds((prev) => isAvoid ? prev.filter((x) => x !== p.id) : [...prev, p.id]);
                      }}
                      className={`text-[11px] px-2 py-1 rounded-md border transition-colors ${isAvoid ? "bg-destructive/10 border-destructive text-destructive font-bold" : "bg-card border-border text-muted-foreground hover:border-destructive/40"}`}
                    >
                      הימנע
                    </button>
                    <button
                      onClick={() => {
                        setAvoidIds((prev) => prev.filter((x) => x !== p.id));
                        setPreferIds((prev) => isPrefer ? prev.filter((x) => x !== p.id) : [...prev, p.id]);
                      }}
                      className={`text-[11px] px-2 py-1 rounded-md border transition-colors ${isPrefer ? "bg-success/10 border-success text-success font-bold" : "bg-card border-border text-muted-foreground hover:border-success/40"}`}
                    >
                      העדף
                    </button>
                  </div>
                );
              })}
            {allSessions.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">אין תלמידים נוספים במערכת</p>
            )}
          </div>
          <textarea
            value={relNotes}
            onChange={(e) => setRelNotes(e.target.value)}
            placeholder="הערות איכותניות — דינמיקות חברתיות, קונפליקטים ידועים, קשרים תומכים..."
            dir="rtl"
            rows={3}
            className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
          <div className="flex items-center gap-2">
            <button
              disabled={relSaving}
              onClick={async () => {
                setRelSaving(true);
                const updated = await updateSessionDB(session.id, { relationships: { avoid: avoidIds, prefer: preferIds, notes: relNotes } } as any);
                setRelSaving(false);
                if (updated) {
                  setSession(updated);
                  setRelSaved(true);
                  setTimeout(() => setRelSaved(false), 1500);
                }
              }}
              className="btn-intake bg-primary text-primary-foreground text-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              {relSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : relSaved ? <CheckCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
              {relSaved ? "נשמר" : "שמור כימיה חברתית"}
            </button>
            <span className="text-[11px] text-muted-foreground">
              {avoidIds.length} להימנע · {preferIds.length} להעדיף
            </span>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="intake-card border-destructive/30 bg-destructive/5">
          <h3 className="font-heading font-semibold mb-2 flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            אזור מסוכן — ניהול תלמיד
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            ניתן להעביר את התלמיד לארכיון (ניתן לשחזר) או למחוק לצמיתות (דורש סיסמת מנהל).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setShowResetDialog(true); setResetPassword(""); setResetError(""); setResetTargets({ student: false, parent: false, staff: false }); }}
              className="btn-intake bg-amber-100 text-amber-900 text-sm flex items-center gap-2 hover:bg-amber-200"
            >
              <RotateCcw className="w-4 h-4" />
              איפוס שאלונים
            </button>
            <button
              onClick={handleArchive}
              disabled={archiving}
              className="btn-intake bg-muted text-foreground text-sm flex items-center gap-2 hover:bg-muted/70 disabled:opacity-50"
            >
              <Archive className="w-4 h-4" />
              {session.status === "archived" ? "החזרה מארכיון" : "העברה לארכיון"}
            </button>
            <button
              onClick={() => { setShowDeleteDialog(true); setDeletePassword(""); setDeleteError(""); }}
              className="btn-intake bg-destructive text-destructive-foreground text-sm flex items-center gap-2 hover:bg-destructive/90"
            >
              <Trash2 className="w-4 h-4" />
              מחיקת תלמיד מהמערכת
            </button>
          </div>
        </div>
        </>
        )}

        {showResetDialog && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => !resetting && setShowResetDialog(false)}>
            <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-3 text-amber-700">
                <RotateCcw className="w-5 h-5" />
                <h3 className="font-heading font-bold text-lg">איפוס שאלונים</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                הפעולה תמחק את התשובות של השאלונים שנבחרו עבור <strong className="text-foreground">{session.studentName}</strong>. פעולה זו אינה הפיכה.
              </p>
              <div className="space-y-2 mb-3">
                {[
                  { key: "student" as const, label: "שאלון תלמיד/ה", count: Object.keys(session.studentResponses || {}).length },
                  { key: "parent" as const, label: "שאלון הורה", count: Object.keys(session.parentResponses || {}).length },
                  { key: "staff" as const, label: "הערכת צוות", count: Object.keys(session.staffResponses || {}).length },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-2 p-2 rounded-lg border border-input hover:bg-muted/40 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resetTargets[opt.key]}
                      onChange={(e) => { setResetTargets((prev) => ({ ...prev, [opt.key]: e.target.checked })); setResetError(""); }}
                    />
                    <span className="text-sm flex-1">{opt.label}</span>
                    <span className="text-xs text-muted-foreground">{opt.count} תשובות</span>
                  </label>
                ))}
              </div>
              <label className="block text-xs font-medium mb-1">סיסמת מנהל</label>
              <input
                type="password"
                value={resetPassword}
                onChange={(e) => { setResetPassword(e.target.value); setResetError(""); }}
                className="w-full p-2 rounded-lg border border-input bg-background text-sm mb-2"
                placeholder="הזן 9020"
              />
              {resetError && <p className="text-xs text-destructive mb-2">{resetError}</p>}
              {resetDone && <p className="text-xs text-success mb-2">האיפוס בוצע ✓</p>}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={handleResetQuestionnaires}
                  disabled={resetting || !resetPassword}
                  className="btn-intake bg-amber-600 text-white text-sm flex-1 disabled:opacity-50"
                >
                  {resetting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "אפס שאלונים"}
                </button>
                <button onClick={() => setShowResetDialog(false)} disabled={resetting} className="btn-intake bg-muted text-muted-foreground text-sm">
                  ביטול
                </button>
              </div>
            </div>
          </div>
        )}

        {showDeleteDialog && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => !deleting && setShowDeleteDialog(false)}>
            <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-3 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-heading font-bold text-lg">מחיקת תלמיד</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                הפעולה תמחק לצמיתות את <strong className="text-foreground">{session.studentName}</strong> ואת כל הנתונים הקשורים אליו. לא ניתן לשחזר.
              </p>
              <label className="block text-xs font-medium mb-1">סיסמת מנהל</label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => { setDeletePassword(e.target.value); setDeleteError(""); }}
                className="w-full p-2 rounded-lg border border-input bg-background text-sm mb-2"
                placeholder="הזן 9020"
                autoFocus
              />
              {deleteError && <p className="text-xs text-destructive mb-2">{deleteError}</p>}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={handleDelete}
                  disabled={deleting || !deletePassword}
                  className="btn-intake bg-destructive text-destructive-foreground text-sm flex-1 disabled:opacity-50"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "מחק לצמיתות"}
                </button>
                <button onClick={() => setShowDeleteDialog(false)} disabled={deleting} className="btn-intake bg-muted text-muted-foreground text-sm">
                  ביטול
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {editOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 print:hidden" onClick={() => !editSaving && setEditOpen(false)}>
          <div className="bg-card rounded-2xl shadow-xl max-w-lg w-full max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg">עריכת פרטי תלמיד</h3>
              <button onClick={() => setEditOpen(false)} disabled={editSaving} className="p-2 rounded-lg hover:bg-muted text-muted-foreground">✕</button>
            </div>
            <div className="p-5 space-y-3">
              {[
                { key: "studentName", label: "שם התלמיד", dir: "rtl", type: "text" },
                { key: "studentIdNumber", label: "ת.ז תלמיד", dir: "ltr", type: "text" },
                { key: "grade", label: "כיתה", dir: "rtl", type: "text" },
                { key: "studentPhone", label: "טלפון תלמיד", dir: "ltr", type: "tel" },
                { key: "parentName", label: "שם הורה", dir: "rtl", type: "text" },
                { key: "parentPhone", label: "טלפון הורה", dir: "ltr", type: "tel" },
                { key: "secondParentName", label: "שם הורה נוסף (אופציונלי)", dir: "rtl", type: "text" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium mb-1 text-muted-foreground">{f.label}</label>
                  <input
                    type={f.type}
                    dir={f.dir}
                    value={(editForm as any)[f.key]}
                    onChange={(e) => setEditForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full p-2 rounded-lg border border-input bg-background text-sm"
                  />
                </div>
              ))}
              {editSaved && <p className="text-xs text-success flex items-center gap-1"><CheckCircle className="w-3 h-3" /> נשמר בהצלחה</p>}
            </div>
            <div className="border-t border-border p-4 flex gap-2">
              <button onClick={() => setEditOpen(false)} disabled={editSaving} className="btn-intake bg-muted text-muted-foreground flex-1">ביטול</button>
              <button onClick={handleSaveEdit} disabled={editSaving} className="btn-intake bg-primary text-primary-foreground flex-1 disabled:opacity-50">
                {editSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "שמור שינויים"}
              </button>
            </div>
          </div>
        </div>
      )}
      <ResponsesViewer session={viewerSession} open={showResponses} onClose={() => setShowResponses(false)} />
    </div>
  );
};

export default StudentProfile;
