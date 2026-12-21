"use client";

import { useState } from "react";
import Link from "next/link";
import { Folder, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { Button } from "@/components/ui/button";
import CreateFolderDialog from "@/components/CreateFolderDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  menuItemClass,
  menuItemDestructiveClass,
  menuPopupClass,
} from "@/components/ui/menu-styles";
import type { DocumentGroup } from "@/lib/supabase/types";
import { useLanguage } from "@/components/LanguageProvider";

interface FolderCardProps {
  folder: DocumentGroup;
  docCount: number;
  onRename: (id: string, newName: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function FolderCard({
  folder,
  docCount,
  onRename,
  onDelete,
}: FolderCardProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const { t, locale } = useLanguage();

  const dateLocale = locale === "sq" ? "sq-AL" : "en-US";
  const formattedDate = new Date(folder.created_at).toLocaleDateString(dateLocale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const docLabel =
    docCount === 1 ? t("folder.docs.one") : t("folder.docs.other", { n: docCount });

  return (
    <>
      <div className="group relative pt-2.5">
        <span
          aria-hidden
          className="absolute left-0 top-0 h-4 w-16 rounded-t-xl bg-amber-500/20 transition-colors group-hover:bg-amber-500/35 dark:bg-amber-400/20"
        />
        <div className="relative flex flex-col justify-between gap-6 min-h-[8.25rem] rounded-2xl rounded-tl-none bg-card p-4 ring-1 ring-foreground/[0.07] transition-[box-shadow] duration-150 group-hover:shadow-raise group-hover:ring-amber-500/35 focus-within:ring-primary/40">
          <div className="flex items-start justify-between">
            <Folder
              className="size-6 text-amber-600 dark:text-amber-400"
              strokeWidth={1.75}
              fill="currentColor"
              fillOpacity={0.15}
            />
            <div className="relative z-10 -mr-1.5 -mt-1.5">
              <Menu.Root>
                <Menu.Trigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground"
                      aria-label={t("folder.menu.label")}
                    />
                  }
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner sideOffset={6} align="end">
                    <Menu.Popup className={menuPopupClass}>
                      <Menu.Item
                        className={menuItemClass}
                        onClick={() => setRenameOpen(true)}
                      >
                        <Pencil />
                        {t("folder.rename")}
                      </Menu.Item>
                      <Menu.Item
                        className={menuItemDestructiveClass}
                        onClick={() => setDeleteConfirmOpen(true)}
                      >
                        <Trash2 />
                        {t("folder.delete.action")}
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            </div>
          </div>

          <div className="min-w-0">
            <Link
              href={`/documents/group/${folder.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
            >
              <h3 className="font-heading font-semibold text-[1.0625rem] tracking-[-0.02em] text-foreground truncate">
                {folder.name}
              </h3>
            </Link>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
              <span className="font-semibold text-foreground/80">{docLabel}</span>
              <span aria-hidden>·</span>
              <span>{formattedDate}</span>
            </p>
          </div>
        </div>
      </div>

      <CreateFolderDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        initialName={folder.name}
        title={t("folder.dialog.rename.title")}
        submitLabel={t("folder.dialog.rename.submit")}
        onSubmit={(newName) => onRename(folder.id, newName)}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t("folder.delete.title", { name: folder.name })}
        description={t("folder.delete.desc")}
        cancelLabel={t("folder.delete.cancel")}
        confirmLabel={t("folder.delete.confirm")}
        pendingLabel={t("folder.deleting")}
        onConfirm={() => onDelete(folder.id)}
      />
    </>
  );
}
