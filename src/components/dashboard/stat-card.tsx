import { cn, formatNumber } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  trend?: number;
  color?: "blue" | "purple" | "green" | "orange";
  className?: string;
}

const colorMap = {
  blue: {
    icon: "text-[#60A5FA]",
    bg: "bg-[#2563EB]/10",
    border: "border-[#2563EB]/20",
    glow: "hover:shadow-blue-900/20",
  },
  purple: {
    icon: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    glow: "hover:shadow-purple-900/20",
  },
  green: {
    icon: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/20",
    glow: "hover:shadow-green-900/20",
  },
  orange: {
    icon: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
    glow: "hover:shadow-orange-900/20",
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  color = "blue",
  className,
}: StatCardProps) {
  const c = colorMap[color];
  const displayValue =
    typeof value === "number" ? formatNumber(value) : value;

  return (
    <div
      className={cn(
        "panel panel-hover relative overflow-hidden p-5",
        className
      )}
    >
      {/* Subtle gradient blob */}
      <div
        className={cn(
          "absolute -top-6 -right-6 h-24 w-24 rounded-full blur-2xl opacity-60",
          c.bg
        )}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--muted-2)' }}>{label}</p>
          <p className="mt-2 text-3xl font-bold" style={{ color: 'var(--text)' }}>{displayValue}</p>
          {trend !== undefined && (
            <p
              className={cn(
                "mt-1 text-xs font-medium",
                trend >= 0 ? "text-green-400" : "text-red-400"
              )}
            >
              {trend >= 0 ? "+" : ""}
              {trend}% this month
            </p>
          )}
        </div>
        <div className={cn("rounded-lg p-2.5", c.bg)}>
          <Icon className={cn("h-5 w-5", c.icon)} />
        </div>
      </div>
    </div>
  );
}
