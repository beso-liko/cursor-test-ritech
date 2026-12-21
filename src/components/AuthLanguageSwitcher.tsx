"use client";

import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";

export default function AuthLanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div className="absolute top-4 right-4">
      <div
        className="flex items-center gap-1 rounded-full bg-muted/50 p-1"
        role="group"
        aria-label={t("sidebar.language.label")}
      >
        <button
          type="button"
          onClick={() => setLocale("en")}
          className={cn(
            "px-3 text-xs font-semibold py-1.5 rounded-full transition-all",
            locale === "en"
              ? "bg-primary text-primary-foreground shadow-raise"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLocale("sq")}
          className={cn(
            "px-3 text-xs font-semibold py-1.5 rounded-full transition-all",
            locale === "sq"
              ? "bg-primary text-primary-foreground shadow-raise"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          SQ
        </button>
      </div>
    </div>
  );
}
