import type { CandidateProfile } from "@prisma/client";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { Avatar } from "@/components/ui/avatar";
import { webUrl } from "@/lib/profile-links";
import { skillNames } from "@/lib/scoring";
import { experienceLevelLabel } from "@/lib/utils";

type ShownProfile = Omit<CandidateProfile, "githubToken">;

const REMOTE = { remote: "Remote", hybrid: "Hybrid", onsite: "On site" } as const;

/** Photo, name, what they do, where they are and where else to find them. */
export function ProfileIdentity({ name, image, profile, email, heading }: { name: string | null | undefined; image: string | null | undefined; profile: ShownProfile | null; /** Own profile only. */ email?: string | null; /** Use the name as the page heading. */ heading?: boolean }) {
  const links = [
    ["GitHub", profile?.githubUsername ? `https://github.com/${profile.githubUsername}` : null],
    ["LinkedIn", webUrl(profile?.linkedinUrl)],
    ["Portfolio", webUrl(profile?.portfolioUrl)],
    ["Website", webUrl(profile?.websiteUrl)],
    ["X", webUrl(profile?.twitterUrl)],
  ].filter((l): l is [string, string] => !!l[1]);
  const role = [profile?.primaryRole, profile?.experienceLevel && experienceLevelLabel(profile.experienceLevel)].filter(Boolean).join(", ");
  return (
    <div className="flex items-start gap-4 sm:gap-5">
      <Avatar src={image} name={name} size={76} />
      <div className="min-w-0 flex-1">
        {heading
          ? <h1 className="page-title break-words">{name || "Developer"}</h1>
          : <p className="break-words text-xl font-semibold tracking-tight">{name || "No name yet"}</p>}
        {role && <p className="mt-0.5 text-[var(--text-2)]">{role}</p>}
        {profile?.location && <p className="text-[var(--muted)]">{profile.location}</p>}
        {email && <p className="break-all text-[var(--muted)]">{email}</p>}
        {links.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
            {links.map(([label, href]) => (
              <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" className="link">{label}</a></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Label and value for each detail the person has filled in. */
export function profileFacts(profile: ShownProfile | null) {
  const years = profile?.yearsExperience;
  return [
    ["Availability", profile?.availability],
    ["Wants to work", profile?.remotePreference && REMOTE[profile.remotePreference]],
    ["Experience", years != null ? `${years} ${years === 1 ? "year" : "years"}` : null],
    ["Company or college", profile?.company],
    ["Degree", profile?.degree],
    ["Graduation", profile?.graduationYear],
  ].filter((f): f is [string, string] => !!f[1]);
}

/** Skills as the person listed them, with a level only where one was saved. */
export function SkillTags({ profile }: { profile: Pick<CandidateProfile, "skills" | "skillProficiency"> | null }) {
  const levels = (profile?.skillProficiency && typeof profile.skillProficiency === "object" ? profile.skillProficiency : {}) as Record<string, string>;
  return (
    <ul className="flex flex-wrap gap-2">
      {skillNames(profile?.skills).map((s) => (
        <li key={s} className="tag text-sm">{s}{levels[s] && <span className="ml-1.5 font-normal text-[var(--muted)]">{levels[s]}</span>}</li>
      ))}
    </ul>
  );
}

/** Wrap in Suspense: it waits on GitHub. */
export async function Contributions({ username, emptyText }: { username: string; /** Shown when GitHub has nothing to give. */ emptyText?: string }) {
  const { days, exact } = await fetchContributionYear(username);
  if (days.length === 0) return emptyText ? <p className="mt-2 text-[var(--muted)]">{emptyText}</p> : null;
  const streak = contributionStreak(days);
  return (
    <div className="mt-4">
      <ContributionGrid days={days} exact={exact} />
      <p className="mt-2.5 text-sm text-[var(--muted)]">{streak > 1 ? `${streak} days in a row` : "Last six months of contributions"}</p>
    </div>
  );
}
