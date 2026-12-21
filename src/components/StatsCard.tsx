import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  className?: string;
}

/** One cell of the dashboard stat strip: label, large numeral, caption. */
export default function StatsCard({ title, value, description, className }: StatsCardProps) {
  return (
    <div className={cn("px-5 py-5 sm:px-6 sm:py-6", className)}>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-numeral text-[2.5rem] leading-none mt-4 text-foreground">
        {value}
      </p>
      {description && (
        <p className="text-xs text-muted-foreground mt-2">{description}</p>
      )}
    </div>
  );
}
