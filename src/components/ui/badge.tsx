import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[var(--blue-dim)] text-[var(--blue)] border-[var(--blue)]/30",
        secondary: "bg-[var(--surface-2)] text-[var(--text-2)] border-[var(--border)]",
        success: "bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/20",
        warning: "bg-[var(--yellow)]/10 text-[var(--yellow)] border-[var(--yellow)]/20",
        danger: "bg-[var(--danger)]/10 text-[var(--danger)] border-[var(--danger)]/20",
        purple: "bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}
