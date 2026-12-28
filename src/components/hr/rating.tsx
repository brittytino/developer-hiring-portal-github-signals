import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** A team rating as a star and a number, e.g. "4.5". */
export function RatingValue({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold", className)} aria-label={`Team rating ${value} of 5`}>
      <Star aria-hidden className="h-4 w-4 fill-[var(--sun)] text-[var(--sun)]" />
      <span className="tabular">{value}</span>
    </span>
  );
}

/** One person's rating, as filled stars. */
export function RatingStars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} of 5`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("h-4 w-4", n <= value ? "fill-[var(--sun)] text-[var(--sun)]" : "text-[var(--border-2)]")} />)}
    </span>
  );
}
