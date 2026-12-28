import { cn } from "@/lib/utils";

/** Photo, or initials on a neutral ground when there isn't one. */
export function Avatar({
  src,
  name,
  size = 40,
  square = false,
  className,
}: {
  src?: string | null;
  name?: string | null;
  size?: number;
  /** Rounded square — used for companies. */
  square?: boolean;
  className?: string;
}) {
  const initials =
    (name ?? "")
      .split(/\s+/)
      .filter((w) => /[a-z0-9]/i.test(w))
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";
  const shape = square ? "rounded-xl" : "rounded-full";
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" style={style} className={cn(shape, "shrink-0 border border-[var(--border)] bg-white object-cover", className)} />
  ) : (
    <span aria-hidden style={style} className={cn(shape, "inline-flex shrink-0 items-center justify-center bg-[var(--surface-3)] font-semibold tracking-tight text-[var(--text)]", className)}>
      {initials}
    </span>
  );
}
