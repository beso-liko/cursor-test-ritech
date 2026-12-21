"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  Clock,
  AlertCircle,
  Files,
  MoreHorizontal,
  Trash2,
  FolderMinus,
  Loader2,
} from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SummaryPanel from "@/components/SummaryPanel";
import FlashcardViewer from "@/components/FlashcardViewer";
import QuizInterface from "@/components/QuizInterface";
import ChatInterface from "@/components/ChatInterface";
import GenerationFocusControls from "@/components/GenerationFocusControls";
import ConfirmDialog from "@/components/ConfirmDialog";
import StatusPill, { toStatusTone } from "@/components/StatusPill";
import {
  menuItemClass,
  menuItemDestructiveClass,
  menuPopupClass,
  menuSeparatorClass,
} from "@/components/ui/menu-styles";
import type {
  Document,
  DocumentGroup,
  Summary,
  Flashcard,
  Quiz,
} from "@/lib/supabase/types";
import type { Message } from "ai";
import { cn } from "@/lib/utils";
import { fileTypeMeta } from "@/lib/file-types";
import { useLanguage } from "@/components/LanguageProvider";
import { useParallelGenerate } from "@/hooks/useParallelGenerate";
import { useGenerationFocus } from "@/hooks/useGenerationFocus";
import { parseStoredGenerationFocus } from "@/lib/generation/focus";

interface GroupDetailContentProps {
  group: DocumentGroup;
  documents: Document[];
  summary: Summary | null;
  flashcards: Flashcard[];
  quiz: Quiz | null;
  initialMessages?: Message[];
}

type PendingAction = { type: "remove" | "delete"; docId: string };

