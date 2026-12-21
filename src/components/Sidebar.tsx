"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  LayoutDashboard,
  FileText,
  Upload,
  GraduationCap,
  Settings,
  Sun,
  Moon,
  X,
  Mail,
  Shield,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";
import AuthControls from "@/components/AuthControls";
import { marketingContactUrl } from "@/lib/site-links";
import { useIsSuperuser } from "@/lib/auth/use-is-superuser";

interface SidebarProps {
  onClose?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
  external?: boolean;
}

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <div
      className={cn(
        "shrink-0 bg-gradient-to-br from-primary via-primary to-orange-700 flex items-center justify-center shadow-sm shadow-primary/30",
        size === "md" ? "size-10 rounded-[0.9rem]" : "size-8 rounded-[0.7rem]"
      )}
    >
      <GraduationCap
        className={cn("text-white", size === "md" ? "size-5" : "size-4")}
        strokeWidth={2}
      />
    </div>
  );
}

export default function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname();
  const { t, locale, setLocale } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user } = useUser();
  const isSuperuser = useIsSuperuser();

  const displayName =
    user?.fullName ||
    user?.primaryEmailAddress?.emailAddress ||
    null;

  const studyItems: NavItem[] = [
    {
      href: "/",
      label: t("sidebar.nav.dashboard"),
      icon: LayoutDashboard,
      description: t("sidebar.nav.dashboard.desc"),
    },
    {
      href: "/documents",
      label: t("sidebar.nav.documents"),
      icon: FileText,
      description: t("sidebar.nav.documents.desc"),
    },
    {
      href: "/upload",
      label: t("sidebar.nav.upload"),
      icon: Upload,
      description: t("sidebar.nav.upload.desc"),
    },
  ];

  const accountItems: NavItem[] = [
    {
      href: "/account-settings",
      label: t("sidebar.nav.account"),
      icon: Settings,
      description: t("sidebar.nav.account.desc"),
    },
    ...(isSuperuser
      ? [
          {
            href: "/admin",
            label: t("sidebar.nav.admin"),
            icon: Shield,
            description: t("sidebar.nav.admin.desc"),
          },
        ]
      : []),
    {
      href: marketingContactUrl(),
      label: t("sidebar.nav.contact"),
      icon: Mail,
      description: t("sidebar.nav.contact.desc"),
      external: true,
    },
  ];

  const features = [
    t("sidebar.features.summaries"),
    t("sidebar.features.flashcards"),
    t("sidebar.features.quizzes"),
  ];

  const renderItem = ({ href, label, icon: Icon, description, external }: NavItem) => {
    const active =
      !external &&
      (href === "/" ? pathname === "/" : pathname.startsWith(href));
    const className = cn(
      "group/nav relative flex items-center gap-3 h-10 px-3 rounded-xl text-[0.875rem] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
      active
        ? "bg-card text-foreground font-semibold shadow-raise ring-1 ring-foreground/[0.06]"
        : "text-sidebar-foreground/75 font-medium hover:text-sidebar-foreground hover:bg-sidebar-accent/70"
    );

    const content = (
      <>
        {active && (
          <span
            aria-hidden
            className="absolute -left-3 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-primary"
          />
        )}
        <Icon
          className={cn(
            "size-[1.125rem] shrink-0 transition-colors",
            active ? "text-primary" : "text-muted-foreground group-hover/nav:text-foreground"
          )}
          strokeWidth={1.75}
        />
        <span className="truncate">{label}</span>
        {external && (
          <ArrowUpRight
            className="ml-auto size-3.5 text-muted-foreground/70"
            aria-hidden
          />
        )}
      </>
    );

    if (external) {
      return (
        <a key={href} href={href} onClick={onClose} className={className} title={description}>
          {content}
        </a>
      );
    }

    return (
      <Link
        key={href}
        href={href}
        onClick={onClose}
        className={className}
        title={description}
        aria-current={active ? "page" : undefined}
      >
        {content}
      </Link>
    );
  };

  const segment = (active: boolean) =>
    cn(
      "flex-1 inline-flex items-center justify-center gap-1.5 h-7 rounded-full text-[0.75rem] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
      active
        ? "bg-card text-foreground shadow-raise ring-1 ring-foreground/[0.06]"
        : "text-muted-foreground hover:text-foreground"
    );

  return (
    <aside className="w-64 shrink-0 flex flex-col h-dvh sticky top-0 bg-sidebar border-r border-sidebar-border">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 h-[4.5rem] shrink-0">
        <BrandMark />
        <div className="flex-1 min-w-0">
          <p className="font-heading font-bold text-[1.0625rem] leading-none tracking-[-0.03em] text-foreground">
            {t("sidebar.brand")}
          </p>
          <p className="text-[0.6875rem] text-muted-foreground leading-tight mt-1 font-medium">
            {t("sidebar.tagline")}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden shrink-0 size-8 -mr-1.5 inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-4">
        {/* Study navigation */}
        <nav aria-label={t("sidebar.nav.label")} className="pt-3">
          <p className="text-eyebrow text-muted-foreground/80 px-3 mb-2.5">
            {t("sidebar.nav.label")}
          </p>
          <div className="space-y-1">{studyItems.map(renderItem)}</div>

          <div className="h-px bg-sidebar-border mx-3 my-4" />

          <div className="space-y-1">{accountItems.map(renderItem)}</div>
        </nav>

        {/* Study loop */}
        <div className="mt-6 mx-3 pt-4 border-t border-dashed border-sidebar-border">
          <p className="text-eyebrow text-muted-foreground/80 mb-3">
            {t("sidebar.features.label")}
          </p>
          <ol className="space-y-2">
            {features.map((text, i) => (
              <li key={text} className="flex items-baseline gap-2.5 text-[0.8125rem] text-muted-foreground">
                <span className="font-heading text-[0.6875rem] font-bold text-primary tabular-nums">
                  0{i + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Preferences */}
      <div className="px-4 pb-3 flex items-center gap-2">
        <div
          role="group"
          aria-label={t("sidebar.theme.label")}
          className="flex-1 flex items-center gap-0.5 rounded-full bg-sidebar-accent/70 p-0.5"
        >
          <button
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
            title={t("sidebar.theme.light")}
            className={segment(theme === "light")}
          >
            <Sun className="size-3.5" aria-hidden />
            <span className="sr-only">{t("sidebar.theme.light")}</span>
          </button>
          <button
            onClick={() => setTheme("dark")}
            aria-pressed={theme === "dark"}
            title={t("sidebar.theme.dark")}
            className={segment(theme === "dark")}
          >
            <Moon className="size-3.5" aria-hidden />
            <span className="sr-only">{t("sidebar.theme.dark")}</span>
          </button>
        </div>
        <div
          role="group"
          aria-label={t("sidebar.language.label")}
          className="flex-1 flex items-center gap-0.5 rounded-full bg-sidebar-accent/70 p-0.5"
        >
          <button
            onClick={() => setLocale("en")}
            aria-pressed={locale === "en"}
            className={segment(locale === "en")}
          >
            EN
          </button>
          <button
            onClick={() => setLocale("sq")}
            aria-pressed={locale === "sq"}
            className={segment(locale === "sq")}
          >
            SQ
          </button>
        </div>
      </div>

      {/* User */}
      <div className="px-4 py-3.5 border-t border-sidebar-border flex items-center gap-3 min-w-0">
        <AuthControls />
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-semibold text-foreground truncate">
            {displayName ?? t("sidebar.brand")}
          </p>
          <p className="text-[0.6875rem] text-muted-foreground truncate">
            {t("sidebar.footer")}
          </p>
        </div>
      </div>
    </aside>
  );
}
