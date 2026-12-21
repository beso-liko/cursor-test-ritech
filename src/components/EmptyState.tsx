import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "py-10" : "py-16 md:py-20",
        className
      )}
    >
      {Icon && (
        <div className="relative mb-5">
          <div className="absolute inset-0 -m-2 rounded-full border border-dashed border-primary/30" />
          <div className="size-12 rounded-full bg-card ring-1 ring-foreground/[0.08] shadow-raise flex items-center justify-center">
            <Icon className="size-5 text-primary" strokeWidth={1.75} />
          </div>
        </div>
      )}
      <h3 className="text-heading text-foreground">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground mt-2 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {actions && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
          {actions}
        </div>
      )}
    </div>
  );
}
