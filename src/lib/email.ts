// Server-only email helpers (Resend). Never import this from client components.
import type { ApplicationStatus } from "@prisma/client";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://crew.tinobritty.in";
const FROM = process.env.EMAIL_FROM || "Crew <notifications@tinobritty.in>";

type SendEmailInput = { to: string; subject: string; html: string; text: string };

/**
 * Sends an email through the Resend API. Never throws: email is best-effort and must not
 * break the action that triggered it.
 */
export async function sendEmail({ to, subject, html, text }: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY is not set — skipping email:", subject);
    return { sent: false as const };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
    });
    if (!res.ok) {
      console.error("[email] Resend rejected the email:", res.status, await res.text());
      return { sent: false as const };
    }
    const { id } = (await res.json().catch(() => ({}))) as { id?: string };
    console.info(`[email] sent "${subject}" (resend id: ${id ?? "unknown"})`);
    return { sent: true as const };
  } catch (error) {
    console.error("[email] Failed to send email:", error);
    return { sent: false as const };
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type StatusCopy = {
  subject: string;
  heading: string;
  /** Paragraphs; `{job}` and `{company}` are replaced with the (escaped) values. */
  body: string[];
  accent: string;
  label: string;
  cta: { text: string; href: string };
};

function statusCopy(status: ApplicationStatus, jobSlug: string): StatusCopy {
  const applications = { text: "View your applications", href: `${APP_URL}/applications` };
  switch (status) {
    case "applied":
      return {
        subject: "Application received — {job} at {company}",
        heading: "Your application is in",
        body: [
          "Thanks for applying to <b>{job}</b> at <b>{company}</b>. Your Crew profile and GitHub work have been shared with the hiring team.",
          "We'll email you as soon as your application moves forward.",
        ],
        accent: "#2563EB",
        label: "Applied",
        cta: { text: "View the job", href: `${APP_URL}/jobs/${jobSlug}` },
      };
    case "assessment":
      return {
        subject: "Next step: a task for {job} at {company}",
        heading: "You've moved to the assessment stage",
        body: [
          "The hiring team at <b>{company}</b> has assigned you a task for <b>{job}</b>. Passing it moves you to the interview.",
          "Open your applications on Crew to see the details and submit before the deadline.",
        ],
        accent: "#0284C7",
        label: "Assessment",
        cta: { text: "View your task", href: `${APP_URL}/applications` },
      };
    case "reviewing":
      return {
        subject: "Your application for {job} is under review",
        heading: "Your application is being reviewed",
        body: [
          "Good news — the hiring team at <b>{company}</b> has started reviewing your application for <b>{job}</b>.",
          "Keep your profile and GitHub up to date; it's what they're looking at right now.",
        ],
        accent: "#CA8A04",
        label: "Under review",
        cta: applications,
      };
    case "interview":
      return {
        subject: "Interview stage — {job} at {company}",
        heading: "You've been shortlisted for an interview",
        body: [
          "Congratulations! <b>{company}</b> would like to move you to the interview stage for <b>{job}</b>.",
          "The hiring team will reach out with scheduling details. Keep an eye on your inbox.",
        ],
        accent: "#7C3AED",
        label: "Interview",
        cta: applications,
      };
    case "offer":
      return {
        subject: "🎉 You've received an offer from {company}",
        heading: "Congratulations — you've got an offer!",
        body: [
          "<b>{company}</b> has extended an offer for <b>{job}</b>. This is a big moment — well done!",
          "The hiring team will follow up with the offer details and next steps.",
        ],
        accent: "#16A34A",
        label: "Offer",
        cta: applications,
      };
    case "rejected":
      return {
        subject: "An update on your application for {job}",
        heading: "An update on your application",
        body: [
          "Thank you for your interest in <b>{job}</b> at <b>{company}</b>. After careful consideration, the team has decided not to move forward with your application at this time.",
          "This isn't the end of the road — new roles are posted on Crew every week, and your profile stays visible to hiring teams.",
        ],
        accent: "#64748B",
        label: "Not selected",
        cta: { text: "Explore open roles", href: `${APP_URL}/jobs` },
      };
  }
}

export function applicationStatusEmail({
  candidateName,
  jobTitle,
  company,
  jobSlug,
  status,
}: {
  candidateName: string | null;
  jobTitle: string;
  company: string;
  jobSlug: string;
  status: ApplicationStatus;
}) {
  const copy = statusCopy(status, jobSlug);
  const fill = (s: string, escape: boolean) =>
    s
      .replace(/\{job\}/g, escape ? escapeHtml(jobTitle) : jobTitle)
      .replace(/\{company\}/g, escape ? escapeHtml(company) : company);

  const firstName = candidateName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${escapeHtml(firstName)},` : "Hi there,";
  const subject = fill(copy.subject, false);

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f5f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0b1020">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
        <tr><td style="padding:0 4px 16px;font-size:20px;font-weight:800;letter-spacing:-0.5px;color:#0b1020">crew</td></tr>
        <tr><td style="background:#ffffff;border:1px solid #e6e8ee;border-radius:16px;padding:32px">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;color:${copy.accent};background:${copy.accent}14;border:1px solid ${copy.accent}33">${copy.label}</span>
          <h1 style="margin:16px 0 12px;font-size:22px;line-height:1.3;color:#0b1020">${copy.heading}</h1>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#363f52">${greeting}</p>
          ${copy.body.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#363f52">${fill(p, true)}</p>`).join("\n          ")}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="border-radius:10px;background:#2563EB">
            <a href="${copy.cta.href}" style="display:inline-block;padding:12px 20px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none">${copy.cta.text}</a>
          </td></tr></table>
        </td></tr>
        <tr><td style="padding:16px 4px 0;font-size:12px;line-height:1.6;color:#98a2b3">
          You're receiving this because you applied to a role on <a href="${APP_URL}" style="color:#667085">Crew</a> — code-first hiring.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const strip = (s: string) => fill(s, false).replace(/<\/?b>/g, "");
  const text = [
    firstName ? `Hi ${firstName},` : "Hi there,",
    "",
    ...copy.body.map(strip),
    "",
    `${copy.cta.text}: ${copy.cta.href}`,
    "",
    "— Crew",
  ].join("\n");

  return { subject, html, text };
}

