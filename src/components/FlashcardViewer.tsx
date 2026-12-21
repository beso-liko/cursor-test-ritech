"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Layers,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Flashcard } from "@/lib/supabase/types";
import { useLanguage } from "@/components/LanguageProvider";
import EmptyState from "@/components/EmptyState";

interface FlashcardViewerProps {
  cards: Flashcard[];
  isLoading: boolean;
  timedOut: boolean;
  onRegenerate: () => void;
}

export default function FlashcardViewer({
  cards,
  isLoading,
  timedOut,
  onRegenerate,
}: FlashcardViewerProps) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const prev = () => {
    setFlipped(false);
    setTimeout(() => setIndex((i) => Math.max(0, i - 1)), 150);
  };

  const next = () => {
    setFlipped(false);
    setTimeout(() => setIndex((i) => Math.min(cards.length - 1, i + 1)), 150);
  };

  useEffect(() => {
    if (cards.length === 0) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === " " || event.key === "Spacebar") {
        if (target?.closest("[data-flashcard]")) return;
        event.preventDefault();
        setFlipped((value) => !value);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setFlipped(false);
        setIndex((i) => Math.min(cards.length - 1, i + 1));
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setFlipped(false);
        setIndex((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cards.length]);

  if (isLoading && cards.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">{t("flashcards.generating")}</span>
        </div>
        <Skeleton className="h-56 w-full rounded-3xl" />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title={t("flashcards.empty.title")}
        description={t("flashcards.empty.desc")}
        actions={
          timedOut ? (
            <Button onClick={onRegenerate} variant="outline">
              <RefreshCw className="w-4 h-4" />
              {t("flashcards.generate")}
            </Button>
          ) : undefined
        }
      />
    );
  }

  const card = cards[Math.min(index, cards.length - 1)];

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <p className="text-numeral text-lg text-foreground">
          {index + 1}
          <span className="text-muted-foreground text-sm font-semibold">
            {" "}
            / {cards.length}
          </span>
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => {
              setIndex(0);
              setFlipped(false);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t("flashcards.restart")}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={onRegenerate}
            disabled={isLoading}
            loading={isLoading}
            aria-label={t("flashcards.generate")}
          >
            <span className="hidden sm:inline">{t("flashcards.generate")}</span>
          </Button>
        </div>
      </div>

      <button
        type="button"
        data-flashcard=""
        className="block w-full text-left cursor-pointer rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        style={{ perspective: "1000px" }}
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
      >
        <div
          className="relative transition-transform duration-500"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: "240px",
          }}
        >
          <div
            className="absolute inset-0 rounded-3xl bg-card ring-1 ring-foreground/[0.08] shadow-raise flex flex-col items-center justify-center p-8 text-center"
            style={{ backfaceVisibility: "hidden" }}
          >
            <p className="text-eyebrow text-primary mb-5">{t("flashcards.question")}</p>
            <p className="font-heading text-xl font-semibold tracking-[-0.03em] text-foreground leading-snug">
              {card.question}
            </p>
            <p className="text-xs text-muted-foreground mt-8">{t("flashcards.reveal")}</p>
          </div>

          <div
            className="absolute inset-0 rounded-3xl bg-emerald-500/10 ring-1 ring-emerald-500/25 flex flex-col items-center justify-center p-8 text-center"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <p className="text-eyebrow text-emerald-700 dark:text-emerald-400 mb-5">
              {t("flashcards.answer")}
            </p>
            <p className="text-base text-foreground leading-relaxed">{card.answer}</p>
          </div>
        </div>
      </button>

      <p className="text-center text-xs text-muted-foreground">{t("flashcards.keyboardHint")}</p>

      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={prev}
          disabled={index === 0}
          aria-label={t("flashcards.prev")}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        <div className="flex gap-1.5">
          {cards.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex(i);
              }}
              aria-label={t("flashcards.goTo", { n: i + 1 })}
              aria-current={i === index ? "true" : undefined}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === index ? "bg-primary w-5" : "bg-muted-foreground/30 w-1.5"
              )}
            />
          ))}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={next}
          disabled={index === cards.length - 1}
          aria-label={t("flashcards.next")}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
