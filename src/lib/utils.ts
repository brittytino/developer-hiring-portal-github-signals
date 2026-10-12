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
    mid: "Mid-Level",
    senior: "Senior",
    staff: "Staff",
    principal: "Principal",
  };
  return map[level] ?? level;
}

export function difficultyColor(level: string): string {
  const map: Record<string, string> = {
    entry: "text-green-400 border-green-400/30 bg-green-400/10",
    mid: "text-blue-400 border-blue-400/30 bg-blue-400/10",
    senior: "text-orange-400 border-orange-400/30 bg-orange-400/10",
    staff: "text-red-400 border-red-400/30 bg-red-400/10",
  };
  return map[level] ?? "text-gray-400 border-gray-400/30 bg-gray-400/10";
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    applied: "text-blue-400 bg-blue-400/10",
    reviewing: "text-yellow-400 bg-yellow-400/10",
    assessment: "text-sky-400 bg-sky-400/10",
    interview: "text-purple-400 bg-purple-400/10",
    offer: "text-green-400 bg-green-400/10",
    rejected: "text-red-400 bg-red-400/10",
  };
  return map[status] ?? "text-gray-400 bg-gray-400/10";
}

export function jobStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Draft",
    review: "In Review",
    live: "Live",
    closed: "Closed",
    expired: "Expired",
  };
  return map[status] ?? status;
}

export function jobStatusColor(status: string): string {
  const map: Record<string, string> = {
    draft: "text-gray-300 bg-gray-500/15 border-gray-500/30",
    review: "text-amber-300 bg-amber-500/15 border-amber-500/30",
    live: "text-green-300 bg-green-500/15 border-green-500/30",
    closed: "text-red-300 bg-red-500/15 border-red-500/30",
    expired: "text-slate-300 bg-slate-500/15 border-slate-500/30",
  };
  return map[status] ?? "text-gray-300 bg-gray-500/15 border-gray-500/30";
}
