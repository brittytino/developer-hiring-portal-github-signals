import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/30 dark-badge-primary",
        secondary: "badge-secondary",
        success: "bg-green-500/10 text-green-600 border-green-500/20 dark:text-green-400",
        warning: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20 dark:text-yellow-400",
        danger: "bg-red-500/10 text-red-500 border-red-500/20 dark:text-red-400",
        purple: "bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400",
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
