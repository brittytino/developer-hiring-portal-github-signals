import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import slugify from "slugify";
import { generate as generateShortId } from "short-uuid";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateSlug(name: string): string {
  const translator = generateShortId();
  const base = slugify(name, { lower: true, strict: true });
  return `${base}-${translator.slice(0, 8)}`;
}

export function generateJobSlug(title: string): string {
  const translator = generateShortId();
  const base = slugify(title, { lower: true, strict: true });
  return `${base}-${translator.slice(0, 6)}`;
}

// Fixed locale + time zone so server-rendered dates match the browser (avoids hydration errors).
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

export function formatDate(value: Date | string | number): string {
  return dateFormatter.format(new Date(value));
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function formatDateTime(value: Date | string | number): string {
  return dateTimeFormatter.format(new Date(value));
}

export function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function experienceLevelLabel(level: string): string {
  const map: Record<string, string> = {
    junior: "Junior",
    mid: "Mid level",
    senior: "Senior",
    staff: "Staff",
    principal: "Principal",
  };
  return map[level] ?? level;
}

export function difficultyLabel(level: string): string {
  const map: Record<string, string> = { entry: "Entry level", mid: "Mid level", senior: "Senior", staff: "Staff" };
  return map[level] ?? level;
}

export function workTypeLabel(type: string): string {
  const map: Record<string, string> = { full_time: "Full-time", contract: "Contract", freelance: "Freelance", open_source: "Open source" };
  return map[type] ?? type;
}

/** Text colour for an application stage. Only final outcomes are coloured. */
export function statusColor(status: string): string {
  if (status === "offer") return "text-[var(--success)]";
  if (status === "rejected") return "text-[var(--muted)]";
  return "text-[var(--text)]";
}

export function jobStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Draft",
    review: "In review",
    live: "Live",
    closed: "Closed",
    expired: "Expired",
  };
  return map[status] ?? status;
}

/** Text colour for a job's status. Live reads as normal text; anything not public is quieter. */
export function jobStatusColor(status: string): string {
  return status === "live" ? "text-[var(--success)]" : status === "review" ? "text-[var(--text)]" : "text-[var(--muted)]";
}

/** "Today", "Yesterday", "5 days ago", then a date. */
export function timeAgo(value: Date | string | number, now: number = Date.now()): string {
  const days = Math.floor((now - new Date(value).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return formatDate(value);
}
