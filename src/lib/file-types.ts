import {
  File,
  FileImage,
  FileText,
  Image,
  Presentation,
  type LucideIcon,
} from "lucide-react";

export interface FileTypeMeta {
  icon: LucideIcon;
  /** Tinted tile classes (text + background) for the file-type glyph. */
  tile: string;
}

const FILE_TYPES: Record<string, FileTypeMeta> = {
  pdf: { icon: FileText, tile: "text-red-600 dark:text-red-400 bg-red-500/10" },
  docx: { icon: File, tile: "text-blue-600 dark:text-blue-400 bg-blue-500/10" },
  pptx: { icon: Presentation, tile: "text-orange-600 dark:text-orange-400 bg-orange-500/10" },
  txt: { icon: FileImage, tile: "text-muted-foreground bg-foreground/[0.06]" },
  png: { icon: Image, tile: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
  jpg: { icon: Image, tile: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
  jpeg: { icon: Image, tile: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
  heic: { icon: Image, tile: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
  heif: { icon: Image, tile: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
};

export function fileTypeMeta(fileType: string | null | undefined): FileTypeMeta {
  return FILE_TYPES[(fileType ?? "").toLowerCase()] ?? FILE_TYPES.txt;
}
