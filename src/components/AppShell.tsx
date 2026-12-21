"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import Sidebar, { BrandMark } from "@/components/Sidebar";
import AuthControls from "@/components/AuthControls";
import LegalFooterLinks from "@/components/LegalFooterLinks";
import { useNotesOptional } from "@/components/notes/NotesProvider";
import NotesShell from "@/components/notes/NotesShell";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  const pathname = usePathname();
  const [drawerPath, setDrawerPath] = useState(pathname);
  const notes = useNotesOptional();
  const dockOpen = notes?.isDockOpen && (notes.openNoteIds.length ?? 0) > 0;
  const notesMinimized =
    (notes?.openNoteIds.length ?? 0) > 0 && !notes?.isDockOpen;

  if (pathname !== drawerPath) {
    setDrawerPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-background"
      >
        {t("shell.skip")}
      </a>

      {/* Mobile overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-[oklch(0.2_0.03_50/0.35)] backdrop-blur-[2px] transition-opacity duration-200 lg:hidden dark:bg-black/60",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setOpen(false)}
        aria-hidden
      />

      {/* Sidebar — fixed drawer on mobile/tablet, always-visible column on lg+ */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "lg:sticky lg:top-0 lg:h-dvh lg:z-auto lg:translate-x-0",
          open ? "translate-x-0 shadow-float" : "-translate-x-full"
        )}
      >
        <Sidebar onClose={() => setOpen(false)} />
      </div>

      {/* Main area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-[padding] duration-200",
          dockOpen && "lg:pr-80 xl:pr-96"
        )}
      >
        {/* Mobile/tablet top bar */}
        <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/70 bg-background/85 backdrop-blur-md px-3 sm:px-4 shrink-0">
          <button
            onClick={() => setOpen(true)}
            className="size-10 -ml-1 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted transition-colors"
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center gap-2 flex-1 min-w-0" aria-label={t("sidebar.brand")}>
            <BrandMark size="sm" />
            <span className="font-heading font-bold text-[0.9375rem] tracking-[-0.03em] text-foreground truncate">
              {t("sidebar.brand")}
            </span>
          </Link>
          <AuthControls />
        </header>

        <main
          id="main-content"
          className={cn(
            "flex-1 flex flex-col overflow-auto",
            notesMinimized && "pb-24 lg:pb-0"
          )}
        >
          <div className="flex-1">{children}</div>
          <LegalFooterLinks />
        </main>
        <NotesShell />
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return <AppShellInner>{children}</AppShellInner>;
}
