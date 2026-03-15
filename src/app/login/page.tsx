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
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
      <div
        className="pointer-events-none absolute hidden sm:block"
        style={{
          top: "15%",
          left: "8%",
          width: 600,
          height: 600,
          background:
            "radial-gradient(ellipse at center, rgba(37,99,235,0.2) 0%, transparent 70%)",
        }}
      />
      <div
        className="pointer-events-none absolute hidden sm:block"
        style={{
          bottom: "-10%",
          right: "-10%",
          width: 520,
          height: 520,
          background:
            "radial-gradient(ellipse at center, rgba(16,185,129,0.14) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:min-h-[72vh] lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14">
          <div className="order-2 space-y-6 lg:order-1 lg:space-y-8">
            <p
              className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-[0.14em] uppercase"
              style={{
                borderColor: "var(--blue-glow)",
                color: "var(--blue)",
                background: "rgba(37,99,235,0.1)",
              }}
            >
              Developer Hiring, Rebuilt
            </p>

            <h1
              className="max-w-3xl text-3xl font-black leading-tight sm:text-4xl md:text-5xl lg:text-6xl"
              style={{ color: "var(--text)" }}
            >
              Hire and get hired using real GitHub signal.
            </h1>

            <p className="max-w-2xl text-base sm:text-lg" style={{ color: "var(--muted-2)" }}>
              Crew is a code-first hiring portal where candidates apply with verified GitHub data and hiring teams are manually approved.
            </p>

            <div className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureChip title="Open Job Access" value="Browse roles without login" />
              <FeatureChip title="GitHub Identity" value="One verified login" />
              <FeatureChip title="Trusted Hiring" value="Manual team approval" />
            </div>
          </div>

          <div className="order-1 w-full lg:order-2 lg:justify-self-end">
            <div className="panel mx-auto max-w-md p-6 sm:p-8 lg:max-w-none lg:p-10">
              <p className="text-sm font-medium uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>
                Secure Sign In
              </p>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl" style={{ color: "var(--text)" }}>
                Continue with GitHub
              </h2>
              <p className="mt-2 text-sm sm:text-base" style={{ color: "var(--muted-2)" }}>
                We use your public GitHub profile to build a trusted developer signal.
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
                className="mt-6"
                action={async () => {
                  "use server";
                  await signIn("github", { redirectTo });
                }}
              >
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 rounded-xl font-bold text-[0.95rem] transition-all hover:-translate-y-0.5 active:translate-y-0"
                  style={{
                    height: "3.25rem",
                    color: "#f7fafc",
                    background: "linear-gradient(180deg, #1f2937 0%, #111827 100%)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    boxShadow: "0 14px 36px rgba(0,0,0,0.35)",
                  }}
                >
                  <GitHubSvg />
                  Continue with GitHub
                </button>
              </form>

              <div className="mt-5 rounded-xl border px-4 py-3" style={{ borderColor: "var(--border)", background: "rgba(255,255,255,0.02)" }}>
                <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
                  What happens next
                </p>
                <ul className="mt-2 space-y-2 text-xs" style={{ color: "var(--muted-2)" }}>
                  <li>1. GitHub verifies your identity.</li>
                  <li>2. Your developer signal syncs automatically.</li>
                  <li>3. You can apply once your profile is ready.</li>
                </ul>
              </div>

              <p className="mt-5 text-center text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                No password required. We only request read-only access to public profile data.
              </p>

              <p className="mt-2 text-center text-xs" style={{ color: "var(--muted)" }}>
                By continuing, you agree to our Terms and Privacy Policy.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureChip({ title, value }: { title: string; value: string }) {
  return (
    <div
      className="rounded-xl border px-4 py-3"
      style={{
        borderColor: "var(--border)",
        background: "rgba(255,255,255,0.03)",
      }}
    >
      <p className="text-[0.72rem] uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>
        {title}
      </p>
      <p className="mt-1 text-sm font-semibold" style={{ color: "var(--text)" }}>
        {value}
      </p>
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
