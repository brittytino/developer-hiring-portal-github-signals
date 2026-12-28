import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, LockKeyhole, Users } from "lucide-react";
import { auth, signIn } from "@/lib/auth";
import { GithubSubmit } from "@/components/marketing/github-submit";
import { SceneGround } from "@/components/marketing/scene-ground";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

export const metadata: Metadata = {
  title: "Sign in | Crew",
  description:
    "Sign in to Crew with your GitHub account. Your public work becomes the start of your profile.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string; reason?: string; next?: string; username?: string | string[] }>;
}

const FACTS: { icon: typeof Eye; tone: Tone; title: string; text: string }[] = [
  { icon: Eye, tone: "mint", title: "What Crew can read", text: "Your GitHub profile, your email address and your public activity." },
  { icon: LockKeyhole, tone: "coral", title: "What it can't do", text: "Open your private repos, or post, push or change anything on GitHub." },
  { icon: Users, tone: "violet", title: "If you're hiring", text: "Sign in the same way, then ask for hiring access from your account." },
];

export default async function LoginPage({
  searchParams,
}: LoginPageProps) {
  const [session, params] = await Promise.all([auth(), searchParams]);

  if (session?.user) {
    redirect("/");
  }

  const errorMap: Record<string, string> = {
    unauthorized: "You don't have permission to access that page.",
    OAuthSignin: "Could not sign in with GitHub. Please try again.",
    OAuthCallback: "OAuth callback error. Please try again.",
    Configuration: "GitHub sign-in failed on the server. Please try again.",
    AccessDenied: "Access was denied. Please grant the requested permissions on GitHub.",
    Verification: "Verification token expired or invalid. Please sign in again.",
    Default: "Something went wrong. Please try again.",
  };

  const codeAlreadyUsed = params.reason?.includes("bad_verification_code") ?? false;
  const errorMessage = !params.error
    ? null
    : codeAlreadyUsed
      ? "That sign-in was already used or took too long. Please continue with GitHub again."
      : errorMap[params.error] ?? errorMap.Default;

  const redirectTo =
    params.next &&
    params.next.startsWith("/") &&
    !params.next.startsWith("//")
      ? params.next
      : "/";

  // Typed on the landing page. GitHub uses it to suggest the right account; it proves nothing.
  const username = typeof params.username === "string" && /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(params.username) ? params.username : null;

  return (
    <div className="-mt-[calc(76px+env(safe-area-inset-top,0px))] grid min-h-dvh lg:grid-cols-2">
      <div className="relative isolate h-[340px] overflow-hidden text-white sm:h-[400px] lg:order-2 lg:h-auto">
        <SceneGround mood="day" pose="wave" className="lg:left-[-130%]" />
        <p className="display hidden px-14 pt-36 text-[3.5rem] leading-[0.98] xl:text-[4.25rem] lg:block">Bring the work you&apos;ve already done.</p>
      </div>

      <div className="relative z-10 -mt-7 rounded-t-[28px] bg-[var(--bg)] px-5 pb-[calc(32px+var(--tabbar))] pt-8 sm:pt-12 lg:mt-0 lg:flex lg:items-center lg:rounded-none lg:pb-14 lg:pt-28">
        <div className="mx-auto w-full max-w-[27rem]">
          <h1 className="display text-[2.75rem] leading-[1] sm:text-[3.5rem]">{username ? <>Hi, <span className="[overflow-wrap:anywhere]">{username}</span></> : "Sign in to Crew"}</h1>
          <p className="mt-3 text-lg text-[var(--text-2)]">
            {redirectTo === "/"
              ? "Use your GitHub account. If you're new, this also creates your profile."
              : "Use your GitHub account, and we'll take you back to where you were."}
          </p>

          {errorMessage && (
            <div role="alert" className="tone-coral mt-6 rounded-[20px] p-4 sm:p-5">
              <p className="font-bold">{errorMessage}</p>
              {params.reason && !codeAlreadyUsed && <p className="mt-1 break-words font-mono text-[13px] text-[var(--text-2)]">{params.reason}</p>}
              <p className="mt-2 text-[var(--text-2)]">
                Still stuck? <Link href="/help#signing-in" className="link">Read about sign-in problems</Link>
              </p>
            </div>
          )}

          <form
            className="mt-7"
            action={async () => {
              "use server";
              await signIn("github", { redirectTo }, username ? { login: username } : undefined);
            }}
          >
            <GithubSubmit />
          </form>

          <dl className="mt-8 space-y-4">
            {FACTS.map((f) => (
              <div key={f.title} className="flex gap-4">
                <IconTile icon={f.icon} tone={f.tone} />
                <div className="min-w-0"><dt className="font-bold">{f.title}</dt><dd className="text-[var(--muted)]">{f.text}</dd></div>
              </div>
            ))}
          </dl>

          <p className="mt-7 text-sm text-[var(--muted)]">
            By signing in you agree to the <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
