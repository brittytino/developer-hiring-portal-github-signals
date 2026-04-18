import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — Crew",
  description:
    "Sign in to Crew with your GitHub account. Your repos, stars, and languages become your profile instantly.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (session?.user) redirect("/");

  const errorMap: Record<string, string> = {
    unauthorized: "You don't have permission to access that page.",
    OAuthSignin: "Could not sign in with GitHub. Please try again.",
    OAuthCallback: "OAuth callback error. Please try again.",
    Default: "Something went wrong. Please try again.",
  };

  const errorMessage = params.error
    ? (errorMap[params.error] ?? errorMap.Default)
    : null;

  const redirectTo =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";

  return (
    <div
      style={{ minHeight: "100dvh", background: "var(--bg)" }}
      className="relative overflow-hidden"
    >
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--text)" }}>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full" style={{ background: "rgba(37,99,235,0.12)", color: "var(--blue)" }}>
            C
          </span>
          crew
        </div>
        <a
          href="/jobs"
          className="text-xs font-semibold uppercase tracking-[0.16em]"
          style={{ color: "var(--muted)" }}
        >
          Browse jobs
        </a>
      </header>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div
        className="pointer-events-none absolute hidden sm:block"
        style={{
          top: "10%",
          left: "6%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(ellipse at center, rgba(59,130,246,0.22) 0%, transparent 70%)",
        }}
      />
      <div
        className="pointer-events-none absolute hidden sm:block"
        style={{
          bottom: "-14%",
          right: "-8%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(ellipse at center, rgba(251,146,60,0.18) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-[78dvh] w-full max-w-7xl items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div
          className="mx-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[28px] border shadow-2xl lg:grid-cols-[1fr_1fr]"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <div className="p-6 sm:p-10 lg:p-12">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: "var(--muted)" }}
            >
              Welcome to Crew
            </p>
            <h1
              className="mt-4 text-3xl font-black leading-tight sm:text-4xl"
              style={{ color: "var(--text)" }}
            >
              Sign in with GitHub.
            </h1>
            <p
              className="mt-3 text-sm sm:text-base"
              style={{ color: "var(--muted-2)" }}
            >
              One identity for candidates and verified hiring teams.
            </p>

              {errorMessage && (
                <div
                  className="mt-5 rounded-xl border px-4 py-3 text-sm"
                  style={{
                    background: "rgba(239,68,68,0.08)",
                    borderColor: "rgba(239,68,68,0.2)",
                    color: "#f87171",
                  }}
                >
                  {errorMessage}
                </div>
              )}

            <form
              className="mt-8"
              action={async () => {
                "use server";
                await signIn("github", { redirectTo });
              }}
            >
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-3 rounded-xl font-bold text-[0.95rem] transition-all hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  height: "3.5rem",
                  color: "#f7fafc",
                  background: "linear-gradient(180deg, #1f2937 0%, #0b1220 100%)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  boxShadow: "0 18px 40px rgba(0,0,0,0.38)",
                }}
              >
                <GitHubSvg />
                Continue with GitHub
              </button>
            </form>

            <p className="mt-6 text-center text-xs" style={{ color: "var(--muted)" }}>
              By continuing, you agree to our Terms and Privacy Policy.
            </p>
          </div>

          <div className="relative hidden items-center justify-center overflow-hidden lg:flex">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at top, rgba(59,130,246,0.28), transparent 55%), radial-gradient(circle at bottom, rgba(251,146,60,0.22), transparent 50%)",
              }}
            />
            <div
              className="relative z-10 mx-10 rounded-[22px] border bg-white/5 p-6 text-center"
              style={{ borderColor: "rgba(255,255,255,0.18)" }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-[0.28em]"
                style={{ color: "rgba(255, 200, 83, 0.75)" }}
              >
                Code-First Hiring
              </p>
              <h2 className="mt-4 text-3xl font-black" style={{ color: "#bf88fd" }}>
                Hired for
              </h2>
              <p className="text-4xl font-black italic" style={{ color: "#93c5fd" }}>
                what you ship.
              </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-6 text-center text-xs sm:px-6 lg:px-8" style={{ color: "var(--muted)" }}>
        Trusted GitHub-first hiring — verified teams only.
      </footer>
    </div>
  );
}

function GitHubSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}
