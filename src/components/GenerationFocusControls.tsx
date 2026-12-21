"use client";

import { Button } from "@/components/ui/button";
import GenerationFocusDialog from "@/components/GenerationFocusDialog";
import { useLanguage } from "@/components/LanguageProvider";
import type { useGenerationFocus } from "@/hooks/useGenerationFocus";

type FocusControls = ReturnType<typeof useGenerationFocus>;

interface GenerationFocusControlsProps {
  documentId?: string;
  groupId?: string;
  controls: FocusControls;
}

export default function GenerationFocusControls({
  documentId,
  groupId,
  controls,
}: GenerationFocusControlsProps) {
  const { t } = useLanguage();
  const {
    isGroup,
    focusDialogOpen,
    setFocusDialogOpen,
    generationMode,
    generationFocus,
    activeMode,
    activeFocus,
    hasAnyContent,
    showChoosePrompt,
    handleFocusConfirm,
    openChangeFocusDialog,
    dialogRequired,
    focusValidationError,
  } = controls;

  const currentLabel =
    activeMode === "focused" && activeFocus
      ? t("generateFocus.current.focused", { focus: activeFocus })
      : isGroup
        ? t("generateFocus.current.generalGroup")
        : t("generateFocus.current.general");

  return (
    <>
      {showChoosePrompt && (
        <div className="rounded-2xl bg-card px-4 py-4 mb-6 ring-1 ring-foreground/[0.08] flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="text-sm text-muted-foreground flex-1 leading-relaxed">
            {t("generateFocus.choosePrompt")}
          </p>
          <Button
            type="button"
            size="sm"
            className="shrink-0 w-full sm:w-auto"
            onClick={() => setFocusDialogOpen(true)}
          >
            {t("generateFocus.submit")}
          </Button>
        </div>
      )}

      {hasAnyContent && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="text-sm font-semibold text-foreground min-w-0 flex-1 truncate">
            {currentLabel}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 w-full sm:w-auto"
            onClick={openChangeFocusDialog}
          >
            {t("generateFocus.changeButton")}
          </Button>
        </div>
      )}

      <GenerationFocusDialog
        open={focusDialogOpen}
        onOpenChange={setFocusDialogOpen}
        initialMode={generationMode}
        initialFocus={generationFocus}
        documentId={documentId}
        groupId={groupId}
        required={dialogRequired}
        validationError={focusValidationError}
        onConfirm={handleFocusConfirm}
      />
    </>
  );
}
