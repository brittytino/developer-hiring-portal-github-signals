import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

/** Plain text label. Meaning is carried by the word; colour only backs up good/bad outcomes. */
const badgeVariants = cva("inline-flex items-center gap-1.5 text-sm font-medium", {
  variants: {
    variant: {
      default: "text-[var(--text)]",
      secondary: "tag",
      success: "text-[var(--success)]",
      warning: "text-[var(--yellow)]",
      danger: "text-[var(--danger)]",
      purple: "text-[var(--text)]",
    },
  },
  defaultVariants: { variant: "default" },
});

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}
