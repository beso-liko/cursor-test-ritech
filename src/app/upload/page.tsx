"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import AppShell from "@/components/AppShell";
import FileUploader from "@/components/FileUploader";
import PageHeader from "@/components/PageHeader";
import { useLanguage } from "@/components/LanguageProvider";

export default function UploadPage() {
  const { t } = useLanguage();

  const features = [
    {
      title: t("upload.feature.instant.title"),
      desc: t("upload.feature.instant.desc"),
    },
    {
      title: t("upload.feature.ai.title"),
      desc: t("upload.feature.ai.desc"),
    },
    {
      title: t("upload.feature.secure.title"),
      desc: t("upload.feature.secure.desc"),
    },
  ];

  return (
    <AppShell>
      <div className="px-4 py-6 md:px-8 md:py-8 max-w-5xl">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/" />}
            className="-ml-2 text-muted-foreground"
            aria-label={t("common.back")}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t("common.back")}</span>
          </Button>
        </div>

        <PageHeader
          title={t("upload.title")}
          description={t("upload.subtitle")}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-7 min-w-0">
            <FileUploader />
          </div>

          <section className="lg:col-span-5" aria-labelledby="upload-what-next">
            <h2 id="upload-what-next" className="text-eyebrow text-muted-foreground mb-5">
              {t("upload.whatNext")}
            </h2>
            <ol className="space-y-5">
              {features.map((feature, i) => (
                <li key={feature.title} className="flex gap-4">
                  <span className="text-numeral text-sm text-primary w-6 shrink-0 pt-0.5">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{feature.title}</p>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
