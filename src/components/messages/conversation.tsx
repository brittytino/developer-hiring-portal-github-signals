"use client";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { markConversationRead, sendMessage } from "@/actions/conversation-actions";
import { Pip } from "@/components/art/pip";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatDate } from "@/lib/utils";

type Msg = { id: string; body: string; at: string; read: boolean; senderId: string; senderName: string | null; senderImage: string | null; fromCandidate: boolean };

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const STARTERS = ["Hi! Thanks for applying. Do you have time for a short call this week?", "I liked what you built. Could you tell me more about how you approached it?", "Do you have any questions about the role before we go further?"];

/** The open conversation. New messages are picked up every few seconds while the tab is visible. */
export function Conversation({ applicationId, viewerId, side, partner, messages }: { applicationId: string; viewerId: string; side: "candidate" | "team"; partner: string; messages: Msg[] }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, startSending] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const last = messages.at(-1)?.id;
  const unread = messages.some((m) => !m.read && m.fromCandidate === (side === "team"));
  const canWrite = side === "team" || messages.some((m) => !m.fromCandidate);

  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [last]);
  useEffect(() => { if (unread) markConversationRead(applicationId).then(() => window.dispatchEvent(new Event("crew:messages-read"))).catch(() => {}); }, [unread, applicationId, last]);
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 8000);
    return () => clearInterval(timer);
  }, [router]);

  const send = () => {
    const text = body.trim();
    if (!text || sending) return;
    setError("");
    startSending(async () => {
      const res = await sendMessage({ applicationId, body: text }).catch(() => ({ error: "Could not send. Check your connection and try again." }));
      if ("error" in res) return setError(res.error);
      setBody("");
      router.refresh();
      field.current?.focus();
    });
  };

  return (
    <>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--bg)] px-4 py-5 lg:px-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Pip pose="chat" size={150} />
            <h3 className="mt-4 text-xl font-bold tracking-tight">Say hello to {partner}</h3>
            {side === "team" ? (
              <div className="mt-4 flex max-w-md flex-col gap-2">
                {STARTERS.map((s) => <button key={s} type="button" onClick={() => { setBody(s); field.current?.focus(); }} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left text-[0.9375rem] transition-colors hover:border-[var(--blue)]">{s}</button>)}
              </div>
            ) : <p className="mt-1.5 max-w-[36ch] text-[var(--muted)]">You can write here once the hiring team has sent you a message.</p>}
          </div>
        ) : (
          <ol className="mx-auto flex max-w-3xl flex-col">
            {messages.map((m, i) => {
              const prev = messages[i - 1], day = formatDate(m.at), mine = m.senderId === viewerId, ours = m.fromCandidate !== (side === "team");
              const newDay = !prev || formatDate(prev.at) !== day, run = !newDay && prev?.senderId === m.senderId;
              return (
                <Fragment key={m.id}>
                  {newDay && <li className="my-4 text-center text-sm font-semibold text-[var(--muted)]">{day}</li>}
                  <li className={cn("flex max-w-[88%] items-end gap-2 sm:max-w-[76%]", ours ? "flex-row-reverse self-end" : "self-start", run ? "mt-1" : "mt-4")}>
                    {!ours && (run ? <span className="w-8 shrink-0" /> : <Avatar src={m.senderImage} name={m.senderName} size={32} className="self-start" />)}
                    <div className="min-w-0">
                      {!run && !mine && <p className={cn("mb-1 text-sm font-semibold", ours && "text-right")}>{m.senderName ?? partner}</p>}
                      <p className={cn("whitespace-pre-wrap rounded-[20px] px-4 py-2.5 [overflow-wrap:anywhere]", ours ? "rounded-br-md bg-[#3148F2] text-white" : "rounded-bl-md border border-[var(--border)] bg-[var(--surface)]")}>{m.body}</p>
                      <p className={cn("mt-1 text-xs text-[var(--muted)]", ours && "text-right")}>{clock.format(new Date(m.at))}{mine && i === messages.length - 1 && m.read ? ", read" : ""}</p>
                    </div>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        )}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-[var(--border)] p-3 lg:p-4">
        {error && <p role="alert" className="form-error mb-2">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            ref={field} value={body} onChange={(e) => setBody(e.target.value)} disabled={!canWrite} rows={1} maxLength={4000} aria-label="Your message"
            placeholder={canWrite ? "Write a message" : "Waiting for the team to write first"}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }}
            className="field-area max-h-40 min-h-[46px]! resize-none! rounded-[23px]! py-2.5! [field-sizing:content]"
          />
          <button type="submit" disabled={!canWrite || !body.trim() || sending} aria-label="Send" className="btn btn-primary btn-icon h-[46px]! w-[46px]!"><SendHorizontal className="h-5 w-5" /></button>
        </div>
      </form>
    </>
  );
}
