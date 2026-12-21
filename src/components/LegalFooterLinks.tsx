"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { marketingPrivacyUrl, marketingTermsUrl } from "@/lib/site-links";

export default function LegalFooterLinks() {
  const { t } = useLanguage();

  const linkClass =
    "rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline";

  return (
    <footer
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-5 md:px-8 text-xs text-muted-foreground/80"
      aria-label={t("footer.legal.label")}
    >
      <span>© {new Date().getFullYear()} {t("sidebar.brand")}</span>
      <nav className="flex items-center gap-4">
        <a href={marketingPrivacyUrl()} className={linkClass}>
          {t("footer.legal.privacy")}
        </a>
        <a href={marketingTermsUrl()} className={linkClass}>
          {t("footer.legal.terms")}
        </a>
      </nav>
    </footer>
  );
}
