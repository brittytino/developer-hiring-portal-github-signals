import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Zap } from "lucide-react";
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
  searchParams: Promise<{ error?: string }>;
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

  return (
    <div
      style={{ height: "100dvh", background: "var(--bg)" }}
      className="relative flex items-center justify-center overflow-hidden"
    >
      {/* Dot grid */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      {/* Blue bloom */}
      <div
        className="pointer-events-none absolute"
        style={{
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 480,
          height: 480,
          background:
            "radial-gradient(ellipse at center, rgba(37,99,235,0.14) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 w-full max-w-sm px-4">
        {/* Brand */}
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl glow-blue"
            style={{ background: "var(--blue)" }}
          >
            <Zap className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
              Welcome to Crew
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-2)" }}>
              Code-first hiring — your GitHub is your resume.
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="panel p-8">
          {errorMessage && (
            <div
              className="mb-6 rounded-xl border px-4 py-3 text-sm"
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
            action={async () => {
              "use server";
              await signIn("github", { redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-white text-[#0a0a0a] font-bold text-[0.9375rem] transition-colors hover:bg-slate-100 active:scale-[0.98]"
              style={{ height: "2.875rem" }}
            >
              <GitHubSvg />
              Continue with GitHub
            </button>
          </form>

          <p
            className="mt-6 text-center text-xs leading-relaxed"
            style={{ color: "var(--muted)" }}
          >
            Read-only access to your public GitHub profile.
            <br />
            HR &amp; admins share the same login.
          </p>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs" style={{ color: "var(--muted)" }}>
          By continuing, you agree to our Terms &amp; Privacy Policy.
        </p>
      </div>
    </div>
  );
}

function GitHubSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}
