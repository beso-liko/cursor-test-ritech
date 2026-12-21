"use client";

import { AlertCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function ClerkAuthLoadError() {
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-5 text-sm text-foreground">
      <div className="flex gap-3">
        <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
        <div className="space-y-2">
          <p className="font-semibold">{t("auth.clerk.error.title")}</p>
          <p className="text-muted-foreground">
            {t("auth.clerk.error.dns", { host: "clerk.app.studybuddy.al" })}
          </p>
          <p className="text-muted-foreground">{t("auth.clerk.error.domains")}</p>
        </div>
      </div>
    </div>
  );
}
