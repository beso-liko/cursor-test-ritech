"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/LanguageProvider";
import { cn } from "@/lib/utils";

export type GenerationFocusMode = "general" | "focused";

export interface GenerationFocusChoice {
  mode: GenerationFocusMode;
  focus?: string;
}

interface GenerationFocusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: GenerationFocusMode;
  initialFocus?: string;
  documentId?: string;
  groupId?: string;
  /** When true, the dialog cannot be dismissed until a valid choice is made. */
  required?: boolean;
  /** Server-side validation failure key, e.g. "off_topic". */
  validationError?: string | null;
  onConfirm: (choice: GenerationFocusChoice) => void;
}

export default function GenerationFocusDialog({
  open,
  onOpenChange,
  initialMode = "general",
  initialFocus = "",
  documentId,
  groupId,
  required = false,
  validationError = null,
  onConfirm,
}: GenerationFocusDialogProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<GenerationFocusMode>(initialMode);
  const [focusText, setFocusText] = useState(initialFocus);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGroup = Boolean(groupId);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setFocusText(initialFocus);
      setValidating(false);
      setError(
        validationError === "off_topic" ? t("generateFocus.offTopic") : null
      );
    }
  }, [open, initialMode, initialFocus, validationError, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "general") {
      onConfirm({ mode: "general" });
      onOpenChange(false);
      return;
    }

    const trimmed = focusText.trim();
    if (!trimmed) return;

    setValidating(true);
    try {
      const res = await fetch("/api/generate/validate-focus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(groupId ? { groupId } : { documentId }),
          focus: trimmed,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (res.status === 422 && data.error === "off_topic") {
        setError(t("generateFocus.offTopic"));
        return;
      }

      if (!res.ok) {
        setError(t("generateFocus.offTopic"));
        return;
      }

      onConfirm({ mode: "focused", focus: trimmed });
      onOpenChange(false);
    } finally {
      setValidating(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && required) return;
    onOpenChange(nextOpen);
  };

  const submitDisabled =
    validating || (mode === "focused" && !focusText.trim());

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!required}>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("generateFocus.title")}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("generateFocus.title")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-5">
            <button
              type="button"
              onClick={() => {
                setMode("general");
                setError(null);
              }}
              className={cn(
                "w-full rounded-2xl p-4 text-left transition-colors ring-1",
                mode === "general"
                  ? "bg-primary/[0.06] ring-primary/40"
                  : "ring-foreground/[0.08] hover:ring-foreground/20"
              )}
            >
              <p className="text-sm font-semibold text-foreground">
                {isGroup
                  ? t("generateFocus.option.generalGroup")
                  : t("generateFocus.option.general")}
              </p>
            </button>

            <div
              className={cn(
                "rounded-2xl p-4 transition-colors ring-1",
                mode === "focused"
                  ? "bg-primary/[0.06] ring-primary/40"
                  : "ring-foreground/[0.08]"
              )}
            >
              <button
                type="button"
                onClick={() => {
                  setMode("focused");
                  setError(null);
                }}
                className="w-full text-left"
              >
                <p className="text-sm font-semibold text-foreground">
                  {t("generateFocus.option.focused")}
                </p>
              </button>

              {mode === "focused" && (
                <div className="mt-3">
                  <Label htmlFor="generation-focus" className="sr-only">
                    {t("generateFocus.option.focused")}
                  </Label>
                  <Textarea
                    id="generation-focus"
                    value={focusText}
                    onChange={(e) => {
                      setFocusText(e.target.value);
                      setError(null);
                    }}
                    placeholder={t("generateFocus.focus.placeholder")}
                    rows={3}
                    className="min-h-20 resize-none"
                    aria-invalid={Boolean(error)}
                  />
                </div>
              )}
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="submit"
              disabled={submitDisabled && !validating}
              loading={validating}
              className="w-full sm:w-auto"
            >
              {validating ? t("generateFocus.validating") : t("generateFocus.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
