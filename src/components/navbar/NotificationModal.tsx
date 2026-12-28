"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BriefcaseBusiness, CalendarDays, ClipboardList, FolderClosed, Gift, MessageCircle, PartyPopper, UserPlus, X, type LucideIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  jobId?: string | null;
  /** Set on job alerts whose role is still open. */
  jobSlug?: string | null;
  isRead: boolean;
  createdAt: string;
}

const URL = "/api/notifications";

const LOOK: Record<string, [LucideIcon, Tone]> = {
  message: [MessageCircle, "blue"], interview: [CalendarDays, "violet"], selected: [PartyPopper, "mint"], rejected: [FolderClosed, "coral"],
  job_alert: [BriefcaseBusiness, "sun"], offer: [Gift, "sun"], hiring_update: [ClipboardList, "blue"], new_applicant: [UserPlus, "mint"],
};

/** The screen where someone can act on it. */
function hrefFor(n: Notification, hiring: boolean) {
  if (n.type === "message") return "/messages";
  if (n.type === "interview") return "/interviews";
  if (n.type === "job_alert") return n.jobSlug ? `/jobs/${n.jobSlug}` : "/jobs";
  return hiring ? (n.jobId ? `/hr/jobs/${n.jobId}` : "/hr/dashboard") : "/applications";
}

export function NotificationModal({ role }: { role?: string | null }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [failed, setFailed] = useState(false);
  const hiring = role === "hr" || role === "admin";

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${URL}?limit=30`);
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setItems(data.notifications ?? []);
      setUnread(data.unreadCount ?? 0);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  // On load for the unread count, again when opened, and when the tab comes back into view.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
    load();
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load, open]);

  const markRead = async (n?: Notification) => {
    if (n?.isRead) return;
    setItems((list) => list?.map((x) => (!n || x.id === n.id ? { ...x, isRead: true } : x)) ?? null);
    setUnread((c) => (n ? Math.max(0, c - 1) : 0));
    await fetch(URL, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(n ? { notificationId: n.id, isRead: true } : { all: true }),
    }).catch(() => load());
  };

  const remove = async (n: Notification) => {
    const before = items;
    setItems((list) => list?.filter((x) => x.id !== n.id) ?? null);
    if (!n.isRead) setUnread((c) => Math.max(0, c - 1));
    const res = await fetch(`${URL}?id=${encodeURIComponent(n.id)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setItems(before);
      toast.error("Could not remove that notification.");
    }
  };

  const today = new Date().toDateString();
  const groups = ([["Today", true], ["Earlier", false]] as const)
    .map(([label, isToday]) => ({ label, list: (items ?? []).filter((n) => (new Date(n.createdAt).toDateString() === today) === isToday) }))
    .filter((g) => g.list.length > 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="icon-btn relative" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
        <Bell className="h-5 w-5" strokeWidth={1.8} />
        {unread > 0 && (
          <span className="tabular absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-[var(--text)] px-1 text-center text-[0.6875rem] font-semibold leading-[18px] text-[var(--bg)]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DialogTrigger>
      <DialogContent className="gap-4 sm:max-w-[30rem]">
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription className={items?.length && !failed ? undefined : "sr-only"}>
            {unread ? `${unread} you haven't opened` : "You've seen everything"}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <EmptyState bare pose="lost" title="These didn't load" action={<button type="button" onClick={load} className="btn btn-primary">Try again</button>}>Check your connection and try once more.</EmptyState>
        ) : items === null ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState bare pose="bell" title="All quiet for now">
            {hiring ? "We'll ring when an applicant hands in a task, replies to you or answers an offer." : "We'll ring when a team replies, moves your application on, or posts a role that fits your alerts."}
          </EmptyState>
        ) : (
          <>
            {groups.map(({ label, list }) => (
              <section key={label}>
                <h3 className="mb-1.5 font-bold">{label}</h3>
                <ul className="-mx-2 space-y-1">
                  {list.map((n) => {
                    const [icon, tone] = LOOK[n.type] ?? [Bell, "blue"];
                    return (
                      <li key={n.id} className={cn("row-link relative flex items-start rounded-2xl", !n.isRead && "bg-[var(--surface-2)]")}>
                        <Link href={hrefFor(n, hiring)} onClick={() => { markRead(n); setOpen(false); }} className="flex min-w-0 flex-1 gap-3.5 p-3">
                          <IconTile icon={icon} tone={tone} />
                          <span className="min-w-0">
                            <span className={cn("block leading-snug", n.isRead ? "font-medium text-[var(--text-2)]" : "font-bold")}>
                              {n.title}
                              {!n.isRead && <span className="sr-only"> (not opened)</span>}
                            </span>
                            <span className="mt-0.5 block text-sm text-[var(--text-2)] [overflow-wrap:anywhere]">{n.message}</span>
                            <span className="mt-1 block text-sm text-[var(--muted)]">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
                          </span>
                        </Link>
                        <button type="button" onClick={() => remove(n)} aria-label={`Remove: ${n.title}`} className="icon-btn m-1 text-[var(--muted-2)] hover:bg-[var(--surface-4)]">
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            {unread > 0 && (
              <button type="button" onClick={() => markRead()} className="btn btn-ghost w-full">Mark all as read</button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
