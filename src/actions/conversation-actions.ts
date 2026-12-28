"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { applicationSide, notifySide } from "@/lib/conversations";
import { prisma } from "@/lib/db";
import { apiRatelimit } from "@/lib/rate-limit";
import { formatDateTime } from "@/lib/utils";

type Result = { ok: true } | { error: string };
const SIGNED_OUT = { error: "Your session has ended. Sign in again." };
const NO_ACCESS = { error: "You don't have access to this application." };

function refresh(jobId?: string) {
  for (const path of ["/messages", "/interviews", "/applications", "/dev", "/hr/dashboard"]) revalidatePath(path);
  if (jobId) revalidatePath(`/hr/jobs/${jobId}`);
}

// ── Messages ──

const messageSchema = z.object({ applicationId: z.string().min(1), body: z.string().trim().min(1, "Write a message first.").max(4000, "Keep it under 4,000 characters.") });

export async function sendMessage(input: z.input<typeof messageSchema>): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid message." };
  const { success } = await apiRatelimit.limit(`msg:${session.user.id}`);
  if (!success) return { error: "You're sending messages too quickly. Wait a minute." };

  const found = await applicationSide(parsed.data.applicationId, session.user);
  if (!found) return NO_ACCESS;
  const { app, side } = found;
  // Teams start the conversation, so applying never opens a channel for unsolicited messages.
  if (side === "candidate" && !(await prisma.message.findFirst({ where: { applicationId: app.id, sender: { role: { not: "candidate" } } }, select: { id: true } }))) {
    return { error: "You can reply once the hiring team has written to you." };
  }

  // One notification per unread run of messages, not one per line.
  const waiting = await prisma.message.count({ where: { applicationId: app.id, senderId: session.user.id, readAt: null } });
  await prisma.message.create({ data: { applicationId: app.id, senderId: session.user.id, body: parsed.data.body } });
  if (waiting === 0) {
    await notifySide(found, side === "team" ? "candidate" : "team", {
      type: "message",
      title: side === "team" ? `Message from ${app.job.company}` : `Message from ${app.user.name ?? "a candidate"}`,
      message: parsed.data.body.length > 140 ? `${parsed.data.body.slice(0, 137)}...` : parsed.data.body,
    });
  }
  refresh(app.jobId);
  return { ok: true };
}

export async function markConversationRead(applicationId: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const found = await applicationSide(applicationId, session.user);
  if (!found) return;
  const { count } = await prisma.message.updateMany({
    where: { applicationId, readAt: null, ...(found.side === "team" ? { senderId: found.app.userId } : { senderId: { not: session.user.id } }) },
    data: { readAt: new Date() },
  });
  if (count) revalidatePath("/messages");
}

// ── Interviews ──

const interviewSchema = z.object({
  applicationId: z.string().min(1),
  title: z.string().trim().min(3, "Give the interview a title.").max(120),
  startsAt: z.string().min(1, "Choose a date and time."),
  durationMinutes: z.coerce.number().int().min(10).max(480),
  location: z.string().trim().max(500).optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function proposeInterview(input: z.input<typeof interviewSchema>): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const parsed = interviewSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  const startsAt = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsAt.getTime())) return { error: "Choose a date and time." };
  if (startsAt.getTime() < Date.now() + 15 * 60_000) return { error: "Choose a time at least 15 minutes from now." };

  const found = await applicationSide(parsed.data.applicationId, session.user);
  if (!found || found.side !== "team") return NO_ACCESS;
  if (found.app.status !== "interview") return { error: "Interviews can be scheduled once the candidate has passed the assessment." };

  const { applicationId, title, durationMinutes, location, note } = parsed.data;
  await prisma.$transaction([
    prisma.interview.create({ data: { applicationId, title, startsAt, durationMinutes, location: location || null, note: note || null, createdById: session.user.id } }),
    prisma.applicationEvent.create({ data: { applicationId, actorId: session.user.id, type: "interview_proposed" } }),
  ]);
  await notifySide(found, "candidate", { type: "interview", title: "Interview proposed", message: `${found.app.job.company} suggests ${formatDateTime(startsAt)} IST for "${title}". Confirm or decline it.` });
  refresh(found.app.jobId);
  return { ok: true };
}

