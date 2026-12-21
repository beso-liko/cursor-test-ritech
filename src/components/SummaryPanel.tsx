"use client";

import { Loader2, BookOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/components/LanguageProvider";
import type { Summary } from "@/lib/supabase/types";
import SelectableContent from "@/components/notes/SelectableContent";
import EmptyState from "@/components/EmptyState";

interface ParsedSummary {
  summary: string;
  keyPoints: string[];
  topics: string[];
}

function parseSummaryContent(content: string): ParsedSummary {
  try {
    return JSON.parse(content);
  } catch {
    return { summary: content, keyPoints: [], topics: [] };
  }
}

interface SummaryPanelProps {
  summary: Summary | null;
  isLoading: boolean;
  timedOut: boolean;
  onRegenerate: () => void;
}

export default function SummaryPanel({
  summary,
  isLoading,
  timedOut,
  onRegenerate,
}: SummaryPanelProps) {
  const { t } = useLanguage();

  if (isLoading && !summary) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">{t("summary.generating")}</span>
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <Skeleton className="h-24 w-full mt-4" />
      </div>
    );
  }

  if (!summary) {
    return (
      <EmptyState
        icon={BookOpen}
        title={t("summary.empty.title")}
        description={t("summary.empty.desc")}
        actions={
          timedOut ? (
            <Button onClick={onRegenerate} variant="outline">
              <RefreshCw className="w-4 h-4" />
              {t("summary.generate")}
            </Button>
          ) : undefined
        }
      />
    );
  }

  const parsed = parseSummaryContent(summary.content);
  const hasRail = parsed.keyPoints.length > 0 || parsed.topics.length > 0;

  return (
    <SelectableContent>
      <div className={hasRail ? "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10" : undefined}>
        <div className={hasRail ? "lg:col-span-8 min-w-0" : "max-w-2xl"}>
          <h3 className="text-heading text-foreground mb-4">{t("summary.title")}</h3>
          <p className="text-[1.0625rem] text-foreground leading-[1.75] whitespace-pre-wrap">
            {parsed.summary}
          </p>
          <div className="mt-8 pt-4 border-t border-foreground/[0.08]">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground -ml-2"
              onClick={onRegenerate}
              disabled={isLoading}
              loading={isLoading}
            >
              {t("summary.generate")}
            </Button>
          </div>
        </div>

        {hasRail && (
          <div className="lg:col-span-4 space-y-8">
            {parsed.keyPoints.length > 0 && (
              <section>
                <h3 className="text-eyebrow text-muted-foreground mb-4">
                  {t("summary.keyPoints")}
                </h3>
                <ol className="space-y-3">
                  {parsed.keyPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm leading-relaxed">
                      <span className="text-numeral text-xs text-primary w-5 shrink-0 pt-0.5">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-foreground">{point}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {parsed.topics.length > 0 && (
              <section>
                <h3 className="text-eyebrow text-muted-foreground mb-3">
                  {t("summary.topics")}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {parsed.topics.map((topic) => (
                    <li
                      key={topic}
                      className="rounded-full bg-foreground/[0.05] px-3 py-1 text-xs font-semibold text-foreground"
                    >
                      {topic}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </SelectableContent>
  );
}
