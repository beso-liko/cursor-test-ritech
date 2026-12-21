import { cn } from "@/lib/utils"

export const menuPopupClass = cn(
  "z-50 min-w-[190px] origin-[var(--transform-origin)] rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-float ring-1 ring-foreground/[0.08] outline-none",
  "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
  "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
)

export const menuItemClass =
  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground cursor-pointer select-none outline-none data-highlighted:bg-muted data-disabled:opacity-40 data-disabled:cursor-default [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"

export const menuItemDestructiveClass =
  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-destructive cursor-pointer select-none outline-none data-highlighted:bg-destructive/10 [&_svg]:size-4 [&_svg]:shrink-0"

export const menuLabelClass =
  "px-3 pt-1.5 pb-1 text-eyebrow text-muted-foreground"

export const menuSeparatorClass = "my-1.5 mx-2 h-px bg-border"
