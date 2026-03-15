import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { updateProfile, updateSkills } from "@/actions/update-profile";
import { updateAccountEmail } from "@/actions/update-account";
import { SyncGitHubButton } from "@/components/profile/SyncGitHubButton";
import { User, Code2, Briefcase, Globe, Star, GitBranch, Users, MapPin, Calendar } from "lucide-react";
import type { Metadata } from "next";
import { calculateProfileCompletion } from "@/lib/profile";

export const metadata: Metadata = { title: "Edit Profile" };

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
    <div className="space-y-6 fade-in">
      {params.next && (
        <div
          className="rounded-xl px-5 py-4 flex items-center justify-between gap-4"
          style={{ background: "rgba(37,99,235,0.08)", border: "1px solid rgba(37,99,235,0.2)" }}
        >
          <div>
            <p className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>
              Finish your profile to apply
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: "var(--muted-2)" }}>
              Complete the required fields and return to the job when you&rsquo;re ready.
            </p>
          </div>
          <a href={params.next} className="btn btn-ghost btn-sm">
            Back to job
          </a>
        </div>
      )}
      {/* Header */}
      <div className="panel p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {session.user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.user.image}
                alt={session.user.name ?? "Profile"}
                className="h-14 w-14 rounded-2xl object-cover"
                style={{ boxShadow: "0 0 0 2px var(--blue), 0 0 0 6px var(--blue-dim)" }}
              />
            ) : (
              <div
                className="h-14 w-14 rounded-2xl flex items-center justify-center text-lg font-semibold"
                style={{ background: "var(--blue-dim)", color: "var(--blue)" }}
              >
                {session.user.name?.[0] ?? "C"}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-black" style={{ color: "var(--text)" }}>
                {session.user.name ?? "Your profile"}
              </h1>
              <p className="text-sm" style={{ color: "var(--muted-2)" }}>
                {profile?.primaryRole ?? "Developer"}
              </p>
              {profile?.location && (
                <p className="text-xs flex items-center gap-1.5 mt-1" style={{ color: "var(--muted)" }}>
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <SyncGitHubButton />
            <div className="text-right">
              <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
                Completion
              </p>
              <p className="text-lg font-bold" style={{ color: "var(--text)" }}>{completionScore}%</p>
            </div>
          </div>
        </div>
        <div className="mt-5 h-2 w-full rounded-full" style={{ background: "var(--surface-2)" }}>
          <div
            className="h-2 rounded-full"
            style={{
              width: `${completionScore}%`,
              background: completionScore >= 80 ? "var(--green)" : "var(--blue)",
            }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">

      {/* Identity */}
      <Section icon={User} title="Identity">
        {!session.user.email && (
          <form action={updateAccountEmail} className="space-y-3 mb-6">
            <div>
              <label className="label">Contact Email</label>
              <input
                type="email"
                name="email"
                required
                placeholder="you@example.com"
                className="field"
              />
              <p className="text-[11px] mt-1" style={{ color: "var(--muted)" }}>
                GitHub didn&rsquo;t provide an email. Add one to apply to jobs.
              </p>
            </div>
            <SubmitButton label="Save Email" />
          </form>
        )}
        <form action={updateProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">GitHub Username</label>
              <input
                type="text"
                value={profile?.githubUsername ?? ""}
                readOnly
                className="field"
                style={{ background: "var(--surface-2)", color: "var(--muted-2)" }}
              />
              <p className="text-[11px] mt-1" style={{ color: "var(--muted)" }}>
                Linked from GitHub login and cannot be edited.
              </p>
            </div>
            <Field
              name="location"
              label="Location"
              defaultValue={profile?.location ?? ""}
              placeholder="San Francisco, CA"
            />
            <Field
              name="timezone"
              label="Timezone"
              defaultValue={profile?.timezone ?? ""}
              placeholder="America/New_York"
            />
            <Field
              name="primaryRole"
              label="Primary Role"
              defaultValue={profile?.primaryRole ?? ""}
              placeholder="Full-stack Engineer"
            />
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
            <Field
              name="yearsExperience"
              label="Years of Experience"
              type="number"
              defaultValue={String(profile?.yearsExperience ?? "")}
              placeholder="5"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer w-fit">
            <input
              type="checkbox"
              id="isOpenSource"
              name="isOpenSource"
              value="true"
              defaultChecked={profile?.isOpenSource}
              className="h-4 w-4 rounded"
              style={{ accentColor: "var(--blue)" }}
            />
            <span className="text-[13px]" style={{ color: "var(--text-2)" }}>
              Open Source Contributor
            </span>
          </label>

          <SubmitButton label="Save Identity" />
        </form>
      </Section>

      {/* Work Preferences */}
      <Section icon={Briefcase} title="Work Preferences">
        <form action={updateProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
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
            <Field
              name="availability"
              label="Availability"
              defaultValue={profile?.availability ?? ""}
              placeholder="Available immediately"
            />
            <Field
              name="hourlyRate"
              label="Hourly Rate (USD)"
              type="number"
              defaultValue={String(profile?.hourlyRate ?? "")}
              placeholder="150"
            />
            <Field
              name="monthlySalary"
              label="Expected Monthly (USD)"
              type="number"
              defaultValue={String(profile?.monthlySalary ?? "")}
              placeholder="8000"
            />
          </div>
          <SubmitButton label="Save Preferences" />
        </form>
      </Section>

      {/* Portfolio & Links */}
      <Section icon={Globe} title="Portfolio & Links">
        <form action={updateProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field
              name="portfolioUrl"
              label="Portfolio URL"
              defaultValue={profile?.portfolioUrl ?? ""}
              placeholder="https://yourportfolio.dev"
            />
            <Field
              name="websiteUrl"
              label="Personal Website"
              defaultValue={profile?.websiteUrl ?? ""}
              placeholder="https://yoursite.com"
            />
            <Field
              name="linkedinUrl"
              label="LinkedIn"
              defaultValue={profile?.linkedinUrl ?? ""}
              placeholder="https://linkedin.com/in/..."
            />
            <Field
              name="twitterUrl"
              label="Twitter / X"
              defaultValue={profile?.twitterUrl ?? ""}
              placeholder="https://twitter.com/..."
            />
          </div>
          <SubmitButton label="Save Links" />
        </form>
      </Section>

      {/* Skills */}
      <Section icon={Code2} title="Skills">
        <form action={updateSkills} className="space-y-4">
          <div>
            <label className="label">Skills (comma-separated, max 30)</label>
            <textarea
              name="skills"
              defaultValue={skills}
              rows={3}
              placeholder="TypeScript, React, Node.js, PostgreSQL, Docker, Go..."
              className="field-area"
            />
          </div>
          {skills && (
            <div className="flex flex-wrap gap-1.5">
              {skills
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s) => (
                  <span key={s} className="stat-chip">{s}</span>
                ))}
            </div>
          )}
          <SubmitButton label="Save Skills" />
        </form>
      </Section>

      {/* Resume */}
      <Section icon={Briefcase} title="Resume">
        <form
          action="/api/upload-resume"
          method="POST"
          encType="multipart/form-data"
          className="space-y-4"
        >
          <div className="rounded-xl border p-4" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <label className="label">Upload Resume</label>
            <p className="text-[12px]" style={{ color: "var(--muted)" }}>
              PDF only · Max 5 MB
            </p>
            <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
              <input
                type="file"
                name="resume"
                accept=".pdf,application/pdf"
                className="block w-full text-[13px] cursor-pointer"
                style={{ color: "var(--muted-2)" }}
              />
            </div>
          </div>
          {profile?.resumeUrl && (
            <div className="rounded-lg border px-3 py-2 text-[12px] flex items-center justify-between" style={{ borderColor: "rgba(34,197,94,0.3)", color: "var(--green)" }}>
              <span>✓ Resume uploaded</span>
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
                style={{ color: "var(--green)" }}
              >
                View current
              </a>
            </div>
          )}
          <SubmitButton label={profile?.resumeUrl ? "Replace Resume" : "Upload Resume"} />
        </form>
      </Section>
        </div>

        <div className="space-y-6">
          {hasGitHubStats && (
            <div
              className="rounded-xl p-5"
              style={{
                background: "var(--blue-dim)",
                border: "1px solid rgba(37,99,235,0.2)",
              }}
            >
              <h3 className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
                GitHub Snapshot
              </h3>
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2" style={{ color: "var(--text)" }}>
                  <Code2 className="h-4 w-4" style={{ color: "var(--blue-light)" }} />
                  <span className="text-sm font-semibold">@{profile?.githubUsername}</span>
                </div>
                {profile?.bio && (
                  <p className="text-xs" style={{ color: "var(--muted-2)" }}>{profile.bio}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {profile?.stars != null && (
                    <span className="stat-chip">
                      <Star className="h-3 w-3" />
                      {profile.stars.toLocaleString()} stars
                    </span>
                  )}
                  {profile?.repoCount != null && (
                    <span className="stat-chip">
                      <GitBranch className="h-3 w-3" />
                      {profile.repoCount} repos
                    </span>
                  )}
                  {profile?.followers != null && (
                    <span className="stat-chip">
                      <Users className="h-3 w-3" />
                      {profile.followers} followers
                    </span>
                  )}
                  {profile?.githubCreatedAt && (
                    <span className="stat-chip">
                      <Calendar className="h-3 w-3" />
                      Since {new Date(profile.githubCreatedAt).getFullYear()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="panel p-5">
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
              Resume status
            </h3>
            <p className="mt-3 text-sm" style={{ color: "var(--text)" }}>
              {profile?.resumeUrl ? "Resume uploaded" : "No resume uploaded"}
            </p>
            {profile?.resumeUrl && (
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex text-xs font-semibold underline"
                style={{ color: "var(--blue)" }}
              >
                View resume
              </a>
            )}
          </div>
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
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel p-6 sm:p-7">
      <h2
        className="flex items-center gap-2 text-[15px] font-bold mb-4"
        style={{ color: "var(--text)" }}
      >
        <Icon className="h-4 w-4" style={{ color: "var(--blue-light)" }} />
        {title}
      </h2>
      {children}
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
      <label className="label">{label}</label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="field"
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
      <label className="label">{label}</label>
      <select name={name} defaultValue={defaultValue} className="field cursor-pointer">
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
    <button type="submit" className="btn btn-primary">
      {label}
    </button>
  );
}

