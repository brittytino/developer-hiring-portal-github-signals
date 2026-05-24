import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { submitHiringAccessRequest, getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { ShieldCheck, Building, Globe, Linkedin, Mail, CheckCircle, Clock, AlertTriangle, Briefcase, ChevronRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply for Hiring Access | Crew",
  description: "Request verified hiring-team access to post roles and manage applicants.",
  robots: { index: false, follow: false },
};

export default async function HiringAccessPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "hr" || session.user.role === "admin") {
    return (
      <div className="max-w-[1200px] mx-auto pb-12">
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-8 text-center max-w-2xl mx-auto mt-12 border-green-500/20 bg-green-500/5">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6 text-green-500">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)] mb-3">
            Hiring access is active
          </h1>
          <p className="text-[15px] text-[var(--muted-2)] font-medium mb-8">
            Your account already has full permissions to post jobs and manage candidates.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/hr/jobs" className="btn btn-primary h-11 px-6 rounded-xl font-bold shadow-lg shadow-blue-500/20">Manage Jobs</Link>
            <Link href="/hr/dashboard" className="btn btn-ghost h-11 px-6 rounded-xl font-bold border border-[var(--border)]">Hiring Dashboard</Link>
          </div>
        </MotionDiv>
      </div>
    );
  }

  let existing: Awaited<ReturnType<typeof getMyHiringAccessRequest>> = null;
  let loadError: string | null = null;

  try {
    existing = await getMyHiringAccessRequest();
  } catch (err) {
    console.error("[hiring] load request failed", err);
    loadError = "Hiring access setup is still initializing. Please refresh in a moment.";
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-12">
      {/* Header */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] mb-2">
          Apply for Hiring Access
        </h1>
        <p className="text-[15px] text-[var(--muted-2)] font-medium max-w-2xl">
          We manually verify all companies to protect candidate trust and ensure high-quality job postings on the Crew platform.
        </p>
      </MotionDiv>

      {loadError && (
        <MotionDiv initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-[13px] font-bold text-red-500 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {loadError}
        </MotionDiv>
      )}

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Main Column */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-8 space-y-6">
          
          {existing && (
            <div className="panel p-0 overflow-hidden border-blue-500/20 shadow-lg shadow-blue-500/5">
              <div className="bg-gradient-to-r from-blue-500/10 to-transparent p-6 border-b border-[var(--border)]">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[16px] font-bold text-[var(--text)] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-blue-500" />
                    Request Status
                  </h2>
                  <Badge variant={existing.status === "pending" ? "warning" : existing.status === "approved" ? "success" : "danger"} className="capitalize font-bold px-3 py-1 text-[11px]">
                    {existing.status === "pending" ? "Under Review" : existing.status}
                  </Badge>
                </div>
                <p className="text-[13px] text-[var(--text-2)] font-medium">
                  Submitted for <strong className="text-[var(--text)]">{existing.companyName}</strong> on {new Date(existing.createdAt).toLocaleDateString()}.
                </p>
              </div>
              
              {existing.adminNotes && (
                <div className="p-6 bg-[var(--surface-2)] border-b border-[var(--border)]">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                    </div>
                    <div>
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--muted-2)] mb-1">Admin Feedback</p>
                      <p className="text-[14px] text-[var(--text)] font-medium">{existing.adminNotes}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="panel p-0 overflow-hidden">
            <div className="p-6 border-b border-[var(--border)] bg-[var(--surface-2)]">
              <h2 className="text-[18px] font-bold text-[var(--text)]">Company Verification</h2>
              <p className="text-[13px] text-[var(--muted-2)] font-medium mt-1">
                Please provide accurate details. Applications with mismatching emails and websites will be rejected.
              </p>
            </div>

            <form action={submitHiringAccessRequest} className="p-6 space-y-6 bg-[var(--surface)]">
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[13px] font-bold text-[var(--text)] flex items-center gap-2">
                    <Building className="w-4 h-4 text-[var(--muted)]" /> Company Name
                  </label>
                  <input
                    name="companyName"
                    required
                    defaultValue={existing?.companyName ?? ""}
                    placeholder="Acme Inc."
                    className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-bold text-[var(--text)] flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[var(--muted)]" /> Work Email
                  </label>
                  <input
                    name="workEmail"
                    type="email"
                    required
                    defaultValue={existing?.workEmail ?? session.user.email ?? ""}
                    placeholder="you@company.com"
                    className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[13px] font-bold text-[var(--text)] flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[var(--muted)]" /> Company Website
                  </label>
                  <input
                    name="companyWebsite"
                    type="url"
                    defaultValue={existing?.companyWebsite ?? ""}
                    placeholder="https://company.com"
                    className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[13px] font-bold text-[var(--text)] flex items-center gap-2">
                    <Linkedin className="w-4 h-4 text-[var(--muted)]" /> Company LinkedIn
                  </label>
                  <input
                    name="linkedinUrl"
                    type="url"
                    defaultValue={existing?.linkedinUrl ?? ""}
                    placeholder="https://linkedin.com/company/..."
                    className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-bold text-[var(--text)]">Why do you need hiring access?</label>
                <textarea
                  name="reason"
                  required
                  minLength={40}
                  rows={5}
                  defaultValue={existing?.reason ?? ""}
                  placeholder="Share your hiring context, role volume, team details, and why this platform fits your process."
                  className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-[11px] font-medium text-[var(--muted-2)] max-w-sm">
                  By submitting, you confirm that posted jobs will be genuine and candidate data handled responsibly.
                </p>
                <button type="submit" className="btn btn-primary h-11 px-6 rounded-xl font-bold shadow-lg shadow-blue-500/20 whitespace-nowrap w-full sm:w-auto">
                  {existing ? "Update Request" : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </MotionDiv>

        {/* Sidebar */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-4 space-y-6">
          <div className="panel p-6">
            <h3 className="text-[15px] font-bold text-[var(--text)] mb-4">Verification Process</h3>
            
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-blue-500/20 before:via-[var(--border)] before:to-transparent">
              
              <div className="relative flex items-start gap-4">
                <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-[10px] relative z-10 shadow-lg shadow-blue-500/30 border-2 border-[var(--surface)]">1</div>
                <div>
                  <h4 className="text-[13px] font-bold text-[var(--text)]">Submit Details</h4>
                  <p className="text-[12px] font-medium text-[var(--muted-2)] mt-1">Fill out the verification form with official company information.</p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-6 h-6 rounded-full bg-[var(--surface-2)] border-2 border-[var(--border)] flex items-center justify-center text-[var(--text-2)] font-bold text-[10px] relative z-10">2</div>
                <div>
                  <h4 className="text-[13px] font-bold text-[var(--text)]">Admin Review</h4>
                  <p className="text-[12px] font-medium text-[var(--muted-2)] mt-1">Our team manually verifies your company and domain (usually within 24h).</p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-6 h-6 rounded-full bg-[var(--surface-2)] border-2 border-[var(--border)] flex items-center justify-center text-[var(--text-2)] font-bold text-[10px] relative z-10">3</div>
                <div>
                  <h4 className="text-[13px] font-bold text-[var(--text)]">Access Granted</h4>
                  <p className="text-[12px] font-medium text-[var(--muted-2)] mt-1">Your account is upgraded to HR status, allowing you to post jobs.</p>
                </div>
              </div>

            </div>
          </div>

          <div className="panel p-6 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border-indigo-500/10">
            <Briefcase className="w-8 h-8 text-indigo-500 mb-3" />
            <h3 className="text-[15px] font-bold text-[var(--text)] mb-2">Hire differently.</h3>
            <p className="text-[13px] font-medium text-[var(--text-2)] leading-relaxed">
              Crew gives you access to developers who are vetted by their actual code and open-source contributions, rather than keyword-stuffed resumes.
            </p>
            <Link href="/hiring-teams" className="inline-flex items-center gap-1 mt-4 text-[13px] font-bold text-indigo-500 hover:text-indigo-600 transition-colors">
              Read our hiring philosophy <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </MotionDiv>
      </div>
    </div>
  );
}
