"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  X,
  CheckCircle,
  Loader2,
  AlertCircle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@clerk/nextjs";
import { useLanguage } from "@/components/LanguageProvider";
import { isAtUploadCap, isUploadLimitAtCapError } from "@/lib/upload/is-at-cap";
import { fileTypeMeta } from "@/lib/file-types";

const ACCEPTED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/heic": "heic",
  "image/heif": "heif",
};

const EXTENSION_MAP: Record<string, string> = {
  heic: "heic",
  heif: "heif",
};

const MAX_SIZE_MB = 20;

type FileStatus = "idle" | "uploading" | "processing" | "done" | "error";

interface FileEntry {
  id: string;
  file: File;
  fileType: string;
  status: FileStatus;
  progress: number;
  error: string | null;
  documentId: string | null;
}

interface UploadUsage {
  used: number;
  limit: number | null;
  unlimited: boolean;
  remaining: number | null;
  resetsOn: string;
}

function resolveFileType(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ACCEPTED_TYPES[file.type] ?? EXTENSION_MAP[ext] ?? null;
}

function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

async function fetchUploadUsage(): Promise<UploadUsage | null> {
  const timezone = getBrowserTimezone();
  const res = await fetch(`/api/upload/usage?timezone=${encodeURIComponent(timezone)}`, {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!res.ok) return null;
  return res.json();
}

function LimitReachedNotice({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
      <p className="text-sm font-medium text-amber-800 dark:text-amber-300 flex items-start gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{message}</span>
      </p>
    </div>
  );
}

export default function FileUploader() {
  const router = useRouter();
  const { t } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [globalStatus, setGlobalStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [usage, setUsage] = useState<UploadUsage | null>(null);
  const [usageError, setUsageError] = useState(false);

  const refreshUsage = useCallback(async () => {
    const next = await fetchUploadUsage();
    if (next) {
      setUsage(next);
      setUsageError(false);
      return;
    }
    setUsageError(true);
  }, []);

  useEffect(() => {
    void refreshUsage();
  }, [refreshUsage]);

  useEffect(() => {
    if (!isAtUploadCap(usage)) return;
    setGlobalError(null);
    setGlobalStatus((status) => (status === "error" ? "idle" : status));
  }, [usage]);

  const updateEntry = useCallback(
    (id: string, patch: Partial<FileEntry>) =>
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
      ),
    []
  );

  const addFiles = useCallback(
    (files: File[]) => {
      const newEntries: FileEntry[] = [];
      let typeError = false;
      let sizeError = false;

      for (const file of files) {
        const fileType = resolveFileType(file);
        if (!fileType) { typeError = true; continue; }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) { sizeError = true; continue; }
        newEntries.push({
          id: `${Date.now()}_${Math.random()}`,
          file,
          fileType,
          status: "idle",
          progress: 0,
          error: null,
          documentId: null,
        });
      }

      setEntries((prev) => [...prev, ...newEntries]);

      if (typeError) {
        setGlobalError(t("uploader.error.type"));
      } else if (sizeError) {
        setGlobalError(t("uploader.error.size", { max: MAX_SIZE_MB }));
      } else {
        setGlobalError(null);
      }
    },
    [t]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      addFiles(Array.from(e.dataTransfer.files));
    },
    [addFiles]
  );

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(Array.from(e.target.files));
    e.target.value = "";
  };

  const removeEntry = (id: string) =>
    setEntries((prev) => prev.filter((e) => e.id !== id));

  const reset = () => {
    setEntries([]);
    setGlobalStatus("idle");
    setGlobalError(null);
    void refreshUsage();
  };

  const handleUpload = async () => {
    if (entries.length === 0) return;

    setGlobalStatus("running");
    setGlobalError(null);

    if (!isLoaded) {
      setGlobalStatus("idle");
      return;
    }

    if (!isSignedIn) {
      setGlobalError(t("uploader.error.signedIn"));
      setGlobalStatus("error");
      return;
    }

    const latestUsage = await fetchUploadUsage();
    if (latestUsage) setUsage(latestUsage);

    if (isAtUploadCap(latestUsage ?? usage)) {
      setGlobalStatus("idle");
      return;
    }

    const activeUsage = latestUsage ?? usage;
    if (
      activeUsage &&
      !activeUsage.unlimited &&
      activeUsage.remaining != null &&
      activeUsage.limit != null &&
      entries.length > activeUsage.remaining
    ) {
      setGlobalError(
        t("uploader.limit.batchExceeded", {
          remaining: activeUsage.remaining,
          used: activeUsage.used,
          limit: activeUsage.limit,
          selected: entries.length,
        })
      );
      setGlobalStatus("error");
      return;
    }

    const timezone = getBrowserTimezone();
    const reserveRes = await fetch("/api/upload/reserve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ count: entries.length, timezone }),
    });

    if (!reserveRes.ok) {
      const err = await reserveRes.json().catch(() => ({}));
      const nextUsage = err.usage
        ? { ...err.usage, resetsOn: usage?.resetsOn ?? "" }
        : null;

      if (nextUsage) setUsage(nextUsage);
      else void refreshUsage();

      if (isUploadLimitAtCapError(err, nextUsage ?? usage)) {
        setGlobalError(null);
        setGlobalStatus("idle");
        return;
      }

      const limitUsage = nextUsage ?? usage;
      if (
        limitUsage &&
        !limitUsage.unlimited &&
        limitUsage.remaining != null &&
        limitUsage.limit != null
      ) {
        setGlobalError(
          t("uploader.limit.batchExceeded", {
            remaining: limitUsage.remaining,
            used: limitUsage.used,
            limit: limitUsage.limit,
            selected: entries.length,
          })
        );
      } else {
        setGlobalError(err.error ?? t("uploader.error.limit"));
      }
      setGlobalStatus("error");
      return;
    }

    const { reservationId } = await reserveRes.json();
    void refreshUsage();

    let groupId: string | null = null;
    if (entries.length > 1) {
      const groupName = entries.map((e) => e.file.name).join(", ");
      const groupRes = await fetch("/api/document-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: groupName }),
      });

      if (!groupRes.ok) {
        setGlobalError(t("uploader.error.group"));
        setGlobalStatus("error");
        return;
      }
      const groupData = await groupRes.json();
      groupId = groupData.id;
    }

    const results = await Promise.allSettled(
      entries.map((entry) => uploadOne(entry, groupId, reservationId, updateEntry, t))
    );

    const allDocumentIds = results
      .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
      .map((r) => r.value);

    const anyError = results.some((r) => r.status === "rejected");

    if (anyError && allDocumentIds.length === 0) {
      setGlobalStatus("error");
      void refreshUsage();
      return;
    }

    setGlobalStatus("done");
    void refreshUsage();

    setTimeout(() => {
      if (groupId) {
        router.push(`/documents/group/${groupId}`);
      } else if (allDocumentIds.length === 1) {
        router.push(`/documents/${allDocumentIds[0]}`);
      }
    }, 1500);
  };

  const isRunning = globalStatus === "running";
  const isDone = globalStatus === "done";
  const allIdle = entries.length > 0 && entries.every((e) => e.status === "idle");
  const atLimit = isAtUploadCap(usage);
  const limitReachedMessage =
    usage && usage.limit != null
      ? t("uploader.limit.reached", {
          used: usage.used,
          limit: usage.limit,
        })
      : null;

  const step = isDone ? 3 : isRunning ? 2 : 1;
  const steps = [
    t("uploader.step.choose"),
    t("uploader.step.upload"),
    t("uploader.step.study"),
  ];

  const usageRatio =
    usage && !usage.unlimited && usage.limit
      ? Math.min(100, Math.round((usage.used / usage.limit) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-3 gap-2" aria-label={t("upload.title")}>
        {steps.map((label, i) => {
          const n = i + 1;
          const current = n === step;
          const complete = n < step;
          return (
            <li
              key={label}
              className={cn(
                "rounded-2xl px-3 py-3 ring-1",
                current
                  ? "bg-card ring-primary/35 shadow-raise"
                  : "bg-transparent ring-foreground/[0.07]"
              )}
            >
              <p
                className={cn(
                  "text-numeral text-xs",
                  current || complete ? "text-primary" : "text-muted-foreground"
                )}
              >
                {String(n).padStart(2, "0")}
              </p>
              <p
                className={cn(
                  "mt-1.5 text-xs sm:text-sm font-semibold leading-snug",
                  current ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {label}
              </p>
            </li>
          );
        })}
      </ol>

      {usageError && !usage && (
        <p className="text-sm text-muted-foreground">{t("uploader.usage.error")}</p>
      )}

      {usage && (
        <div className="surface px-4 py-4 sm:px-5 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-eyebrow text-muted-foreground">
              {t("uploader.usage.label")}
            </p>
            {!usage.unlimited && usage.limit != null && (
              <p className="text-numeral text-lg text-foreground">
                {usage.used}
                <span className="text-muted-foreground text-sm font-semibold">
                  {" "}
                  / {usage.limit}
                </span>
              </p>
            )}
          </div>
          <p className="text-sm font-medium text-foreground">
            {usage.unlimited
              ? t("uploader.usage.unlimited", { used: usage.used })
              : t("uploader.usage.limited", {
                  used: usage.used,
                  limit: usage.limit ?? 0,
                })}
          </p>
          {!usage.unlimited && usage.limit != null && (
            <Progress value={usageRatio} />
          )}
          {!usage.unlimited && usage.resetsOn && (
            <p className="text-xs text-muted-foreground">
              {t("uploader.usage.resets", { date: usage.resetsOn })}
            </p>
          )}
        </div>
      )}

      {atLimit && limitReachedMessage && (
        <LimitReachedNotice message={limitReachedMessage} />
      )}

      {!isRunning && !isDone && (
        <label
          htmlFor="file-input"
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex flex-col items-center justify-center w-full border-2 border-dashed rounded-3xl cursor-pointer transition-colors",
            entries.length > 0 ? "h-24" : "min-h-52 py-10",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-foreground/15 hover:border-primary/50 hover:bg-primary/[0.04]"
          )}
        >
          {entries.length > 0 ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">{t("uploader.addMore")}</span>
            </div>
          ) : (
            <>
              <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Upload className="w-5 h-5" />
              </span>
              <p className="text-sm font-semibold text-foreground">
                {t("uploader.drop")}{" "}
                <span className="text-primary">{t("uploader.browse")}</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1.5 text-center px-6">
                {t("uploader.formats", { max: MAX_SIZE_MB })}
              </p>
            </>
          )}
          <input
            id="file-input"
            type="file"
            multiple
            accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.heic,.heif"
            className="hidden"
            onChange={onInputChange}
          />
        </label>
      )}

      {entries.length > 0 && (
        <div className="space-y-2">
          {entries.map((entry) => (
            <FileRow
              key={entry.id}
              entry={entry}
              onRemove={entry.status === "idle" ? () => removeEntry(entry.id) : undefined}
            />
          ))}
        </div>
      )}

      {globalError && !atLimit && (
        <p className="text-sm text-destructive flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {globalError}
        </p>
      )}

      {allIdle && (
        <Button
          className="w-full"
          size="lg"
          onClick={handleUpload}
          disabled={atLimit || !isLoaded || !isSignedIn}
        >
          <Upload className="w-4 h-4" />
          {entries.length === 1
            ? t("uploader.button.upload")
            : t("uploader.button.uploadAll", { n: entries.length })}
        </Button>
      )}

      {(globalStatus === "error" || (isDone && entries.some((e) => e.status === "error"))) && (
        <Button variant="outline" className="w-full" onClick={reset}>
          {t("uploader.button.retry")}
        </Button>
      )}
    </div>
  );
}

