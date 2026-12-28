import type { ReactNode } from "react";
import { ArrowUpRight, Briefcase, Mail, MapPin } from "lucide-react";
import type { CandidateProfile } from "@prisma/client";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { Pip, type PipPose } from "@/components/art/pip";
import { Scene, type SceneMood } from "@/components/art/scene";
import { Avatar } from "@/components/ui/avatar";
import { languageColor, ShareBar } from "@/components/ui/charts";
import { webUrl } from "@/lib/profile-links";
import { skillNames } from "@/lib/scoring";
import { experienceLevelLabel } from "@/lib/utils";

type ShownProfile = Omit<CandidateProfile, "githubToken">;

const REMOTE = { remote: "Remote", hybrid: "Hybrid", onsite: "On site" } as const;

/** Opens a profile: an illustrated cover, the photo over its edge, then who they are and where else to find them. */
export function ProfileHeader({ name, image, profile, email, mood = "day", pose = "point", actions }: {
  name: string | null | undefined; image: string | null | undefined; profile: ShownProfile | null; /** Own profile only. */ email?: string | null;
  mood?: SceneMood; pose?: PipPose; actions?: ReactNode;
}) {
  const links = [
    ["GitHub", profile?.githubUsername ? `https://github.com/${profile.githubUsername}` : null],
    ["LinkedIn", webUrl(profile?.linkedinUrl)],
    ["Portfolio", webUrl(profile?.portfolioUrl)],
    ["Website", webUrl(profile?.websiteUrl)],
    ["X", webUrl(profile?.twitterUrl)],
  ].filter((l): l is [string, string] => !!l[1]);
  const role = [profile?.primaryRole, profile?.experienceLevel && experienceLevelLabel(profile.experienceLevel)].filter(Boolean).join(", ");
  const facts = [
    { icon: MapPin, text: profile?.location }, { icon: Briefcase, text: profile?.availability && profile.availability.charAt(0) + profile.availability.slice(1).toLowerCase() }, { icon: Mail, text: email },
  ].filter((f) => f.text);
  return (
    <header className="panel mb-6 overflow-hidden rounded-[26px]! sm:rounded-[30px]!">
      <div className="relative isolate h-[128px] overflow-hidden sm:h-[176px]">
        <Scene mood={mood} className="-z-10" />
        <Pip pose={pose} size={undefined} className="absolute -bottom-3 right-2 w-[116px] sm:-bottom-4 sm:right-[6%] sm:w-[172px]" />
      </div>
      <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
        <span className="relative -mt-12 inline-flex rounded-full border-[5px] border-[var(--surface)] bg-[var(--surface)] sm:-mt-16">
          <Avatar src={image} name={name} size={108} className="border-0" />
        </span>
        <h1 className="display mt-3 break-words text-[2rem] sm:text-[2.75rem]">{name || "No name yet"}</h1>
        {role && <p className="mt-1.5 text-lg font-semibold text-[var(--text-2)]">{role}</p>}
        {facts.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[var(--text-2)]">
            {facts.map(({ icon: Icon, text }) => <li key={text} className="flex min-w-0 items-center gap-1.5"><Icon className="h-4 w-4 shrink-0 text-[var(--muted-2)]" strokeWidth={2.2} /><span className="min-w-0 [overflow-wrap:anywhere]">{text}</span></li>)}
          </ul>
        )}
        {profile?.bio && <p className="mt-4 max-w-[68ch] whitespace-pre-line break-words text-base leading-relaxed text-[var(--text-2)]">{profile.bio}</p>}
        {links.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {links.map(([label, href]) => (
              <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" className="chip font-semibold">{label}<ArrowUpRight className="h-4 w-4 text-[var(--muted-2)]" /></a></li>
            ))}
          </ul>
        )}
        {/* Under the text on phones, in the corner beside the photo on wider screens. */}
        {actions && <div className="mt-5 flex flex-wrap gap-2 sm:absolute sm:right-8 sm:top-4 sm:mt-0">{actions}</div>}
      </div>
    </header>
  );
}

/** Up to five languages by how much of the person's code is in each. */
export function LanguageShare({ profile }: { profile: Pick<CandidateProfile, "languageBreakdown" | "topLanguages"> | null }) {
  const shares = Object.entries((profile?.languageBreakdown ?? {}) as Record<string, number>).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (shares.length) return <ShareBar data={shares.map(([label, value]) => ({ label, value: Number(value), color: languageColor(label) }))} />;
  if (!profile?.topLanguages.length) return null;
  return <ul className="flex flex-wrap gap-2">{profile.topLanguages.map((l) => <li key={l} className="tag text-sm">{l}</li>)}</ul>;
}
export const hasLanguages = (profile: Pick<CandidateProfile, "languageBreakdown" | "topLanguages"> | null) =>
  !!profile?.topLanguages.length || Object.values((profile?.languageBreakdown ?? {}) as Record<string, number>).some((n) => Number(n) > 0);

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
        <li key={s} className="tag tone-blue rounded-[10px]! px-3 py-1.5 text-[0.9375rem] font-semibold">{s}{levels[s] && <span className="ml-1.5 font-medium opacity-80">{levels[s]}</span>}</li>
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
