"use client";

import { ArrowRight, Upload, BookOpen } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import StatsCard from "@/components/StatsCard";
import DocumentCard from "@/components/DocumentCard";
import EmptyState from "@/components/EmptyState";
import type { Document } from "@/lib/supabase/types";
import { useLanguage } from "@/components/LanguageProvider";

interface DashboardContentProps {
  stats: {
    totalDocuments: number;
    totalFlashcards: number;
    totalQuizzes: number;
    quizzesTaken: number;
  };
  recentDocs: Document[];
  firstName?: string | null;
}

export default function DashboardContent({
  stats,
  recentDocs,
  firstName,
}: DashboardContentProps) {
  const { t } = useLanguage();

  const steps = [
    t("sidebar.features.summaries"),
    t("sidebar.features.flashcards"),
    t("sidebar.features.quizzes"),
  ];

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 max-w-5xl">
      <header className="mb-8 md:mb-10">
        {firstName && (
          <p className="text-[0.9375rem] font-semibold text-primary mb-2">
            {t("dashboard.welcome", { name: firstName })}
          </p>
        )}
        <h1 className="text-display text-foreground">
          <span className="marker">{t("dashboard.title")}</span>
        </h1>
        <p className="text-[0.9375rem] text-muted-foreground mt-3">
          {t("dashboard.subtitle")}
        </p>
      </header>

      <section
        aria-label={t("dashboard.stats.label")}
        className="mb-10 md:mb-12 rounded-2xl overflow-hidden ring-1 ring-foreground/[0.08] shadow-raise"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-foreground/[0.07] [&>*]:bg-card">
          <StatsCard
            title={t("dashboard.stats.documents")}
            value={stats.totalDocuments}
            description={t("dashboard.stats.documents.desc")}
          />
          <StatsCard
            title={t("dashboard.stats.flashcards")}
            value={stats.totalFlashcards}
            description={t("dashboard.stats.flashcards.desc")}
          />
          <StatsCard
            title={t("dashboard.stats.quizzes")}
            value={stats.totalQuizzes}
            description={t("dashboard.stats.quizzes.desc")}
          />
          <StatsCard
            title={t("dashboard.stats.attempts")}
            value={stats.quizzesTaken}
            description={t("dashboard.stats.attempts.desc")}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <section className="lg:col-span-8 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading text-foreground">{t("dashboard.recent")}</h2>
            {recentDocs.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/documents" />}
                className="text-muted-foreground hover:text-foreground -mr-2"
              >
                {t("dashboard.viewAll")}
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>

          {recentDocs.length === 0 ? (
            <div className="surface">
              <EmptyState
                icon={BookOpen}
                title={t("dashboard.empty.title")}
                description={t("dashboard.empty.desc")}
                actions={
                  <Link href="/upload" className={buttonVariants()}>
                    <Upload className="w-4 h-4" />
                    {t("dashboard.empty.cta")}
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="space-y-2">
              {recentDocs.map((doc) => (
                <DocumentCard key={doc.id} document={doc} />
              ))}
            </div>
          )}
        </section>

        <section
          aria-labelledby="start-session-title"
          className="lg:col-span-4 self-start rounded-3xl bg-foreground text-background dark:bg-card dark:text-foreground dark:ring-1 dark:ring-foreground/10 p-6"
        >
          <h2 id="start-session-title" className="font-heading text-xl font-bold tracking-[-0.03em] leading-tight">
            {t("dashboard.start.title")}
          </h2>
          <p className="text-sm mt-2 opacity-70 leading-relaxed">{t("dashboard.start.desc")}</p>
          <ol className="mt-5 space-y-2.5">
            {steps.map((label, i) => (
              <li key={label} className="flex items-baseline gap-3 text-sm font-medium">
                <span className="text-numeral text-xs text-primary w-5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {label}
              </li>
            ))}
          </ol>
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="/upload" />}
            className="w-full mt-6"
          >
            <Upload className="w-4 h-4" />
            {t("dashboard.upload")}
          </Button>
        </section>
      </div>
    </div>
  );
}
