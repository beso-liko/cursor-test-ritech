import { cn } from "@/lib/utils";

export type StatusTone = "ready" | "processing" | "error" | "neutral";

const toneClass: Record<StatusTone, { pill: string; dot: string }> = {
  ready: {
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  processing: {
    pill: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
    dot: "bg-amber-500 animate-pulse",
  },
  error: {
    pill: "bg-red-500/10 text-red-700 dark:text-red-400",
    dot: "bg-red-500",
  },
  neutral: {
    pill: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
};

export function toStatusTone(status: string | null | undefined): StatusTone {
  if (status === "ready" || status === "processing" || status === "error") {
    return status;
  }
  return "error";
}

interface StatusPillProps {
  tone: StatusTone;
  label: string;
  className?: string;
}

export default function StatusPill({ tone, label, className }: StatusPillProps) {
  const cls = toneClass[tone];
  return (
    <span
      className={cn(
        "inline-flex h-5.5 items-center gap-1.5 rounded-full px-2.5 text-[0.6875rem] font-semibold whitespace-nowrap",
        cls.pill,
        className
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", cls.dot)} />
      <span>{label}</span>
    </span>
  );
}