export default function GroupDetailContent({
  group,
  documents: initialDocuments,
  summary,
  flashcards,
  quiz,
  initialMessages,
}: GroupDetailContentProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const [documents, setDocuments] = useState(initialDocuments);
  const [actionDocId, setActionDocId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [contentVersion, setContentVersion] = useState(0);

  const storedFocus = parseStoredGenerationFocus(summary);
  const offTopicHandlerRef = useRef<() => void>(() => {});

  const generate = useParallelGenerate({
    groupId: group.id,
    locale,
    initialSummary: summary,
    initialFlashcards: flashcards,
    initialQuiz: quiz,
    autoStart: false,
    initialFocus: storedFocus,
    onOffTopic: () => offTopicHandlerRef.current(),
  });

  const focusControls = useGenerationFocus({
    isReady: documents.some((doc) => doc.status === "ready"),
    isGroup: true,
    initialSummary: summary,
    initialFlashcards: flashcards,
    initialQuiz: quiz,
    generate,
    onFocusApplied: () => setContentVersion((version) => version + 1),
    registerOffTopicHandler: (handler) => {
      offTopicHandlerRef.current = handler;
    },
  });

  const maybeRegenerateMaterials = (nextDocuments: Document[]) => {
    const hasReady = nextDocuments.some((doc) => doc.status === "ready");
    generate.clearGeneratedContent();
    setContentVersion((version) => version + 1);
    if (hasReady) {
      generate.regenerateAll({
        focus: generate.focus,
        regenerate: true,
      });
    }
  };

  const handleRemoveFromFolder = async (docId: string) => {
    setActionDocId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: null }),
      });

      if (!res.ok) return;

      const data = await res.json();

      const nextDocuments = documents.filter((doc) => doc.id !== docId);
      setDocuments(nextDocuments);
      if (data.invalidatedGroupId) {
        maybeRegenerateMaterials(nextDocuments);
      }
    } finally {
      setActionDocId(null);
    }
  };

  const handleDeleteFile = async (docId: string) => {
    setActionDocId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      if (!res.ok) return;

      const data = await res.json();

      const nextDocuments = documents.filter((doc) => doc.id !== docId);
      setDocuments(nextDocuments);
      if (data.invalidatedGroupId) {
        maybeRegenerateMaterials(nextDocuments);
      }
    } finally {
      setActionDocId(null);
    }
  };

  const statusLabel = {
    ready: t("document.status.ready"),
    processing: t("document.status.processing"),
    error: t("document.status.error"),
  };

  const readyCount = documents.filter((d) => d.status === "ready").length;
  const totalCount = documents.length;
  const allReady = readyCount === totalCount && totalCount > 0;
  const anyProcessing = documents.some((d) => d.status === "processing");
  const groupTone = totalCount === 0 ? "neutral" : allReady ? "ready" : anyProcessing ? "processing" : "error";
  const groupStatusLabel =
    totalCount === 0
      ? t("folder.docs.other", { n: 0 })
      : allReady
        ? t("document.status.ready")
        : anyProcessing
          ? t("document.status.processing")
          : t("document.status.error");

  const dateLocale = locale === "sq" ? "sq-AL" : "en-US";
  const formattedDate = new Date(group.created_at).toLocaleDateString(dateLocale, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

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
        <div className="size-12 rounded-2xl shrink-0 flex items-center justify-center bg-amber-500/15 text-amber-700 dark:text-amber-400">
          <Files className="size-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-title text-foreground">{t("group.title", { n: totalCount })}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            <StatusPill tone={groupTone} label={groupStatusLabel} />
            <span>{t("document.added", { date: formattedDate })}</span>
          </div>
        </div>
      </header>

      <section className="mb-8">
        <h2 className="text-eyebrow text-muted-foreground mb-3">{t("group.files")}</h2>
        {documents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-foreground/15 px-4 py-8 text-center text-sm text-muted-foreground">
            {t("group.empty")}
          </p>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => {
              const fileMeta = fileTypeMeta(doc.file_type);
              const FileIcon = fileMeta.icon;
              const tone = toStatusTone(doc.status);
              const isActionPending = actionDocId === doc.id;

              return (
                <div
                  key={doc.id}
                  className="group flex items-center gap-3 rounded-2xl bg-card px-3.5 py-3 ring-1 ring-foreground/[0.07]"
                >
                  <div className={cn("size-10 rounded-xl shrink-0 flex items-center justify-center", fileMeta.tile)}>
                    <FileIcon className="size-[1.125rem]" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{doc.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusPill
                        tone={tone}
                        label={statusLabel[tone as keyof typeof statusLabel] ?? statusLabel.error}
                      />
                      {doc.chunk_count > 0 && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {doc.chunk_count}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={`/documents/${doc.id}`} />}
                      className="text-muted-foreground hidden sm:inline-flex"
                    >
                      {t("group.viewDoc")}
                    </Button>

                    <Menu.Root>
                      <Menu.Trigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground"
                            disabled={isActionPending}
                            aria-label={t("group.fileActions")}
                          />
                        }
                      >
                        {isActionPending ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        )}
                      </Menu.Trigger>
                      <Menu.Portal>
                        <Menu.Positioner sideOffset={6} align="end">
                          <Menu.Popup className={menuPopupClass}>
                            <Menu.Item
                              className={cn(menuItemClass, "sm:hidden")}
                              onClick={() => router.push(`/documents/${doc.id}`)}
                            >
                              {t("group.viewDoc")}
                            </Menu.Item>
                            <Menu.Item
                              className={menuItemClass}
                              onClick={() => setPendingAction({ type: "remove", docId: doc.id })}
                            >
                              <FolderMinus />
                              {t("group.removeFromFolder")}
                            </Menu.Item>
                            <div className={menuSeparatorClass} />
                            <Menu.Item
                              className={menuItemDestructiveClass}
                              onClick={() => setPendingAction({ type: "delete", docId: doc.id })}
                            >
                              <Trash2 />
                              {t("group.deleteFile")}
                            </Menu.Item>
                          </Menu.Popup>
                        </Menu.Positioner>
                      </Menu.Portal>
                    </Menu.Root>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {anyProcessing && (
        <div className="rounded-2xl bg-amber-500/10 px-4 py-3 mb-6 flex items-center gap-3">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-300">{t("document.processing.message")}</p>
        </div>
      )}

      {readyCount > 0 && (
        <>
          <GenerationFocusControls groupId={group.id} controls={focusControls} />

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
                  groupId={group.id}
                  generationFocus={focusControls.activeFocus}
                  initialMessages={contentVersion === 0 ? initialMessages : undefined}
                />
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      <ConfirmDialog
        open={pendingAction?.type === "remove"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={t("group.removeFromFolder.title")}
        description={t("group.removeFromFolder.confirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("group.removeFromFolder")}
        destructive={false}
        onConfirm={async () => {
          if (pendingAction) await handleRemoveFromFolder(pendingAction.docId);
        }}
      />

      <ConfirmDialog
        open={pendingAction?.type === "delete"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={t("group.deleteFile.title")}
        description={t("group.deleteFile.confirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("group.deleteFile")}
        pendingLabel={t("common.deleting")}
        onConfirm={async () => {
          if (pendingAction) await handleDeleteFile(pendingAction.docId);
        }}
      />
    </div>
  );
}
