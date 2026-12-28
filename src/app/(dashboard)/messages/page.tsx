import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { applicationSide, myApplicationsWhere, unreadWhere } from "@/lib/conversations";
import { prisma } from "@/lib/db";
import { STAGE_LABEL } from "@/lib/pipeline";
import { cn, timeAgo } from "@/lib/utils";
import { Conversation } from "@/components/messages/conversation";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Messages | Crew" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ a?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const viewer = session.user;
  const { a } = await searchParams;
  const candidate = viewer.role !== "hr" && viewer.role !== "admin";

  const [threads, unread, open] = await Promise.all([
    prisma.application.findMany({
      where: { ...myApplicationsWhere(viewer), messages: { some: {} } },
      select: {
        id: true,
        user: { select: { name: true, image: true } },
        job: { select: { title: true, company: true, logoUrl: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, createdAt: true, senderId: true } },
      },
      take: 200,
    }),
    prisma.message.groupBy({ by: ["applicationId"], where: unreadWhere(viewer), _count: { _all: true } }),
    a ? applicationSide(a, viewer) : null,
  ]);
  if (a && !open) redirect("/messages");
  threads.sort((x, y) => y.messages[0]!.createdAt.getTime() - x.messages[0]!.createdAt.getTime());
  const unreadBy = new Map(unread.map((u) => [u.applicationId, u._count._all]));

  // The newest 200 are plenty for one application; older ones stay stored.
  const messages = open
    ? (await prisma.message.findMany({
        where: { applicationId: open.app.id }, orderBy: { createdAt: "desc" }, take: 200,
        select: { id: true, body: true, createdAt: true, readAt: true, senderId: true, sender: { select: { name: true, image: true } } },
      })).reverse()
    : [];

  if (!open && threads.length === 0) {
    return (
      <div className="page">
        <PageHero title="Messages" sub={candidate ? "Hiring teams write to you here." : "Talk to the people who applied to your roles."} how="messages" pose="chat" mood="aurora" />
        <EmptyState
          pose="sleep" title="No conversations yet"
          action={candidate ? <Link href="/jobs" className="btn btn-primary">Find roles</Link> : <Link href="/hr/candidates" className="btn btn-primary">See candidates</Link>}
        >
          {candidate ? "When a team wants to talk, the conversation opens here and you can reply." : "Open a candidate and choose Message to start one."}
        </EmptyState>
      </div>
    );
  }

  const partner = open && (candidate ? { name: open.app.job.company, src: open.app.job.logoUrl, square: true } : { name: open.app.user.name ?? "Developer", src: open.app.user.image, square: false });
  return (
    <div className="page">
      <PageHero title="Messages" sub={unread.length ? `${unread.length} unread ${unread.length === 1 ? "conversation" : "conversations"}.` : "You've read everything."} how="messages" pose="chat" mood="aurora" className={cn(open && "hidden lg:block")} />
      <div className="grid gap-0 lg:h-[max(34rem,calc(100dvh-20rem))] lg:grid-cols-[20rem_minmax(0,1fr)] lg:overflow-hidden lg:rounded-[22px] lg:border lg:border-[var(--border)] lg:bg-[var(--surface)]">
        <nav aria-label="Conversations" className={cn("min-w-0 lg:overflow-y-auto lg:border-r lg:border-[var(--border)] lg:p-2.5", open && "hidden lg:block")}>
          <ul className="space-y-1.5 lg:space-y-1">
            {threads.map((t) => {
              const n = unreadBy.get(t.id) ?? 0, last = t.messages[0]!, name = candidate ? t.job.company : t.user.name ?? "Developer";
              return (
                <li key={t.id}>
                  <Link
                    href={`/messages?a=${t.id}`} aria-current={t.id === open?.app.id ? "page" : undefined}
                    className={cn("flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-colors lg:border-transparent lg:p-3", t.id === open?.app.id ? "bg-[var(--blue-dim)]!" : "hover:bg-[var(--surface-2)]")}
                  >
                    <Avatar square={candidate} src={candidate ? t.job.logoUrl : t.user.image} name={name} size={46} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2"><span className="truncate font-bold">{name}</span><span className="shrink-0 text-xs text-[var(--muted)]">{timeAgo(last.createdAt)}</span></span>
                      <span className="block truncate text-sm text-[var(--muted)]">{t.job.title}</span>
                      <span className="flex items-center gap-2"><span className={cn("min-w-0 flex-1 truncate text-sm", n ? "font-semibold" : "text-[var(--muted)]")}>{last.senderId === viewer.id ? "You: " : ""}{last.body}</span>
                        {n > 0 && <span className="tabular min-w-[20px] shrink-0 rounded-full bg-[var(--blue)] px-1.5 text-center text-xs font-bold leading-5 text-[var(--on-blue)]">{n}<span className="sr-only"> unread</span></span>}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {open && partner ? (
          <section aria-label={`Conversation with ${partner.name}`} className="flex h-[calc(100dvh-var(--topbar)-var(--tabbar)-52px)] min-h-[26rem] min-w-0 flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] lg:h-auto lg:min-h-0 lg:rounded-none lg:border-0">
            <header className="flex items-center gap-3 border-b border-[var(--border)] p-3 lg:px-5">
              <Link href="/messages" aria-label="All conversations" className="icon-btn -ml-1 lg:hidden"><ChevronLeft className="h-5 w-5" /></Link>
              <Avatar square={partner.square} src={partner.src} name={partner.name} size={42} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-bold">{partner.name}</h2>
                <p className="truncate text-sm text-[var(--muted)]">{open.app.job.title}, {STAGE_LABEL[open.app.status].toLowerCase()}</p>
              </div>
              <Link href={candidate ? `/applications#app-${open.app.id}` : open.app.user.slug ? `/hr/candidates/${open.app.user.slug}` : `/hr/jobs/${open.app.jobId}`} className="btn btn-ghost btn-sm shrink-0">{candidate ? "Application" : "Profile"}</Link>
            </header>
            <Conversation
              key={open.app.id} applicationId={open.app.id} viewerId={viewer.id} side={open.side} partner={partner.name}
              messages={messages.map((m) => ({ id: m.id, body: m.body, at: m.createdAt.toISOString(), read: !!m.readAt, senderId: m.senderId, senderName: m.sender.name, senderImage: m.sender.image, fromCandidate: m.senderId === open.app.userId }))}
            />
          </section>
        ) : (
          <div className="hidden items-center justify-center lg:flex"><EmptyState bare pose="chat" title="Choose a conversation">Your messages open here.</EmptyState></div>
        )}
      </div>
    </div>
  );
}
