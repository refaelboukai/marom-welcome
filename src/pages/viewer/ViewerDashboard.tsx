import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSessionsDB, getClassGroups, DEFAULT_CLASS_GROUPS, ClassGroupsMap, updateSessionDB, getWelcomeMessage } from "@/lib/supabase-storage";
import { IntakeSession } from "@/lib/types";
import { ChevronLeft, Folder, FolderOpen, Loader2, Search, Users, ArrowRight, List, LayoutGrid, Columns3, ClipboardList, PenLine, MessageCircle } from "lucide-react";
import { getClassSpace } from "@/lib/class-spaces";
import { allQuestionnaireItems, studentParentItems } from "@/data/questionnaires";
import { openWhatsApp, normalizePhone, preOpenTab } from "@/lib/whatsapp";
import { buildIntakeMessage } from "@/lib/intake-message";

const STAFF_TOTAL = allQuestionnaireItems.length;
const SP_TOTAL = studentParentItems.length;




type ViewMode = "list" | "grid" | "columns";

const ViewerDashboard = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<IntakeSession[]>([]);
  const [classGroups, setClassGroups] = useState<ClassGroupsMap>(DEFAULT_CLASS_GROUPS);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (localStorage.getItem("viewer_view_mode") as ViewMode) || "grid"
  );
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [phonePrompt, setPhonePrompt] = useState<IntakeSession | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const sendParentWhatsApp = async (s: IntakeSession, phoneOverride?: string, preOpened?: Window | null) => {
    const rawPhone = phoneOverride ?? s.parentPhone ?? "";
    if (!normalizePhone(rawPhone)) {
      if (preOpened && !preOpened.closed) preOpened.close();
      setPhonePrompt(s);
      setPhoneInput(rawPhone);
      setPhoneError(rawPhone ? "מספר לא תקין — הזן מספר נייד תקין" : "");
      return;
    }
    const base = await getWelcomeMessage();
    const msg = buildIntakeMessage({ sessionId: s.id, role: "parent", kind: "welcome", hebrew: base, code: s.parentCode });
    openWhatsApp(rawPhone, msg, preOpened);
  };

  const handleSavePhoneAndSend = async () => {
    if (!phonePrompt) return;
    if (!normalizePhone(phoneInput)) {
      setPhoneError("מספר לא תקין — לדוגמה 0541234567");
      return;
    }
    const tab = preOpenTab();
    const target = phonePrompt;
    await updateSessionDB(target.id, { parentPhone: phoneInput });
    setSessions((prev) => prev.map((x) => (x.id === target.id ? { ...x, parentPhone: phoneInput } : x)));
    setPhonePrompt(null);
    setPhoneError("");
    await sendParentWhatsApp({ ...target, parentPhone: phoneInput }, phoneInput, tab);
  };


  const changeView = (mode: ViewMode) => {
    setViewMode(mode);
    setSelectedFolder(null);
    localStorage.setItem("viewer_view_mode", mode);
  };

  useEffect(() => {
    (async () => {
      const [s, g] = await Promise.all([getSessionsDB(), getClassGroups()]);
      setSessions(s);
      setClassGroups(g);
      setLoading(false);
    })();
  }, []);

  const active = useMemo(
    () => sessions.filter((s) => s.status !== "archived"),
    [sessions]
  );

  const folders = useMemo(() => {
    const q = query.trim();
    const byKey = Object.entries(classGroups).map(([key, label]) => ({
      key,
      label,
      students: active
        .filter((s) => s.classGroup === key)
        .filter((s) => !q || s.studentName.includes(q))
        .sort((a, b) => a.studentName.localeCompare(b.studentName, "he")),
    }));
    const unassigned = active
      .filter((s) => !s.classGroup || !classGroups[s.classGroup])
      .filter((s) => !q || s.studentName.includes(q))
      .sort((a, b) => a.studentName.localeCompare(b.studentName, "he"));
    if (unassigned.length) byKey.push({ key: "__unassigned", label: "ללא שיוך כיתה", students: unassigned });
    return byKey;
  }, [active, classGroups, query]);

  useEffect(() => {
    if (query.trim()) setOpen("__all__");
  }, [query]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const StudentRow = ({ s }: { s: IntakeSession }) => {
    const staffAnswered = Object.keys(s.staffResponses || {}).length;
    const staffPct = Math.round((staffAnswered / STAFF_TOTAL) * 100);
    const studentPct = Math.round((Object.keys(s.studentResponses || {}).length / SP_TOTAL) * 100);
    const parentPct = Math.round((Object.keys(s.parentResponses || {}).length / SP_TOTAL) * 100);
    const tone = (pct: number) =>
      pct >= 100
        ? "border-success/40 bg-success/10 text-success"
        : pct > 0
          ? "border-warning/40 bg-warning/10 text-warning"
          : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary";
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 px-1">
          <span className="flex-1 min-w-0 text-[10px] text-muted-foreground text-right truncate">פרופיל</span>
          <span className="text-[10px] text-muted-foreground w-16 text-center">תלמיד</span>
          <span className="text-[10px] text-muted-foreground w-16 text-center">הורה</span>
          <span className="text-[10px] text-muted-foreground w-16 text-center">צוות</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(`/viewer/student/${s.id}`)}
            className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors text-right"
          >
            <span className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
              {s.studentName.charAt(0)}
            </span>
            <span className="flex-1 text-sm truncate">{s.studentName}</span>
            {s.grade && <span className="text-[11px] text-muted-foreground">כיתה {s.grade}</span>}
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <button
            onClick={() => navigate(`/student/${s.id}?from=viewer`)}
            title="פתיחת השאלון למילוי יחד עם התלמיד/ה"
            className={`flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-medium transition-colors flex-shrink-0 w-16 ${tone(studentPct)}`}
          >
            <PenLine className="w-4 h-4" />
            {studentPct > 0 && <span>{studentPct}%</span>}
          </button>
          <button
            onClick={() => { const tab = preOpenTab(); sendParentWhatsApp(s, undefined, tab); }}
            title={parentPct >= 100 ? "ההורה סיים — שליחה חוזרת בוואטסאפ" : "שליחת השאלון להורה בוואטסאפ"}
            className={`flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-medium transition-colors flex-shrink-0 w-16 ${tone(parentPct)}`}
          >
            <MessageCircle className="w-4 h-4" />
            {parentPct > 0 && <span>{parentPct}%</span>}
          </button>
          <button
            onClick={() => navigate(`/staff/${s.id}?from=viewer`)}
            title="מילוי שאלון מחנך/ת"
            className={`flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-medium transition-colors flex-shrink-0 w-16 ${tone(staffPct)}`}
          >
            <ClipboardList className="w-4 h-4" />
            {staffPct > 0 && <span>{staffPct}%</span>}
          </button>
        </div>
      </div>
    );
  };



  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card border-b border-border px-4 py-3 sticky top-0 z-20 shadow-sm">
        <div className={`${viewMode === "columns" ? "max-w-7xl" : "max-w-4xl"} mx-auto flex items-center gap-3`}>
          <button onClick={() => navigate("/")} className="p-2 rounded-lg hover:bg-muted">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-heading font-bold">רשימות תלמידים</h1>
            <p className="text-xs text-muted-foreground">צפייה בפרופיל, הפקת תכניות ומילוי שאלוני מחנך/ת</p>
          </div>
          <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1">
            {([
              { mode: "list" as const, icon: List, title: "רשימה" },
              { mode: "grid" as const, icon: LayoutGrid, title: "תיקיות" },
              { mode: "columns" as const, icon: Columns3, title: "טורים" },
            ]).map(({ mode, icon: Icon, title }) => (
              <button
                key={mode}
                onClick={() => changeView(mode)}
                title={title}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === mode ? "bg-card shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="w-4 h-4" /> {active.length}
          </span>
        </div>
      </div>

      <div className={`${viewMode === "columns" ? "max-w-7xl" : "max-w-4xl"} mx-auto px-4 py-6 space-y-4`}>
        <div className="relative">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש תלמיד…"
            className="w-full text-sm bg-card border border-input rounded-2xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {viewMode === "columns" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 items-start">
            {folders.map((f) => (
              <div key={f.key} className="intake-card-soft">
                <div className="flex items-center gap-2 pb-3 mb-3 border-b border-border">
                  <FolderOpen className="w-4 h-4 text-primary" />
                  <span className="flex-1 font-heading font-semibold text-sm">{f.label}</span>
                  <span className="text-[11px] text-muted-foreground">{f.students.length}</span>
                </div>
                <div className="space-y-1.5">
                  {f.students.map((s) => <StudentRow key={s.id} s={s} />)}
                  {f.students.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-3">אין תלמידים</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {viewMode === "grid" && !selectedFolder && (
          <div className="space-y-4">
            <div className="text-right">
              <h2 className="font-heading font-bold text-lg">מרחבי הכיתות</h2>
              <p className="text-sm text-muted-foreground">בחר כיתה כדי להיכנס למרחב שלה</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {folders.map((f, i) => {
                const space = getClassSpace(f.label, i);
                const Icon = space.icon;
                return (
                  <button
                    key={f.key}
                    onClick={() => setSelectedFolder(f.key)}
                    className="rounded-2xl border p-5 text-right transition-all hover:shadow-md hover:-translate-y-0.5"
                    style={{
                      borderColor: `hsl(var(${space.hue}) / 0.25)`,
                      background: `linear-gradient(135deg, hsl(var(${space.hue}) / 0.10), hsl(var(${space.hue}) / 0.03))`,
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 bg-card"
                        style={{ border: `1px solid hsl(var(${space.hue}) / 0.3)` }}
                      >
                        <Icon className="w-6 h-6" style={{ color: `hsl(var(${space.hue}))` }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        {f.key !== "__unassigned" && <p className="text-xs text-muted-foreground">כיתת</p>}
                        <p className="font-heading font-bold text-xl leading-tight" style={{ color: `hsl(var(${space.hue}))` }}>
                          {space.name}
                        </p>
                        {space.motto && <p className="text-xs text-muted-foreground mt-0.5">{space.motto}</p>}
                        {space.teachers && <p className="text-xs font-medium mt-1">{space.teachers}</p>}
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-3">{f.students.length} תלמידים</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {viewMode === "grid" && selectedFolder && (() => {
          const folder = folders.find((f) => f.key === selectedFolder);
          const idx = folders.findIndex((f) => f.key === selectedFolder);
          const space = getClassSpace(folder?.label || "", Math.max(idx, 0));
          const Icon = space.icon;
          return (
          <div className="space-y-3 animate-fade-in">
            <button
              onClick={() => setSelectedFolder(null)}
              className="flex items-center gap-2 text-sm text-primary font-medium"
            >
              <ArrowRight className="w-4 h-4" /> חזרה למרחבי הכיתות
            </button>
            <div
              className="rounded-2xl border p-5"
              style={{
                borderColor: `hsl(var(${space.hue}) / 0.25)`,
                background: `linear-gradient(135deg, hsl(var(${space.hue}) / 0.10), hsl(var(${space.hue}) / 0.03))`,
              }}
            >
              <div className="flex items-center gap-4 pb-4 mb-4 border-b" style={{ borderColor: `hsl(var(${space.hue}) / 0.2)` }}>
                <div className="w-12 h-12 rounded-full bg-card flex items-center justify-center" style={{ border: `1px solid hsl(var(${space.hue}) / 0.3)` }}>
                  <Icon className="w-5 h-5" style={{ color: `hsl(var(${space.hue}))` }} />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">כיתת</p>
                  <p className="font-heading font-bold text-lg" style={{ color: `hsl(var(${space.hue}))` }}>{space.name}</p>
                  {space.teachers && <p className="text-xs font-medium">{space.teachers}</p>}
                </div>
                <span className="text-xs text-muted-foreground">{folder?.students.length || 0} תלמידים</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {(folder?.students || []).map((s) => (
                  <StudentRow key={s.id} s={s} />
                ))}
              </div>
            </div>
          </div>
          );
        })()}

        {viewMode === "list" && folders.map((f) => {
          const isOpen = open === f.key || open === "__all__";
          return (
            <div key={f.key} className="intake-card-soft overflow-hidden">
              <button
                onClick={() => setOpen(isOpen ? null : f.key)}
                className="w-full flex items-center gap-3 text-right"
              >
                {isOpen ? <FolderOpen className="w-5 h-5 text-primary" /> : <Folder className="w-5 h-5 text-primary" />}
                <span className="flex-1 font-heading font-semibold text-sm">{f.label}</span>
                <span className="text-xs text-muted-foreground">{f.students.length} תלמידים</span>
                <ChevronLeft className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? "-rotate-90" : ""}`} />
              </button>

              {isOpen && (
                <div className="mt-3 space-y-1.5 animate-fade-in">
                  {f.students.map((s) => <StudentRow key={s.id} s={s} />)}
                  {f.students.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-3">אין תלמידים בכיתה זו</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {phonePrompt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setPhonePrompt(null)}>
          <div className="bg-card rounded-2xl p-5 w-full max-w-sm space-y-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-heading font-bold">מספר נייד של ההורה</h3>
            <p className="text-xs text-muted-foreground">עבור {phonePrompt.studentName} — המספר יישמר במערכת.</p>
            <input
              value={phoneInput}
              onChange={(e) => { setPhoneInput(e.target.value); setPhoneError(""); }}
              placeholder="0541234567"
              dir="ltr"
              className="w-full text-sm bg-background border border-input rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {phoneError && <p className="text-xs text-destructive">{phoneError}</p>}
            <div className="flex gap-2">
              <button onClick={handleSavePhoneAndSend} className="btn-intake bg-primary text-primary-foreground text-sm flex-1">
                שמור ושלח
              </button>
              <button onClick={() => setPhonePrompt(null)} className="btn-intake bg-muted text-muted-foreground text-sm">
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </div>

  );
};

export default ViewerDashboard;