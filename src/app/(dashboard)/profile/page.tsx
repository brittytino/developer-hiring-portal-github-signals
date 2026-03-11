import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { updateProfile, updateSkills } from "@/actions/update-profile";
import { refreshGitHubStats } from "@/actions/upload-resume";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, User, Code2, Briefcase, Globe } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit Profile" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Admin and HR don't have candidate profiles
  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  const skills = Array.isArray(profile?.skills)
    ? (profile.skills as string[]).join(", ")
    : "";

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Edit <span className="gradient-text">Profile</span>
          </h1>
          <p className="mt-1 text-gray-400 text-sm">
            Keep your profile up to date to attract the right opportunities.
          </p>
        </div>

        {/* Refresh GitHub stats */}
        <form action={refreshGitHubStats}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.08] bg-[#111827] text-sm text-gray-300 hover:text-white hover:border-[#2563EB]/40 transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            Sync GitHub
          </button>
        </form>
      </div>

      {/* Identity */}
      <Section icon={User} title="Identity">
        <form action={updateProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field
              name="githubUsername"
              label="GitHub Username"
              defaultValue={profile?.githubUsername ?? ""}
              placeholder="your-username"
            />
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
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <SelectField
              name="experienceLevel"
              label="Experience Level"
              defaultValue={profile?.experienceLevel ?? ""}
              options={[
                { value: "", label: "Select level" },
                { value: "junior", label: "Junior" },
                { value: "mid", label: "Mid-Level" },
                { value: "senior", label: "Senior" },
                { value: "staff", label: "Staff" },
                { value: "principal", label: "Principal" },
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

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isOpenSource"
              name="isOpenSource"
              value="true"
              defaultChecked={profile?.isOpenSource}
              className="h-4 w-4 rounded border-gray-600 bg-[#111827] accent-[#2563EB]"
            />
            <label htmlFor="isOpenSource" className="text-sm text-gray-300">
              Open Source Contributor
            </label>
          </div>

          <SubmitButton label="Save Identity" />
        </form>
      </Section>

      {/* Dev / Work Preferences */}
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

      {/* Portfolio / Links */}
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
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Skills (comma-separated)
            </label>
            <textarea
              name="skills"
              defaultValue={skills}
              rows={3}
              placeholder="TypeScript, React, Node.js, PostgreSQL, Docker, Go..."
              className="w-full rounded-lg bg-[#0B0F1A] border border-white/[0.08] text-white placeholder-gray-600 text-sm px-4 py-3 focus:outline-none focus:border-[#2563EB]/60 focus:ring-2 focus:ring-[#2563EB]/20 resize-none transition-all"
            />
          </div>

          {/* Preview */}
          {skills && (
            <div className="flex flex-wrap gap-1.5">
              {skills
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s) => (
                  <Badge key={s} variant="default">{s}</Badge>
                ))}
            </div>
          )}

          <SubmitButton label="Save Skills" />
        </form>
      </Section>

      {/* Resume upload */}
      <Section icon={Briefcase} title="Resume">
        <form
          action="/api/upload-resume"
          method="POST"
          encType="multipart/form-data"
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Upload Resume (PDF, PNG, JPG — max 5MB)
            </label>
            <input
              type="file"
              name="resume"
              accept=".pdf,.png,.jpg,.jpeg"
              className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#2563EB]/10 file:text-[#60A5FA] file:font-medium hover:file:bg-[#2563EB]/20 file:transition-colors cursor-pointer"
            />
          </div>
          {profile?.resumeUrl && (
            <p className="text-xs text-green-400">
              ✓ Resume uploaded —{" "}
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-green-300"
              >
                View current
              </a>
            </p>
          )}
          <SubmitButton label="Upload Resume" />
        </form>
      </Section>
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
    <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-white mb-5">
        <Icon className="h-4 w-4 text-[#60A5FA]" />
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
      <label className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full h-10 px-3 rounded-lg bg-[#0B0F1A] border border-white/[0.08] text-white placeholder-gray-600 text-sm focus:outline-none focus:border-[#2563EB]/60 focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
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
      <label className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
      </label>
      <select
        name={name}
        defaultValue={defaultValue}
        className="w-full h-10 px-3 rounded-lg bg-[#0B0F1A] border border-white/[0.08] text-white text-sm focus:outline-none focus:border-[#2563EB]/60 cursor-pointer transition-all"
      >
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
    <button
      type="submit"
      className="h-10 px-5 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
    >
      {label}
    </button>
  );
}
