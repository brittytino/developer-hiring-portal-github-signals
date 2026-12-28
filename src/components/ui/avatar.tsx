import { cn } from "@/lib/utils";

// Colour comes from the name, so a company or person looks the same everywhere.
const PEOPLE = ["tone-blue", "tone-violet", "tone-mint", "tone-sun", "tone-coral"];
const COMPANIES = ["bg-[#3148F2]", "bg-[#6A4BE8]", "bg-[#0B7A5A]", "bg-[#B93A2A]", "bg-[#1D2050]", "bg-[#0A6C8C]", "bg-[#A33A78]"];
const pick = (list: string[], name: string) => list[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];

/** Photo, or initials on a colour of their own when there isn't one. */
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
  const shape = square ? "rounded-[28%]" : "rounded-full";
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" style={style} className={cn(shape, "shrink-0 border border-[var(--border)] bg-white object-cover", className)} />
  ) : (
    <span aria-hidden style={style} className={cn(shape, "inline-flex shrink-0 items-center justify-center font-bold tracking-tight", square ? cn(pick(COMPANIES, name ?? ""), "text-white") : pick(PEOPLE, name ?? ""), className)}>
      {initials}
    </span>
  );
}
