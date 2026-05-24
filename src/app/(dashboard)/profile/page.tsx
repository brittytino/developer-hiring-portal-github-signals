import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { updateProfile, updateSkills } from "@/actions/update-profile";
import { updateAccountEmail } from "@/actions/update-account";
import { SyncGitHubButton } from "@/components/profile/SyncGitHubButton";
import { ResumeUploadCard } from "@/components/profile/ResumeUploadCard";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { User, Code2, Briefcase, Globe, Star, GitBranch, Users, MapPin, Calendar, CheckCircle } from "lucide-react";
import type { Metadata } from "next";
import { calculateProfileCompletion } from "@/lib/profile";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit Profile | Crew" };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  const { score: completionScore } = calculateProfileCompletion({
    ...profile,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  });

  const skills = Array.isArray(profile?.skills)
    ? (profile.skills as string[]).join(", ")
    : "";

  const hasGitHub = !!profile?.githubUsername;
  const hasGitHubStats = hasGitHub && (profile?.repoCount != null || profile?.stars != null);

  return (
    <div className="space-y-8 pb-12 max-w-[1200px] mx-auto">
      {params.next && (
        <MotionDiv initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="panel p-5 bg-blue-500/10 border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[14px] font-bold text-blue-500 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Finish your profile to apply
            </p>
            <p className="text-[13px] mt-1 font-medium text-[var(--text-2)]">
              Complete the required fields and return to the job when you're ready.
            </p>
          </div>
          <a href={params.next} className="btn btn-primary h-10 px-5 text-[12px] font-bold rounded-xl shadow-lg shadow-blue-500/20 whitespace-nowrap">
            Back to Job
          </a>
        </MotionDiv>
      )}

      {/* Header Profile Card */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-0 overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/5 opacity-50" />
        
        <div className="p-8 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="relative">
              {session.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={session.user.image}
                  alt={session.user.name ?? "Profile"}
                  className="h-20 w-20 rounded-2xl object-cover border-4 border-[var(--surface)] shadow-xl"
                />
              ) : (
                <div className="h-20 w-20 rounded-2xl flex items-center justify-center text-2xl font-bold bg-blue-500/20 text-blue-500 border-4 border-[var(--surface)] shadow-xl">
                  {session.user.name?.[0] ?? "C"}
                </div>
              )}
              {completionScore >= 80 && (
                <div className="absolute -bottom-2 -right-2 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg border-2 border-[var(--surface)] shadow-sm">
                  PRO
                </div>
              )}
            </div>
            
            <div>
              <h1 className="text-2xl font-black text-[var(--text)] tracking-tight">
                {session.user.name ?? "Your profile"}
              </h1>
              <p className="text-[14px] font-semibold text-[var(--muted-2)] mt-1 flex items-center gap-2">
                {profile?.primaryRole ?? "Developer"}
              </p>
              {profile?.location && (
                <p className="text-[12px] font-medium text-[var(--muted)] flex items-center gap-1.5 mt-2">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex flex-col gap-4 md:items-end">
            <SyncGitHubButton />
            <div className="text-left md:text-right w-full max-w-[200px]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Profile Strength</span>
                <span className={cn("text-[13px] font-bold", completionScore >= 80 ? "text-green-500" : "text-blue-500")}>
                  {completionScore}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-1000", completionScore >= 80 ? "bg-green-500" : "bg-blue-500")}
                  style={{ width: `${completionScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </MotionDiv>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          {/* Identity */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Section icon={User} title="Identity & Basic Info">
              {!session.user.email && (
                <form action={updateAccountEmail} className="mb-8 p-5 rounded-xl border border-yellow-500/30 bg-yellow-500/5">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                    <div className="flex-1">
                      <label className="text-[13px] font-bold text-[var(--text)] block mb-1">Contact Email</label>
                      <p className="text-[12px] text-[var(--muted-2)] font-medium mb-3">
                        GitHub didn't provide an email. Add one to apply to jobs.
                      </p>
                      <input
                        type="email"
                        name="email"
                        required
                        placeholder="you@example.com"
                        className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      />
                    </div>
                    <SubmitButton label="Save Email" />
                  </div>
                </form>
              )}
              
              <form action={updateProfile} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[13px] font-bold text-[var(--text)] block mb-2">GitHub Username</label>
                    <input
                      type="text"
                      value={profile?.githubUsername ?? ""}
                      readOnly
                      className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[14px] text-[var(--muted-2)] cursor-not-allowed"
                    />
                    <p className="text-[11px] font-medium mt-1 text-[var(--muted)]">Linked from GitHub login.</p>
                  </div>
                  <Field name="location" label="Location" defaultValue={profile?.location ?? ""} placeholder="San Francisco, CA" />
                  <Field name="timezone" label="Timezone" defaultValue={profile?.timezone ?? ""} placeholder="America/New_York" />
                  <Field name="primaryRole" label="Primary Role" defaultValue={profile?.primaryRole ?? ""} placeholder="Full-stack Engineer" />
                  
                  <SelectField
                    name="experienceLevel"
                    label="Experience Level"
                    defaultValue={profile?.experienceLevel ?? ""}
                    options={[
                      { value: "", label: "Select level" },
                      { value: "junior", label: "Junior (0–2 yrs)" },
                      { value: "mid", label: "Mid-Level (2–5 yrs)" },
                      { value: "senior", label: "Senior (5–8 yrs)" },
                      { value: "staff", label: "Staff (8–12 yrs)" },
                      { value: "principal", label: "Principal (12+ yrs)" },
                    ]}
                  />
                  <Field name="yearsExperience" label="Years of Experience" type="number" defaultValue={String(profile?.yearsExperience ?? "")} placeholder="5" />
                </div>

                <label className="flex items-center gap-3 cursor-pointer w-fit p-3 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-2)] transition-colors">
                  <input
                    type="checkbox"
                    name="isOpenSource"
                    value="true"
                    defaultChecked={profile?.isOpenSource}
                    className="w-5 h-5 rounded border-[var(--border)] text-blue-500 focus:ring-blue-500"
                  />
                  <span className="text-[13px] font-bold text-[var(--text)]">I am an Open Source Contributor</span>
                </label>

                <div className="pt-2">
                  <SubmitButton label="Save Identity" />
                </div>
              </form>
            </Section>
          </MotionDiv>

          {/* Work Preferences */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Section icon={Briefcase} title="Work Preferences">
              <form action={updateProfile} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <SelectField
                    name="remotePreference"
                    label="Remote Preference"
                    defaultValue={profile?.remotePreference ?? ""}
                    options={[
                      { value: "", label: "Select preference" },
                      { value: "remote", label: "Remote" },
                      { value: "hybrid", label: "Hybrid" },
                      { value: "onsite", label: "On-site" },
                    ]}
                  />
                  <Field name="availability" label="Availability" defaultValue={profile?.availability ?? ""} placeholder="Available immediately" />
                  <Field name="hourlyRate" label="Hourly Rate (USD)" type="number" defaultValue={String(profile?.hourlyRate ?? "")} placeholder="150" />
                  <Field name="monthlySalary" label="Expected Monthly (USD)" type="number" defaultValue={String(profile?.monthlySalary ?? "")} placeholder="8000" />
                </div>
                <div className="pt-2">
                  <SubmitButton label="Save Preferences" />
                </div>
              </form>
            </Section>
          </MotionDiv>

          {/* Portfolio & Links */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Section icon={Globe} title="Portfolio & Links">
              <form action={updateProfile} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <Field name="portfolioUrl" label="Portfolio URL" defaultValue={profile?.portfolioUrl ?? ""} placeholder="https://yourportfolio.dev" />
                  <Field name="websiteUrl" label="Personal Website" defaultValue={profile?.websiteUrl ?? ""} placeholder="https://yoursite.com" />
                  <Field name="linkedinUrl" label="LinkedIn" defaultValue={profile?.linkedinUrl ?? ""} placeholder="https://linkedin.com/in/..." />
                  <Field name="twitterUrl" label="Twitter / X" defaultValue={profile?.twitterUrl ?? ""} placeholder="https://twitter.com/..." />
                </div>
                <div className="pt-2">
                  <SubmitButton label="Save Links" />
                </div>
              </form>
            </Section>
          </MotionDiv>

          {/* Skills */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Section icon={Code2} title="Skills & Tech Stack">
              <form action={updateSkills} className="space-y-6">
                <div>
                  <label className="text-[13px] font-bold text-[var(--text)] block mb-2">Skills (comma-separated, max 30)</label>
                  <textarea
                    name="skills"
                    defaultValue={skills}
                    rows={4}
                    placeholder="TypeScript, React, Node.js, PostgreSQL, Docker, Go..."
                    className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                  />
                </div>
                {skills && (
                  <div className="flex flex-wrap gap-2 p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                    {skills.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (
                      <span key={s} className="px-3 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[12px] font-bold text-[var(--text)] shadow-sm">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-2">
                  <SubmitButton label="Save Skills" />
                </div>
              </form>
            </Section>
          </MotionDiv>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="panel p-0 overflow-hidden border-indigo-500/20 shadow-lg shadow-indigo-500/5">
              <div className="bg-gradient-to-r from-indigo-500/10 to-transparent p-5 border-b border-[var(--border)]">
                <h3 className="text-[14px] font-bold text-[var(--text)] flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-indigo-500" /> GitHub Snapshot
                </h3>
              </div>
              
              <div className="p-5 space-y-4">
                {hasGitHubStats ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
                        <GitBranch className="w-5 h-5 text-indigo-500" />
                      </div>
                      <div>
                        <span className="text-[14px] font-bold text-[var(--text)]">@{profile?.githubUsername}</span>
                        <p className="text-[12px] font-medium text-[var(--muted-2)]">Linked Account</p>
                      </div>
                    </div>
                    
                    {profile?.bio && (
                      <p className="text-[13px] italic text-[var(--muted)] border-l-2 border-indigo-500/30 pl-3">{profile.bio}</p>
                    )}
                    
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      {profile?.stars != null && (
                        <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col">
                          <Star className="w-4 h-4 text-yellow-500 mb-2" />
                          <span className="text-[16px] font-black">{profile.stars.toLocaleString()}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Stars</span>
                        </div>
                      )}
                      {profile?.repoCount != null && (
                        <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col">
                          <GitBranch className="w-4 h-4 text-blue-500 mb-2" />
                          <span className="text-[16px] font-black">{profile.repoCount}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Repos</span>
                        </div>
                      )}
                      {profile?.followers != null && (
                        <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col">
                          <Users className="w-4 h-4 text-purple-500 mb-2" />
                          <span className="text-[16px] font-black">{profile.followers}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Followers</span>
                        </div>
                      )}
                      {profile?.githubCreatedAt && (
                        <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col">
                          <Calendar className="w-4 h-4 text-green-500 mb-2" />
                          <span className="text-[16px] font-black">{new Date(profile.githubCreatedAt).getFullYear()}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Joined</span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-[13px] font-medium text-[var(--muted-2)] mb-3">Sync your GitHub to show your open-source impact.</p>
                    <SyncGitHubButton />
                  </div>
                )}
              </div>
            </div>
          </MotionDiv>

          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="panel p-6">
              <h3 className="text-[14px] font-bold text-[var(--text)] flex items-center gap-2 mb-4">
                <Briefcase className="w-4 h-4 text-blue-500" /> Resume Document
              </h3>
              
              <div className="space-y-4">
                <ResumeUploadCard resumeUrl={profile?.resumeUrl ?? null} />
                
                {profile?.resumeUrl && (
                  <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between">
                    <div>
                      <p className="text-[12px] font-bold text-[var(--text)]">Current Resume</p>
                      <p className="text-[11px] font-medium text-[var(--muted-2)]">PDF Format</p>
                    </div>
                    <ResumeViewerDialog
                      resumeUrl={profile.resumeUrl}
                      triggerLabel="View PDF"
                      buttonClassName="h-8 px-3 text-[11px] font-bold bg-white text-black dark:bg-zinc-800 dark:text-white rounded-lg border border-transparent shadow-sm hover:opacity-90"
                    />
                  </div>
                )}
              </div>
            </div>
          </MotionDiv>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel p-0 overflow-hidden shadow-sm">
      <div className="p-6 border-b border-[var(--border)] bg-[var(--surface-2)]">
        <h2 className="flex items-center gap-2 text-[16px] font-bold text-[var(--text)]">
          <Icon className="w-4 h-4 text-blue-500" />
          {title}
        </h2>
      </div>
      <div className="p-6 bg-[var(--surface)]">
        {children}
      </div>
    </div>
  );
}

function Field({
  name,
  label,
  defaultValue,
  placeholder,
  type = "text",
}: {
  name: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="text-[13px] font-bold text-[var(--text)] block mb-2">{label}</label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
      />
    </div>
  );
}

function SelectField({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="text-[13px] font-bold text-[var(--text)] block mb-2">{label}</label>
      <select name={name} defaultValue={defaultValue} className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[14px] text-[var(--text)] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all cursor-pointer appearance-none">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  return (
    <button type="submit" className="btn btn-primary h-11 px-6 rounded-xl text-[13px] font-bold shadow-lg shadow-blue-500/20">
      {label}
    </button>
  );
}