/** "You've been assigned a task" — sent when a recruiter assigns a pre-interview assessment. */
export function taskAssignedEmail({
  candidateName,
  jobTitle,
  company,
  taskTitle,
  instructions,
  dueAt,
  resourceUrl,
  applicationId,
  githubLogin,
}: {
  candidateName: string | null;
  jobTitle: string;
  company: string;
  taskTitle: string;
  instructions: string;
  dueAt: Date;
  resourceUrl?: string | null;
  /** Deep link target so "View & submit" opens this exact task. */
  applicationId?: string;
  /** GitHub login of the account the task belongs to — candidates must sign in with it. */
  githubLogin?: string | null;
}) {
  const firstName = candidateName?.trim().split(/\s+/)[0];
  const due = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(dueAt);
  // Full brief — never truncated, so every requirement is visible in the email itself.
  const excerpt = instructions;
  const cta = applicationId ? `${APP_URL}/applications?task=${encodeURIComponent(applicationId)}#task-${applicationId}` : `${APP_URL}/applications`;
  const signInHint = githubLogin
    ? `To submit, sign in to Crew with the GitHub account <b>@${escapeHtml(githubLogin)}</b> — the one you applied with.`
    : "To submit, sign in to Crew with the same GitHub account you applied with.";
  const subject = `Task assigned: ${taskTitle} — ${jobTitle} at ${company}`;
  const p = (s: string) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#363f52">${s}</p>`;

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f5f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0b1020">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
        <tr><td style="padding:0 4px 16px;font-size:20px;font-weight:800;letter-spacing:-0.5px;color:#0b1020">crew</td></tr>
        <tr><td style="background:#ffffff;border:1px solid #e6e8ee;border-radius:16px;padding:32px">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;color:#0284C7;background:#0284C714;border:1px solid #0284C733">Assessment</span>
          <h1 style="margin:16px 0 12px;font-size:22px;line-height:1.3;color:#0b1020">You've been assigned a task</h1>
          ${p(firstName ? `Hi ${escapeHtml(firstName)},` : "Hi there,")}
          ${p(`The hiring team at <b>${escapeHtml(company)}</b> would like you to complete a short task for <b>${escapeHtml(jobTitle)}</b>. Passing it moves you to the interview stage.`)}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;border:1px solid #e6e8ee;border-radius:12px;background:#f7f8fa">
            <tr><td style="padding:16px 18px">
              <div style="font-size:16px;font-weight:700;color:#0b1020;margin-bottom:6px">${escapeHtml(taskTitle)}</div>
              <div style="font-size:13px;color:#b45309;font-weight:600;margin-bottom:10px">Due ${escapeHtml(due)} IST</div>
              <div style="font-size:14px;line-height:1.6;color:#363f52;white-space:pre-wrap">${escapeHtml(excerpt)}</div>
              ${resourceUrl ? `<div style="margin-top:10px;font-size:14px"><a href="${escapeHtml(resourceUrl)}" style="color:#2563EB">Open the brief / resources</a></div>` : ""}
            </td></tr>
          </table>
          ${p("Submit a link to your work (for example a GitHub repository) before the deadline. The button below opens the task directly.")}
          ${p(signInHint)}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:8px"><tr><td style="border-radius:10px;background:#2563EB">
            <a href="${cta}" style="display:inline-block;padding:12px 20px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none">View & submit task</a>
          </td></tr></table>
        </td></tr>
        <tr><td style="padding:16px 4px 0;font-size:12px;line-height:1.6;color:#98a2b3">
          You're receiving this because you applied to a role on <a href="${APP_URL}" style="color:#667085">Crew</a> — code-first hiring.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    firstName ? `Hi ${firstName},` : "Hi there,",
    "",
    `The hiring team at ${company} has assigned you a task for ${jobTitle}. Passing it moves you to the interview stage.`,
    "",
    `Task: ${taskTitle}`,
    `Due: ${due} IST`,
    "",
    excerpt,
    resourceUrl ? `\nBrief / resources: ${resourceUrl}` : "",
    "",
    githubLogin ? `Sign in with the GitHub account @${githubLogin} (the one you applied with).` : "Sign in with the same GitHub account you applied with.",
    `View & submit: ${cta}`,
    "",
    "— Crew",
  ].join("\n");

  return { subject, html, text };
}
