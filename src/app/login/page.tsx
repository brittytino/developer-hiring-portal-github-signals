import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";
import { GithubSubmit } from "@/components/marketing/github-submit";

export const metadata: Metadata = {
  title: "Sign in | Crew",
  description:
    "Sign in to Crew with your GitHub account. Your public work becomes the start of your profile.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string; reason?: string; next?: string }>;
}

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

  const errorMessage = params.error
    ? errorMap[params.error] ?? errorMap.Default
    : null;

  const redirectTo =
    params.next &&
    params.next.startsWith("/") &&
    !params.next.startsWith("//")
      ? params.next
      : "/";

  return (
    <div className="mx-auto w-full max-w-[27rem] px-5 pb-[calc(32px+var(--tabbar))] pt-10 sm:pt-20">
      <Image src="/logo.png" alt="" width={52} height={52} priority />
      <h1 className="mt-6 font-serif text-[2.75rem] font-normal leading-[1.05] tracking-tight sm:text-[3.25rem]">Sign in to Crew</h1>
      <p className="mt-3 text-[1.0625rem] text-[var(--muted)]">
        {redirectTo === "/"
          ? "Use your GitHub account. If you're new, this also creates your profile."
          : "Use your GitHub account, and we'll take you back to where you were."}
      </p>

      {errorMessage && (
        <div role="alert" className="mt-6 rounded-xl border border-[var(--danger)] p-4">
          <p className="font-semibold text-[var(--danger)]">{errorMessage}</p>
          {params.reason && <p className="mt-1 break-words font-mono text-[13px] text-[var(--muted)]">{params.reason}</p>}
          <p className="mt-2 text-sm text-[var(--text-2)]">
            Still stuck? <Link href="/help#signing-in" className="link">Read about sign-in problems</Link>
          </p>
        </div>
      )}

      <form
        className="mt-7"
        action={async () => {
          "use server";
          await signIn("github", { redirectTo });
        }}
      >
        <GithubSubmit />
      </form>

      <dl className="divide-theme mt-8 border-y border-[var(--border)]">
        <div className="py-4">
          <dt className="font-semibold">What Crew can read</dt>
          <dd className="mt-0.5 text-[var(--muted)]">Your GitHub profile, your email address and your public activity.</dd>
        </div>
        <div className="py-4">
          <dt className="font-semibold">What it can&apos;t do</dt>
          <dd className="mt-0.5 text-[var(--muted)]">Open your private repos, or post, push or change anything on GitHub.</dd>
        </div>
        <div className="py-4">
          <dt className="font-semibold">If you&apos;re hiring</dt>
          <dd className="mt-0.5 text-[var(--muted)]">Sign in the same way, then ask for hiring access from your account.</dd>
        </div>
      </dl>

      <p className="mt-5 text-sm text-[var(--muted)]">
        By signing in you agree to the <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy policy</Link>.
      </p>
    </div>
  );
}
