"use client";

import { GraduationCap } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function AuthPageHeader() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col items-center text-center mb-8">
      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary via-primary to-orange-700 shadow-raise flex items-center justify-center mb-3">
        <GraduationCap className="w-6 h-6 text-white" />
      </div>
      <p className="font-heading font-semibold text-lg text-foreground tracking-[-0.03em]">
        StudyBuddy
      </p>
      <p className="text-xs text-muted-foreground font-medium mt-1">
        {t("auth.header.tagline")}
      </p>
    </div>
  );
}