function FileRow({
  entry,
  onRemove,
}: {
  entry: FileEntry;
  onRemove?: () => void;
}) {
  const { t } = useLanguage();
  const meta = fileTypeMeta(entry.fileType);
  const Icon = meta.icon;

  return (
    <div className="rounded-2xl bg-card px-3.5 py-3 ring-1 ring-foreground/[0.07] space-y-2">
      <div className="flex items-center gap-3">
        <div className={cn("size-10 rounded-xl shrink-0 flex items-center justify-center", meta.tile)}>
          <Icon className="size-[1.125rem]" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">{entry.file.name}</p>
          <p className="text-xs text-muted-foreground">
            {(entry.file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>

        {entry.status === "idle" && onRemove && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0 text-muted-foreground"
            onClick={onRemove}
            aria-label={t("uploader.remove")}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
        {entry.status === "done" && (
          <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        )}
        {entry.status === "error" && (
          <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
        )}
      </div>

      {(entry.status === "uploading" || entry.status === "processing") && (
        <div className="space-y-1">
          <Progress value={entry.progress} />
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Loader2 className="w-3 h-3 animate-spin" />
            {entry.status === "uploading"
              ? t("uploader.status.uploading")
              : t("uploader.status.processing")}
          </p>
        </div>
      )}

      {entry.status === "done" && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{t("uploader.status.done")}</p>
      )}

      {entry.status === "error" && (
        <p className="text-xs text-destructive">{entry.error}</p>
      )}
    </div>
  );
}

async function uploadOne(
  entry: FileEntry,
  groupId: string | null,
  reservationId: string,
  update: (id: string, patch: Partial<FileEntry>) => void,
  t: ReturnType<typeof useLanguage>["t"]
): Promise<string> {
  update(entry.id, { status: "uploading", progress: 10, error: null });

  try {
    const createRes = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: entry.file.name,
        fileType: entry.fileType,
        groupId,
        reservationId,
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}));
      throw new Error(err.error ?? t("uploader.error.record"));
    }

    const { documentId, storagePath, signedUploadUrl, fileUrl } = await createRes.json();
    update(entry.id, { progress: 25, documentId });

    const uploadRes = await fetch(signedUploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": entry.file.type || "application/octet-stream",
      },
      body: entry.file,
    });

    if (!uploadRes.ok) throw new Error(t("uploader.error.upload"));

    update(entry.id, { progress: 50, status: "processing" });

    await fetch(`/api/documents/${documentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileUrl }),
    });

    update(entry.id, { progress: 60 });

    const res = await fetch("/api/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filePath: storagePath,
        fileName: entry.file.name,
        fileType: entry.fileType,
        documentId,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? t("uploader.error.process"));
    }

    update(entry.id, { progress: 100, status: "done" });
    return documentId;
  } catch (err) {
    const message = err instanceof Error ? err.message : t("uploader.error.upload");
    update(entry.id, { status: "error", error: message, progress: 0 });
    throw err;
  }
}
