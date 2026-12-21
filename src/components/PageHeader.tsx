import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-8 md:mb-10",
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-eyebrow text-muted-foreground mb-3">{eyebrow}</p>
        )}
        <h1 className="text-title text-foreground">{title}</h1>
        {description && (
          <p className="text-[0.9375rem] text-muted-foreground mt-2.5 max-w-xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </header>
  );
}
