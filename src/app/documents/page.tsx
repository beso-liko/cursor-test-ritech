"use client";

import { useEffect, useState } from "react";
import { Upload, FileText, Search, FolderPlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/AppShell";
import DocumentCard from "@/components/DocumentCard";
import FolderCard from "@/components/FolderCard";
import CreateFolderDialog from "@/components/CreateFolderDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import type { Document, DocumentGroup } from "@/lib/supabase/types";
import { useLanguage } from "@/components/LanguageProvider";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [folders, setFolders] = useState<DocumentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { t } = useLanguage();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [docsRes, foldersRes] = await Promise.all([
        fetch("/api/documents"),
        fetch("/api/document-groups"),
      ]);
      const [docs, fols] = await Promise.all([
        docsRes.ok ? docsRes.json() : [],
        foldersRes.ok ? foldersRes.json() : [],
      ]);
      setDocuments(docs as Document[]);
      setFolders(fols as DocumentGroup[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // --- Derived data ---
  const unfiledDocs = documents.filter((d) => !d.group_id);
  const docCountPerFolder = (folderId: string) =>
    documents.filter((d) => d.group_id === folderId).length;

  const searchLower = search.toLowerCase();
  const filteredFolders = folders.filter((f) =>
    f.name.toLowerCase().includes(searchLower)
  );
  const filteredUnfiled = unfiledDocs.filter((d) =>
    d.name.toLowerCase().includes(searchLower)
  );

  const totalCount = documents.length;
  const docCountLabel =
    totalCount === 1
      ? t("documents.count.one")
      : t("documents.count.other", { n: totalCount });

  const folderCountLabel =
    folders.length === 1
      ? t("folder.count.one")
      : t("folder.count.other", { n: folders.length });

  // --- Handlers ---
  const handleDelete = (id: string) => setPendingDeleteId(id);

  const confirmDelete = async () => {
    const id = pendingDeleteId;
    if (!id) return;
    setDocuments((docs) => docs.filter((d) => d.id !== id));
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
  };

  const handleMove = (docId: string, groupId: string | null) => {
    setDocuments((docs) =>
      docs.map((d) => (d.id === docId ? { ...d, group_id: groupId } : d))
    );
  };

  const handleCreateFolder = async (name: string) => {
    const res = await fetch("/api/document-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const newFolder: DocumentGroup = await res.json();
      setFolders((prev) => [newFolder, ...prev]);
    }
  };

  const handleRenameFolder = async (id: string, newName: string) => {
    const res = await fetch(`/api/document-groups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    if (res.ok) {
      const updated: DocumentGroup = await res.json();
      setFolders((prev) => prev.map((f) => (f.id === id ? updated : f)));
    }
  };

  const handleDeleteFolder = async (id: string) => {
    await fetch(`/api/document-groups/${id}`, { method: "DELETE" });
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setDocuments((prev) => prev.filter((d) => d.group_id !== id));
  };

  const isEmpty = documents.length === 0 && folders.length === 0;
  const hasResults = filteredFolders.length > 0 || filteredUnfiled.length > 0;

  return (
    <AppShell>
      <div className="px-4 py-6 md:px-8 md:py-8 max-w-5xl">
        <PageHeader
          title={t("documents.title")}
          description={
            loading
              ? "\u00a0"
              : folders.length > 0
                ? `${folderCountLabel} · ${docCountLabel}`
                : docCountLabel
          }
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => setCreateFolderOpen(true)}
                aria-label={t("folder.new")}
              >
                <FolderPlus className="w-4 h-4" />
                <span className="hidden sm:inline">{t("folder.new")}</span>
              </Button>
              <Button
                nativeButton={false}
                render={<Link href="/upload" />}
                aria-label={t("documents.upload")}
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">{t("documents.upload")}</span>
              </Button>
            </>
          }
        />

        {!isEmpty && !loading && (
          <div className="relative mb-8 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("folder.search")}
              aria-label={t("folder.search")}
              className="pl-10 rounded-full h-11"
            />
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[8.75rem] rounded-2xl" />
              ))}
            </div>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : isEmpty ? (
          <div className="surface">
            <EmptyState
              icon={FileText}
              title={t("documents.empty.title")}
              description={t("documents.empty.desc")}
              actions={
                <>
                  <Button variant="outline" onClick={() => setCreateFolderOpen(true)}>
                    <FolderPlus className="w-4 h-4" />
                    {t("folder.new")}
                  </Button>
                  <Button nativeButton={false} render={<Link href="/upload" />}>
                    <Upload className="w-4 h-4" />
                    {t("documents.empty.cta")}
                  </Button>
                </>
              }
            />
          </div>
        ) : !hasResults ? (
          <p className="text-center text-muted-foreground py-16 text-sm">
            {t("documents.noMatch", { search })}
          </p>
        ) : (
          <div className="space-y-10">
            {filteredFolders.length > 0 && (
              <section>
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-eyebrow text-muted-foreground">
                    {t("folder.section.folders")}
                  </h2>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {filteredFolders.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredFolders.map((folder) => (
                    <FolderCard
                      key={folder.id}
                      folder={folder}
                      docCount={docCountPerFolder(folder.id)}
                      onRename={handleRenameFolder}
                      onDelete={handleDeleteFolder}
                    />
                  ))}
                </div>
              </section>
            )}

            {filteredUnfiled.length > 0 && (
              <section>
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-eyebrow text-muted-foreground">
                    {folders.length > 0 ? t("folder.section.unfiled") : t("folder.section.all")}
                  </h2>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {filteredUnfiled.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {filteredUnfiled.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      document={doc}
                      folders={folders}
                      onDelete={handleDelete}
                      onMove={handleMove}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <CreateFolderDialog
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
        title={t("folder.dialog.new.title")}
        submitLabel={t("folder.dialog.new.submit")}
        onSubmit={handleCreateFolder}
      />

      <ConfirmDialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title={t("documents.delete.title")}
        description={t("documents.delete.confirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        pendingLabel={t("common.deleting")}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
}
