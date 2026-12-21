"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SummaryPanel from "@/components/SummaryPanel";
import FlashcardViewer from "@/components/FlashcardViewer";
import QuizInterface from "@/components/QuizInterface";
import ChatInterface from "@/components/ChatInterface";
import GenerationFocusControls from "@/components/GenerationFocusControls";
import StatusPill, { toStatusTone } from "@/components/StatusPill";
import type { Document, Summary, Flashcard, Quiz } from "@/lib/supabase/types";
import type { Message } from "ai";
import { cn } from "@/lib/utils";
import { fileTypeMeta } from "@/lib/file-types";
import { useLanguage } from "@/components/LanguageProvider";
import { useParallelGenerate } from "@/hooks/useParallelGenerate";
import { useGenerationFocus } from "@/hooks/useGenerationFocus";
import { parseStoredGenerationFocus } from "@/lib/generation/focus";

interface DocumentDetailContentProps {
  doc: Document;
  summary: Summary | null;
  flashcards: Flashcard[];
  quiz: Quiz | null;
  initialMessages?: Message[];
}

export default function DocumentDetailContent({
  doc,
  summary,
  flashcards,
  quiz,
  initialMessages,
}: DocumentDetailContentProps) {
  const { t, locale } = useLanguage();
  const [docStatus, setDocStatus] = useState(doc.status);
  const [contentVersion, setContentVersion] = useState(0);

  const storedFocus = parseStoredGenerationFocus(summary);
  const offTopicHandlerRef = useRef<() => void>(() => {});

  const generate = useParallelGenerate({
    documentId: doc.id,
    locale,
    initialSummary: summary,
    initialFlashcards: flashcards,
    initialQuiz: quiz,
    autoStart: false,
    initialFocus: storedFocus,
    onOffTopic: () => offTopicHandlerRef.current(),
  });

  const focusControls = useGenerationFocus({
    isReady: docStatus === "ready",
    initialSummary: summary,
    initialFlashcards: flashcards,
    initialQuiz: quiz,
    generate,
    onFocusApplied: () => setContentVersion((version) => version + 1),
    registerOffTopicHandler: (handler) => {
      offTopicHandlerRef.current = handler;
    },
  });

  useEffect(() => {
    if (docStatus !== "processing") return;

    const interval = setInterval(async () => {
      const res = await fetch(`/api/documents/${doc.id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.status && data.status !== docStatus) {
        setDocStatus(data.status);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [doc.id, docStatus]);

  const statusLabel = {
    ready: t("document.status.ready"),
    processing: t("document.status.processing"),
    error: t("document.status.error"),
  };
  const tone = toStatusTone(docStatus);
  const fileMeta = fileTypeMeta(doc.file_type);
  const FileIcon = fileMeta.icon;
  const isReady = docStatus === "ready";

  const dateLocale = locale === "sq" ? "sq-AL" : "en-US";
  const formattedDate = new Date(doc.created_at).toLocaleDateString(
    dateLocale,
    { month: "long", day: "numeric", year: "numeric" }
  );

  const regenerateOverride = generate.focus
    ? { focus: generate.focus, regenerate: true }
    : { regenerate: true };

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 max-w-5xl">
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href="/documents" />}
        className="mb-6 -ml-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        {t("document.back")}
      </Button>

      <header className="mb-8 flex items-start gap-4">
        <div className={cn("size-12 rounded-2xl shrink-0 flex items-center justify-center", fileMeta.tile)}>
          <FileIcon className="size-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-title text-foreground break-words">{doc.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            <StatusPill
              tone={tone}
              label={statusLabel[tone as keyof typeof statusLabel] ?? statusLabel.error}
            />
            <span className="font-semibold tracking-wide text-foreground/80">
              {doc.file_type.toUpperCase()}
            </span>
            {doc.chunk_count > 0 && (
              <span>{t("document.chunksIndexed", { n: doc.chunk_count })}</span>
            )}
            <span>{t("document.added", { date: formattedDate })}</span>
          </div>
        </div>
      </header>

      {docStatus === "processing" && (
        <div className="rounded-2xl bg-amber-500/10 px-4 py-3 mb-6 flex items-center gap-3">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-300">
            {t("document.processing.message")}
          </p>
        </div>
      )}

      {docStatus === "error" && (
        <div className="rounded-2xl bg-red-500/10 px-4 py-3 mb-6 flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          <p className="text-sm text-red-800 dark:text-red-300">
            {t("document.error.message")}
          </p>
        </div>
      )}

      {isReady && (
        <>
          <GenerationFocusControls
            documentId={doc.id}
            controls={focusControls}
          />

          <Tabs defaultValue="summary">
            <TabsList
              variant="line"
              className="mb-6 w-full max-w-full justify-start overflow-x-auto border-b border-foreground/[0.08]"
            >
              <TabsTrigger value="summary">{t("document.tab.summary")}</TabsTrigger>
              <TabsTrigger value="flashcards">
                {t("document.tab.flashcards")}
                {(generate.flashcards.data?.length ?? 0) > 0 && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {generate.flashcards.data!.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="quiz">{t("document.tab.quiz")}</TabsTrigger>
              <TabsTrigger value="chat">{t("document.tab.chat")}</TabsTrigger>
            </TabsList>

            <TabsContent value="summary">
              <SummaryPanel
                summary={generate.summary.data}
                isLoading={generate.summary.isLoading}
                timedOut={generate.summary.timedOut}
                onRegenerate={() => generate.summary.startGenerate(regenerateOverride)}
              />
            </TabsContent>

            <TabsContent value="flashcards">
              <FlashcardViewer
                cards={generate.flashcards.data ?? []}
                isLoading={generate.flashcards.isLoading}
                timedOut={generate.flashcards.timedOut}
                onRegenerate={() =>
                  generate.flashcards.startGenerate(regenerateOverride)
                }
              />
            </TabsContent>

            <TabsContent value="quiz">
              <QuizInterface
                quiz={generate.quiz.data}
                isLoading={generate.quiz.isLoading}
                timedOut={generate.quiz.timedOut}
                onRegenerate={() => generate.quiz.startGenerate(regenerateOverride)}
              />
            </TabsContent>

            <TabsContent value="chat" keepMounted>
              <div className="surface p-4 md:p-6">
                <ChatInterface
                  key={contentVersion}
                  documentId={doc.id}
                  generationFocus={focusControls.activeFocus}
                  initialMessages={
                    contentVersion === 0 ? initialMessages : undefined
                  }
                />
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
