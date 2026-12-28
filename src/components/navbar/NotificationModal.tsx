"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  jobId?: string | null;
  isRead: boolean;
  createdAt: string;
}

const URL = "/api/notifications";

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

  const hrefFor = (n: Notification) => (hiring ? (n.jobId ? `/hr/jobs/${n.jobId}` : "/hr/dashboard") : "/applications");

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
          <DialogDescription className={items?.length ? "sr-only" : undefined}>
            {hiring ? "New task submissions from your applicants appear here." : "Updates on your applications appear here."}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <div className="py-8 text-center">
            <p className="text-[var(--muted)]">Notifications did not load.</p>
            <button type="button" onClick={load} className="btn btn-ghost btn-sm mt-4">Try again</button>
          </div>
        ) : items === null ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center font-medium">Nothing new</p>
        ) : (
          <>
            <ul className="divide-theme -mx-2">
              {items.map((n) => (
                <li key={n.id} className="flex items-start gap-1">
                  <Link
                    href={hrefFor(n)}
                    onClick={() => { markRead(n); setOpen(false); }}
                    className="row-link min-w-0 flex-1 rounded-xl px-2 py-3.5"
                  >
                    <p className={cn("leading-snug", n.isRead ? "text-[var(--text-2)]" : "font-semibold")}>
                      {n.title}
                      {!n.isRead && <span className="sr-only"> (unread)</span>}
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{n.message}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</p>
                  </Link>
                  <button type="button" onClick={() => remove(n)} aria-label={`Remove: ${n.title}`} className="icon-btn mt-1.5 text-[var(--muted-2)]">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            {unread > 0 && (
              <button type="button" onClick={() => markRead()} className="btn btn-ghost w-full">Mark all as read</button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
