import { russianBilingualView } from "@/components/IntakeRussianView";
import { useState, useCallback, useMemo } from "react";
import { questionnaireItems as allItems, ITEMS_PER_PAGE, sectionOrder, likertLabels, likertLabelsCharacterizes } from "@/data/questionnaires";
import LikertScale from "./LikertScale";
import ProgressHeader from "./ProgressHeader";
import { OPEN_QUESTION_KEYS, OPEN_QUESTION_LABELS } from "@/lib/types";
import { LogOut } from "lucide-react";
import { Gender, createGenderedText } from "@/lib/gender-utils";

interface QuestionnaireFlowProps {
  bilingualRussian?: boolean;
  role: "student" | "parent";
  responses: Record<string, number>;
  openResponses?: Record<string, string>;
  onUpdateResponse: (itemId: string, value: number) => void;
  onUpdateOpenResponse?: (key: string, value: string) => void;
  onComplete: () => void;
  onSaveAndExit?: () => void;
  gender?: Gender;
  allowedSections?: string[]; // empty/undefined => all
}

const QuestionnaireFlow = ({
  role,
  bilingualRussian = false,
  responses,
  openResponses = {},
  onUpdateResponse,
  onUpdateOpenResponse,
  onComplete,
  onSaveAndExit,
  gender = "unknown",
  allowedSections,
}: QuestionnaireFlowProps) => {
  const g = useMemo(() => createGenderedText(gender), [gender]);
  const questionnaireItems = useMemo(() => {
    if (!allowedSections || allowedSections.length === 0) return allItems;
    const set = new Set(allowedSections);
    return allItems.filter((it) => set.has(it.section));
  }, [allowedSections]);
  const totalItems = questionnaireItems.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const hasOpenQuestions = role === "student";
  const hasParentComment = role === "parent";
  const totalSteps = totalPages + (hasOpenQuestions ? 1 : 0) + (hasParentComment ? 1 : 0);

  const [currentPage, setCurrentPage] = useState(() => {
    // Resume from where user left off
    const answered = Object.keys(responses).length;
    if (answered >= totalItems && hasOpenQuestions) return totalPages;
    if (answered >= totalItems && hasParentComment) return totalPages;
    if (answered > 0) {
      return Math.min(Math.floor(answered / ITEMS_PER_PAGE), totalPages - 1);
    }
    return 0;
  });

  const isOpenPage = hasOpenQuestions && currentPage === totalPages;
  const isParentCommentPage = hasParentComment && currentPage === totalPages;

  const currentItems = useMemo(() => {
    if (isOpenPage || isParentCommentPage) return [];
    return questionnaireItems.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);
  }, [currentPage, isOpenPage, isParentCommentPage, questionnaireItems]);

  const currentSection = currentItems.length > 0
    ? sectionOrder.find((s) => s.section === currentItems[0].section)
    : null;

  const answeredOnPage = currentItems.filter((item) => responses[item.id] != null).length;
  const canProceed = isOpenPage || isParentCommentPage || answeredOnPage === currentItems.length;

  const totalAnswered = Object.keys(responses).length;

  const handleNext = useCallback(() => {
    if (currentPage < totalSteps - 1) {
      setCurrentPage((p) => p + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      onComplete();
    }
  }, [currentPage, totalSteps, onComplete]);

  const handleBack = useCallback(() => {
    if (currentPage > 0) {
      setCurrentPage((p) => p - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentPage]);

  const globalOffset = currentPage * ITEMS_PER_PAGE;

  return russianBilingualView((
    <div className={`max-w-lg md:max-w-2xl mx-auto px-4 sm:px-6 pb-8 ${bilingualRussian ? "pt-14" : ""}`}>
      <ProgressHeader
        bilingualRussian={bilingualRussian}
        current={totalAnswered}
        total={totalItems}
        sectionLabel={currentSection?.label}
      />

      {/* Save & Exit */}
      {onSaveAndExit && (
        <div className="flex justify-end mt-2">
          <button
            onClick={onSaveAndExit}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-muted"
          >
            <LogOut className="w-3.5 h-3.5" />
            שמור וצא
          </button>
        </div>
      )}

      {!isOpenPage && !isParentCommentPage && (
        <div className="mt-4 space-y-2">
          {currentItems.map((item, idx) => (
            <LikertScale
              bilingualRussian={bilingualRussian}
              key={item.id}
              questionNumber={globalOffset + idx + 1}
              questionText={role === "student" ? (gender === "female" && item.studentTextFemale ? item.studentTextFemale : item.studentText) : item.parentText}
              value={responses[item.id]}
              onChange={(val) => onUpdateResponse(item.id, val)}
              gender={gender}
              labels={item.scaleType === "characterizes" ? likertLabelsCharacterizes : likertLabels}
            />
          ))}
        </div>
      )}

      {isOpenPage && (
        <div className="mt-4 space-y-4 animate-fade-in">
          <h3 className="text-lg font-heading font-semibold">עוד קצת עליך...</h3>
          <p className="text-sm text-muted-foreground">{g("אלה שאלות פתוחות. אפשר לכתוב כמה שרוצים או לדלג.", "אלה שאלות פתוחות. אפשר לכתוב כמה שרוצות או לדלג.")}</p>
          {OPEN_QUESTION_KEYS.map((key) => (
            <div key={key} className="intake-card-soft">
              <label className="block text-sm font-medium mb-2">{OPEN_QUESTION_LABELS[key]}</label>
              <textarea
                className="w-full bg-background border border-input rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                rows={3}
                value={openResponses[key] || ""}
                onChange={(e) => onUpdateOpenResponse?.(key, e.target.value)}
                placeholder={g("כתוב כאן...", "כתבי כאן...")}
              />
            </div>
          ))}
        </div>
      )}

      {isParentCommentPage && (
        <div className="mt-4 space-y-4 animate-fade-in">
          <h3 className="text-lg font-heading font-semibold">הערות נוספות</h3>
          <p className="text-sm text-muted-foreground">אם יש משהו נוסף שתרצו לשתף אותנו, זה המקום.</p>
          <div className="intake-card-soft">
            <label className="block text-sm font-medium mb-2">הערה חופשית (אופציונלי)</label>
            <textarea
              className="w-full bg-background border border-input rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              rows={4}
              value={openResponses["parent_comment"] || ""}
              onChange={(e) => onUpdateOpenResponse?.("parent_comment", e.target.value)}
              placeholder="כתבו כאן..."
            />
          </div>
        </div>
      )}

      <div className="flex gap-3 mt-6">
        {currentPage > 0 && (
          <button
            onClick={handleBack}
            className="btn-intake bg-secondary text-secondary-foreground flex-1"
          >
            חזרה
          </button>
        )}
        <button
          onClick={handleNext}
          disabled={!canProceed}
          className={`btn-intake flex-1 ${
            canProceed
              ? "bg-primary text-primary-foreground shadow-md hover:shadow-lg"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          }`}
        >
          {currentPage === totalSteps - 1 ? "סיום" : "המשך"}
        </button>
      </div>

      {!canProceed && !isOpenPage && !isParentCommentPage && (
        <p className="text-center text-xs text-muted-foreground mt-2">
          יש לענות על כל השאלות כדי להמשיך
        </p>
      )}

      {/* Micro-feedback on answer */}
      {canProceed && !isOpenPage && !isParentCommentPage && currentPage < totalSteps - 1 && (
        <p className="text-center text-xs text-success mt-2 animate-fade-in">
          מעולה, נשמר ✓
        </p>
      )}
    </div>
  ), bilingualRussian);
};

export default QuestionnaireFlow;
