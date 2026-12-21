"use client";

import Link from "next/link";
import { Trash2, MoreHorizontal, FolderInput, FolderMinus } from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { Button } from "@/components/ui/button";
import StatusPill, { toStatusTone } from "@/components/StatusPill";
import {
  menuItemClass,
  menuItemDestructiveClass,
  menuLabelClass,
  menuPopupClass,
  menuSeparatorClass,
} from "@/components/ui/menu-styles";
import type { Document, DocumentGroup } from "@/lib/supabase/types";
import { fileTypeMeta } from "@/lib/file-types";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";

interface DocumentCardProps {
  document: Document;
  onDelete?: (id: string) => void;
  /** Available folders for the "Move to folder" action */
  folders?: DocumentGroup[];
  /** Called after a successful move or unfile */
  onMove?: (docId: string, groupId: string | null) => void;
}

export default function DocumentCard({
  document: doc,
  onDelete,
  folders,
  onMove,
}: DocumentCardProps) {
  const { t, locale } = useLanguage();

  const statusLabel = {
    ready: t("card.status.ready"),
    processing: t("card.status.processing"),
    error: t("card.status.error"),
  };
  const tone = toStatusTone(doc.status);
  const fileMeta = fileTypeMeta(doc.file_type);
  const Icon = fileMeta.icon;

  const dateLocale = locale === "sq" ? "sq-AL" : "en-US";
  const formattedDate = new Date(doc.created_at).toLocaleDateString(dateLocale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const hasFolderActions = (folders && folders.length > 0) || doc.group_id;
  const showMenu = !!hasFolderActions;

  const handleMove = async (groupId: string | null) => {
    if (!onMove) return;
    await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId }),
    });
    onMove(doc.id, groupId);
  };

  return (
    <div className="group relative flex items-center gap-3.5 rounded-2xl bg-card px-3.5 py-3 sm:px-4 ring-1 ring-foreground/[0.07] transition-[box-shadow,background-color] duration-150 hover:shadow-raise hover:ring-primary/30 focus-within:ring-primary/40">
      <div className={cn("size-10 rounded-xl shrink-0 flex items-center justify-center", fileMeta.tile)}>
        <Icon className="size-[1.125rem]" strokeWidth={1.75} />
      </div>

      <div className="flex-1 min-w-0">
        <Link
          href={`/documents/${doc.id}`}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
        >
          <h3 className="font-semibold text-[0.9375rem] tracking-[-0.01em] text-foreground truncate group-hover:text-primary transition-colors">
            {doc.name}
          </h3>
        </Link>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground truncate">
          <span className="font-semibold tracking-wide">{doc.file_type.toUpperCase()}</span>
          <span aria-hidden>·</span>
          <span>{formattedDate}</span>
          {doc.chunk_count > 0 && (
            <>
              <span aria-hidden className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                {t("card.chunks", { n: doc.chunk_count })}
              </span>
            </>
          )}
        </p>
      </div>

      <StatusPill tone={tone} label={statusLabel[tone as keyof typeof statusLabel] ?? statusLabel.error} className="shrink-0" />

      <div className="relative z-10 shrink-0 flex items-center">
        {showMenu && (
          <Menu.Root>
            <Menu.Trigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground"
                  aria-label={t("card.menu.label")}
                />
              }
            >
              <MoreHorizontal className="w-4 h-4" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner sideOffset={6} align="end">
                <Menu.Popup className={menuPopupClass}>
                  {folders && folders.length > 0 && (
                    <>
                      <div className={menuLabelClass}>{t("card.menu.moveTo")}</div>
                      {folders.map((folder) => (
                        <Menu.Item
                          key={folder.id}
                          disabled={doc.group_id === folder.id}
                          className={menuItemClass}
                          onClick={() => handleMove(folder.id)}
                        >
                          <FolderInput className="text-amber-600! dark:text-amber-400!" />
                          <span className="truncate">{folder.name}</span>
                        </Menu.Item>
                      ))}
                    </>
                  )}

                  {doc.group_id && (
                    <Menu.Item className={menuItemClass} onClick={() => handleMove(null)}>
                      <FolderMinus />
                      {t("card.menu.removeFromFolder")}
                    </Menu.Item>
                  )}

                  {onDelete && (
                    <>
                      <div className={menuSeparatorClass} />
                      <Menu.Item
                        className={menuItemDestructiveClass}
                        onClick={() => onDelete(doc.id)}
                      >
                        <Trash2 />
                        {t("card.menu.delete")}
                      </Menu.Item>
                    </>
                  )}
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        )}

        {!showMenu && onDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(doc.id)}
            aria-label={t("card.menu.delete")}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
