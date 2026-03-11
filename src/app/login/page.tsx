import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Zap, GitBranch, Star, Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In with GitHub",
  description:
    "Sign in to Crew with your GitHub account. Your repos, stars, and languages become your profile instantly.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Sign In to Crew",
    description: "Connect your GitHub and get hired for your code.",
    url: "https://crew.tinobritty.me/login",
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (session?.user) redirect("/dev");

  const errorMap: Record<string, string> = {
    unauthorized: "You do not have permission to access that page.",
    OAuthSignin: "Error signing in with GitHub. Please try again.",
    OAuthCallback: "OAuth callback error. Please try again.",
    Default: "An error occurred. Please try again.",
  };

  const errorMessage = params.error ? (errorMap[params.error] ?? errorMap.Default) : null;

  return (
    <div className="min-h-screen bg-[#0B0F1A] flex items-center justify-center p-4">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-[#2563EB]/10 blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 h-64 w-64 rounded-full bg-[#818CF8]/8 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] glow-blue">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">Crew</span>
          </div>
        </div>

        {/* Main card */}
        <div className="glass rounded-2xl p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-2">
            Code-First Hiring
          </h1>
          <p className="text-gray-400 text-sm mb-8">
            Sign in with GitHub to access your developer profile, browse jobs,
            and get evaluated on your actual code.
          </p>

          {errorMessage && (
            <div className="mb-6 rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
              {errorMessage}
            </div>
          )}

          {/* GitHub OAuth button */}
          <form
            action={async () => {
              "use server";
              // Root page redirects to /hr/dashboard or /dev based on role
              await signIn("github", {
                redirectTo: "/",
              });
            }}
          >
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-3 h-12 rounded-xl bg-white text-gray-900 font-semibold text-sm hover:bg-gray-100 transition-all active:scale-[0.98] shadow-lg"
            >
              <GitHubIcon className="h-5 w-5" />
              Continue with GitHub
            </button>
          </form>

          <p className="mt-6 text-xs text-gray-600">
            By signing in, you agree to our Terms of Service and Privacy Policy.
            We only request read access to your public GitHub profile.
          </p>

          <p className="mt-3 text-[11px] text-[#374151]">
            HR &amp; admins use the same sign-in — you&rsquo;ll be redirected
            to the recruiter dashboard automatically.
          </p>
        </div>

        {/* Value props */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: GitBranch, label: "Code-first", sub: "evaluation" },
            { icon: Star, label: "GitHub", sub: "signals" },
            { icon: Users, label: "Top", sub: "companies" },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="space-y-1">
              <div className="flex justify-center">
                <div className="h-8 w-8 rounded-lg bg-[#2563EB]/10 border border-[#2563EB]/20 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-[#60A5FA]" />
                </div>
              </div>
              <p className="text-xs font-medium text-white">{label}</p>
              <p className="text-xs text-gray-600">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}