/** The candidate answers a proposed time. */
export async function respondToInterview(interviewId: string, answer: "confirmed" | "declined", note?: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  if (answer !== "confirmed" && answer !== "declined") return { error: "Invalid answer." };
  const interview = await prisma.interview.findUnique({ where: { id: interviewId } });
  const found = interview && (await applicationSide(interview.applicationId, session.user));
  if (!interview || !found || found.side !== "candidate") return NO_ACCESS;
  if (interview.status === "cancelled") return { error: "The hiring team cancelled this interview." };
  if (interview.startsAt.getTime() < Date.now()) return { error: "This time has already passed." };
  if (interview.status === answer) return { ok: true };

  await prisma.$transaction([
    prisma.interview.update({ where: { id: interviewId }, data: { status: answer, responseNote: note?.trim().slice(0, 1000) || null } }),
    prisma.applicationEvent.create({ data: { applicationId: interview.applicationId, actorId: session.user.id, type: `interview_${answer}` } }),
  ]);
  await notifySide(found, "team", {
    type: "interview",
    title: answer === "confirmed" ? "Interview confirmed" : "Interview time declined",
    message: `${found.app.user.name ?? "The candidate"} ${answer} ${formatDateTime(interview.startsAt)} IST for ${found.app.job.title}.${note?.trim() ? ` "${note.trim().slice(0, 200)}"` : ""}`,
  });
  refresh(found.app.jobId);
  return { ok: true };
}

export async function cancelInterview(interviewId: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const interview = await prisma.interview.findUnique({ where: { id: interviewId } });
  const found = interview && (await applicationSide(interview.applicationId, session.user));
  if (!interview || !found || found.side !== "team") return NO_ACCESS;
  if (interview.status === "cancelled") return { ok: true };
  await prisma.$transaction([
    prisma.interview.update({ where: { id: interviewId }, data: { status: "cancelled" } }),
    prisma.applicationEvent.create({ data: { applicationId: interview.applicationId, actorId: session.user.id, type: "interview_cancelled" } }),
  ]);
  if (interview.status !== "declined") {
    await notifySide(found, "candidate", { type: "interview", title: "Interview cancelled", message: `${found.app.job.company} cancelled "${interview.title}" on ${formatDateTime(interview.startsAt)} IST.` });
  }
  refresh(found.app.jobId);
  return { ok: true };
}

// ── Offer and withdrawal (candidate) ──

export async function respondToOffer(applicationId: string, answer: "accepted" | "declined"): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  if (answer !== "accepted" && answer !== "declined") return { error: "Invalid answer." };
  const found = await applicationSide(applicationId, session.user);
  if (!found || found.side !== "candidate") return NO_ACCESS;
  if (found.app.status !== "offer") return { error: "There is no open offer on this application." };
  if (found.app.offerResponse) return { error: "You have already answered this offer. Message the team to change it." };
  await prisma.application.update({
    where: { id: applicationId },
    data: { offerResponse: answer, offerRespondedAt: new Date(), events: { create: { type: `offer_${answer}`, actorId: session.user.id } } },
  });
  await notifySide(found, "team", { type: "offer", title: `Offer ${answer}`, message: `${found.app.user.name ?? "The candidate"} ${answer} your offer for ${found.app.job.title}.` });
  refresh(found.app.jobId);
  return { ok: true };
}

/** Removes the application with its task, messages and interviews. The person can apply again while the role is open. */
export async function withdrawApplication(applicationId: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const found = await applicationSide(applicationId, session.user);
  if (!found || found.side !== "candidate") return NO_ACCESS;
  if (found.app.status === "rejected") return { error: "This application is already closed." };
  if (found.app.offerResponse === "accepted") return { error: "You accepted this offer. Message the team if something changed." };
  await prisma.application.delete({ where: { id: applicationId } });
  await notifySide(found, "team", { type: "hiring_update", title: "Application withdrawn", message: `${found.app.user.name ?? "A candidate"} withdrew from ${found.app.job.title}.` });
  refresh(found.app.jobId);
  return { ok: true };
}

// ── Private team notes ──

const noteSchema = z.object({ applicationId: z.string().min(1), body: z.string().trim().min(1, "Write a note first.").max(4000), rating: z.number().int().min(1).max(5).optional() });

export async function addApplicationNote(input: z.input<typeof noteSchema>): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the note." };
  const found = await applicationSide(parsed.data.applicationId, session.user);
  if (!found || found.side !== "team") return NO_ACCESS;
  await prisma.applicationNote.create({ data: { ...parsed.data, authorId: session.user.id } });
  revalidatePath(`/hr/jobs/${found.app.jobId}`);
  if (found.app.user.slug) revalidatePath(`/hr/candidates/${found.app.user.slug}`);
  return { ok: true };
}

/** People can delete only the notes they wrote. */
export async function deleteApplicationNote(noteId: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return SIGNED_OUT;
  const { count } = await prisma.applicationNote.deleteMany({ where: { id: noteId, authorId: session.user.id } });
  if (!count) return { error: "Only the author can delete a note." };
  revalidatePath("/hr/candidates", "layout");
  return { ok: true };
}
