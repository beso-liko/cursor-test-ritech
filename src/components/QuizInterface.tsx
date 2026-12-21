"use client";

import { useEffect, useState } from "react";
import { CheckCircle, XCircle, RotateCcw, Loader2, ClipboardList, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Quiz, QuizQuestion } from "@/lib/supabase/types";
import { useLanguage } from "@/components/LanguageProvider";
import EmptyState from "@/components/EmptyState";

interface QuizInterfaceProps {
  quiz: Quiz | null;
  isLoading: boolean;
  timedOut: boolean;
  onRegenerate: () => void;
}

type QuizPhase = "idle" | "active" | "result";

export default function QuizInterface({
  quiz: initialQuiz,
  isLoading,
  timedOut,
  onRegenerate,
}: QuizInterfaceProps) {
  const { t } = useLanguage();
  const [quiz, setQuiz] = useState<Quiz | null>(initialQuiz);
  const [phase, setPhase] = useState<QuizPhase>("idle");
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [retakeLoading, setRetakeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    if (initialQuiz) {
      setQuiz(initialQuiz);
      setPhase("idle");
    }
  }, [initialQuiz]);

  const startQuiz = () => {
    setPhase("active");
    setCurrentQ(0);
    setAnswers([]);
    setSelected(null);
    setShowExplanation(false);
  };

  const retake = async () => {
    if (!quiz) return;
    setRetakeLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/quiz-variant?quizId=${quiz.id}`);
      if (!res.ok) throw new Error("Failed to load variant");
      const variant: Quiz = await res.json();
      setQuiz(variant);
      setPhase("active");
      setCurrentQ(0);
      setAnswers([]);
      setSelected(null);
      setShowExplanation(false);
    } catch {
      setError(t("quiz.error"));
    } finally {
      setRetakeLoading(false);
    }
  };

  const handleAnswer = (optionIdx: number) => {
    if (selected !== null) return;
    setSelected(optionIdx);
    setShowExplanation(true);
  };

  const handleNext = async () => {
    if (selected === null || !quiz) return;
    const newAnswers = [...answers, selected];

    if (currentQ < quiz.questions.length - 1) {
      setAnswers(newAnswers);
      setCurrentQ((q) => q + 1);
      setSelected(null);
      setShowExplanation(false);
    } else {
      const score = newAnswers.filter(
        (ans, i) => ans === quiz.questions[i].correct
      ).length;

      await fetch("/api/quiz-result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId: quiz.id,
          score,
          total: quiz.questions.length,
          answers: newAnswers,
        }),
      }).catch(console.error);

      setAnswers(newAnswers);
      setPhase("result");
    }
  };

  if ((isLoading && !quiz) || retakeLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">{t("quiz.generating")}</span>
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={t("quiz.empty.title")}
        description={t("quiz.empty.desc")}
        actions={
          <>
            {error && <p className="text-sm text-destructive w-full">{error}</p>}
            {timedOut && (
              <Button onClick={onRegenerate} variant="outline">
                <RefreshCw className="w-4 h-4" />
                {t("quiz.generate")}
              </Button>
            )}
          </>
        }
      />
    );
  }

  if (phase === "idle") {
    return (
      <div className="max-w-md mx-auto py-10 text-center">
        <p className="text-eyebrow text-muted-foreground">{t("quiz.ready.title")}</p>
        <p className="text-numeral text-5xl text-foreground mt-4">{quiz.questions.length}</p>
        <p className="text-sm text-muted-foreground mt-2">
          {t("quiz.ready.questions", { n: quiz.questions.length })}
        </p>
        {error && <p className="text-sm text-destructive mt-3">{error}</p>}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2">
          <Button onClick={startQuiz} size="lg">
            {t("quiz.start")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={onRegenerate}
            disabled={isLoading}
            loading={isLoading}
          >
            {t("quiz.generate")}
          </Button>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    const score = answers.filter(
      (ans, i) => ans === quiz.questions[i].correct
    ).length;
    const pct = Math.round((score / quiz.questions.length) * 100);
    const grade =
      pct >= 90
        ? t("quiz.result.excellent")
        : pct >= 70
        ? t("quiz.result.good")
        : pct >= 50
        ? t("quiz.result.keep")
        : t("quiz.result.practice");

    return (
      <div className="max-w-lg mx-auto space-y-8">
        <div className="text-center py-4">
          <p className="text-heading text-foreground">{grade}</p>
          <p className="text-numeral text-6xl text-primary mt-3">{pct}%</p>
          <p className="text-sm text-muted-foreground mt-2">
            {t("quiz.result.score", { score, total: quiz.questions.length })}
          </p>
        </div>

        <div>
          <h3 className="text-eyebrow text-muted-foreground mb-3">
            {t("quiz.result.review")}
          </h3>
          <div className="space-y-2">
            {quiz.questions.map((q: QuizQuestion, i: number) => {
              const correct = answers[i] === q.correct;
              return (
                <div
                  key={i}
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm",
                    correct ? "bg-emerald-500/10" : "bg-red-500/10"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {correct ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="font-medium text-foreground">{q.question}</p>
                      {!correct && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                          {t("quiz.result.correct", { answer: q.options[q.correct] })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <Button variant="outline" className="w-full" onClick={retake}>
          <RotateCcw className="w-4 h-4" />
          {t("quiz.retake")}
        </Button>
      </div>
    );
  }

  const question = quiz.questions[currentQ];
  const progress = (currentQ / quiz.questions.length) * 100;

  return (
    <div className="max-w-xl space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-foreground">
            {t("quiz.question", { current: currentQ + 1, total: quiz.questions.length })}
          </p>
          <span className="text-xs text-muted-foreground tabular-nums">
            {t("quiz.progress", { pct: Math.round(progress) })}
          </span>
        </div>
        <Progress value={progress} />
      </div>

      <p className="font-heading text-xl font-semibold tracking-[-0.03em] text-foreground leading-snug">
        {question.question}
      </p>

      <div className="space-y-2.5">
        {question.options.map((option: string, i: number) => {
          const isSelected = selected === i;
          const isCorrect = i === question.correct;
          const revealed = selected !== null;

          return (
            <button
              key={i}
              type="button"
              disabled={revealed}
              onClick={() => handleAnswer(i)}
              className={cn(
                "w-full text-left px-4 py-3.5 rounded-2xl text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/45",
                !revealed &&
                  "bg-card ring-1 ring-foreground/[0.08] hover:ring-primary/40 hover:bg-primary/[0.04]",
                revealed && isCorrect &&
                  "bg-emerald-500/10 ring-1 ring-emerald-500/30 text-emerald-800 dark:text-emerald-300",
                revealed && isSelected && !isCorrect &&
                  "bg-red-500/10 ring-1 ring-red-500/30 text-red-800 dark:text-red-300",
                revealed && !isSelected && !isCorrect &&
                  "opacity-55 ring-1 ring-foreground/[0.06]"
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "size-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0",
                    !revealed && "bg-foreground/[0.06] text-foreground",
                    revealed && isCorrect && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                    revealed && isSelected && !isCorrect && "bg-red-500/15 text-red-700 dark:text-red-400"
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{option}</span>
                {revealed && isCorrect && (
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
                {revealed && isSelected && !isCorrect && (
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {showExplanation && (
        <div className="rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm">
          <p className="font-semibold text-foreground mb-1">{t("quiz.explanation")}</p>
          <p className="text-muted-foreground leading-relaxed">{question.explanation}</p>
        </div>
      )}

      {selected !== null && (
        <Button className="w-full" size="lg" onClick={handleNext}>
          {currentQ < quiz.questions.length - 1
            ? t("quiz.next")
            : t("quiz.seeResults")}
        </Button>
      )}
    </div>
  );
}
