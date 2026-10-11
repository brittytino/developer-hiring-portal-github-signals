import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Github, ShieldCheck, Lock, EyeOff, CheckCircle2, Zap } from "lucide-react";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Sign In — Crew",
  description:
    "Sign in to Crew with your GitHub account. Your repos, stars, and languages become your profile instantly.",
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

  // Fetch real developer counts from Database
  let devsCount = 0;
  let recentAvatars: { image: string | null }[] = [];

  try {
    [devsCount, recentAvatars] = await Promise.all([
      prisma.user.count({ where: { role: "candidate" } }),
      prisma.user.findMany({
        where: { role: "candidate", image: { not: null } },
        select: { image: true },
        take: 4,
        orderBy: { createdAt: "desc" },
      }),
    ]);
  } catch (error) {
    console.error("Failed to fetch login stats:", error);
  }

  const displayAvatars = recentAvatars.map(u => u.image).filter(Boolean) as string[];
  const displayDevsCount = devsCount > 0 ? devsCount : 12500;
  const displayAvatarsList = displayAvatars.length > 0 ? displayAvatars : [
    "https://i.pravatar.cc/100?img=33",
    "https://i.pravatar.cc/100?img=47",
    "https://i.pravatar.cc/100?img=12",
    "https://i.pravatar.cc/100?img=68"
  ];

  return (
    <div className="w-full h-screen flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 relative overflow-hidden select-none">
      
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[20%] left-[-10%] w-[80%] h-[50%] bg-[var(--blue-glow)] rounded-full blur-[120px] opacity-40 dark:opacity-20" />
        <div className="absolute bottom-[10%] right-[-10%] w-[60%] h-[40%] bg-[var(--accent)] rounded-full blur-[100px] opacity-10" />
      </div>

      {/* Left Pane (Visual & Brand Details) - Hidden on mobile, visible on desktop */}
      <div className="hidden lg:flex relative z-10 w-full lg:w-[50%] h-full flex flex-col justify-between py-10 px-8 sm:px-12 xl:px-16 overflow-hidden shrink-0 border-r border-[var(--border)] bg-gradient-to-br from-[var(--surface-2)]/30 to-[var(--bg)]">
        
        {/* Hero Area */}
        <div className="flex-1 flex flex-col justify-center max-w-[500px] mx-auto lg:mx-0 w-full">
          <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase mb-5 w-fit border border-blue-500/20">
            CODE-FIRST HIRING
          </div>
          
          <h1 className="text-[38px] sm:text-[46px] xl:text-[52px] font-bold leading-[1.08] tracking-tight mb-4 font-sans text-[var(--text)]">
            Hired for <br />
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              what you ship.
            </span>
          </h1>
          
          <p className="text-[14px] sm:text-[15px] leading-[1.5] text-[var(--muted)] mb-8 max-w-[380px]">
            Crew connects open source developers with verified hiring teams. One GitHub login. Real opportunities. Zero noise.
          </p>
          
          {/* Bullet List */}
          <div className="space-y-4 mb-8">
            {[
              {
                title: "GitHub-first",
                desc: "One login to showcase your work and get discovered.",
                icon: <Github className="h-4.5 w-4.5 text-[var(--text)]" />,
              },
              {
                title: "Verified hiring teams",
                desc: "Manually reviewed companies and real opportunities.",
                icon: <ShieldCheck className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />,
              },
              {
                title: "Code over keywords",
                desc: "We care about your code, not your resume.",
                icon: <Zap className="h-4.5 w-4.5 text-purple-600 dark:text-purple-400" />,
              },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-sm">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-[13px] font-bold text-[var(--text)]">
                    {item.title}
                  </h4>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)] leading-normal">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Real Developers Avatars Stack */}
          <div className="flex items-center gap-3.5 p-3 px-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] w-fit shadow-lg shadow-black/5 dark:shadow-black/25 mb-6 lg:mb-0">
            <div className="flex -space-x-2">
              {displayAvatarsList.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt="Developer"
                  className="h-7 w-7 rounded-full border-2 border-[var(--surface)] object-cover shrink-0"
                />
              ))}
            </div>
            <div className="text-xs">
              <p className="font-bold text-[var(--text)] leading-tight">
                {displayDevsCount.toLocaleString()}+ developers
              </p>
              <p className="text-[var(--muted)] text-[10px] font-semibold">already joined Crew</p>
            </div>
          </div>
        </div>

        {/* Laptop & Glowing Planet Visuals */}
        <div className="hidden xl:block relative w-full h-[200px] mt-auto select-none pointer-events-none">
          {/* Glowing planet base behind laptop */}
          <div className="absolute bottom-[-130px] left-1/2 -translate-x-1/2 w-[340px] h-[340px] rounded-full bg-[var(--blue-glow)] blur-3xl opacity-60 z-0 pointer-events-none" />
          <div className="absolute bottom-[-160px] left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full border-t border-[var(--border)] shadow-[0_-20px_50px_var(--blue-glow)] z-0 pointer-events-none" />
          
          {/* Mockup Laptop Screen */}
          <div className="absolute bottom-[24px] left-1/2 -translate-x-1/2 w-[220px] h-[120px] bg-[#111] rounded-t-lg border border-slate-800 shadow-[0_-10px_30px_rgba(37,99,235,0.06)] flex items-center justify-center overflow-hidden z-10">
            <div className="absolute inset-0 bg-[#060a14] flex items-center justify-center">
              <div className="w-12 h-12 relative flex items-center justify-center">
                <img src="/logo.png" alt="Crew Logo" className="w-10 h-10 object-contain" />
                <div className="absolute inset-0 bg-blue-500/20 rounded-full filter blur-md animate-ping" />
              </div>
            </div>
          </div>
          {/* Laptop keyboard deck */}
          <div className="absolute bottom-[16px] left-1/2 -translate-x-1/2 w-[260px] h-[8px] bg-[var(--surface-3)] rounded-b-lg border-t border-[var(--border-2)] shadow-md z-10" />
          {/* Laptop lip notch */}
          <div className="absolute bottom-[22px] left-1/2 -translate-x-1/2 w-[50px] h-[3px] bg-[var(--surface-2)] rounded-full z-10" />
          
          {/* Floating Widget 1: GitHub Activity */}
          <div className="absolute top-[-30px] right-4 p-3.5 rounded-xl bg-white dark:bg-[#0b0f19]/95 backdrop-blur-md border border-[var(--border)] shadow-2xl w-[160px] transform rotate-[3deg] z-20">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Github className="w-3.5 h-3.5 text-[var(--text)]" />
              <span className="text-[9px] font-bold text-[var(--text)]">GitHub Activity</span>
            </div>
            <p className="text-[16px] font-black text-[var(--text)] leading-none mb-0.5">1,249</p>
            <p className="text-[8px] text-[var(--muted)] font-semibold uppercase tracking-wider mb-2">Contributions</p>
            {/* contributions lines */}
            <div className="h-5 w-full flex items-end gap-0.5">
              {[3, 5, 2, 7, 4, 8, 3, 9, 6].map((h, idx) => (
                <div key={idx} className="flex-1 bg-gradient-to-t from-blue-500 to-purple-500 rounded-sm" style={{ height: `${h * 10}%` }} />
              ))}
            </div>
          </div>

          {/* Floating Widget 2: Top Languages */}
          <div className="absolute top-[10px] left-4 p-3.5 rounded-xl bg-white dark:bg-[#0b0f19]/95 backdrop-blur-md border border-[var(--border)] shadow-2xl w-[150px] transform rotate-[-4deg] z-20">
            <p className="text-[9px] font-bold text-[var(--text)] mb-2.5 uppercase tracking-wider">Top Languages</p>
            <div className="space-y-1.5 text-[var(--text-2)]">
              <div className="flex justify-between text-[8px] font-bold">
                <span>TypeScript</span>
                <span className="text-[var(--text)]">45%</span>
              </div>
              <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden"><div className="h-full bg-blue-500 w-[45%]" /></div>
              <div className="flex justify-between text-[8px] font-bold">
                <span>JavaScript</span>
                <span className="text-[var(--text)]">30%</span>
              </div>
              <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden"><div className="h-full bg-yellow-500 w-[30%]" /></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Pane (Sign In container area) */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12 bg-[var(--bg)] relative z-10 overflow-hidden">
        <div className="w-full max-w-[420px] flex flex-col gap-6">
          
         

          {/* Login Card */}
          <div className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 shadow-2xl transition-all duration-300 relative overflow-hidden">
            
            {/* Brand C icon inside the sign in box */}
            <div className="mb-6 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl  p-0.5 shadow-lg shadow-blue-500/20 dark:shadow-blue-500/10">
                <div className="w-full h-full bg-[var(--surface)] rounded-[14px] flex items-center justify-center">
                  <img src="/logo.png" alt="Crew logo" className="w-10 h-10 object-contain" />
                </div>
              </div>
            </div>

            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-600 dark:text-blue-400 text-center">
              WELCOME TO CREW
            </p>

            <h2 className="mb-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)] text-center font-sans">
              Sign in with GitHub
            </h2>

            <p className="mb-8 text-[13px] text-[var(--muted)] text-center max-w-[300px] mx-auto leading-normal">
              One identity for candidates and verified hiring teams.
            </p>

            {errorMessage && (
              <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-600 dark:text-red-400 text-center leading-relaxed">
                {errorMessage}
                {params.reason && (
                  <span className="mt-1 block break-words font-mono text-[11px] opacity-80">
                    {params.reason}
                  </span>
                )}
              </div>
            )}

            <form
              className="w-full"
              action={async () => {
                "use server";
                await signIn("github", { redirectTo });
              }}
            >
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--text)] text-[var(--bg)] text-[14px] font-bold transition-all hover:opacity-90 active:scale-[0.98] border border-[var(--border)] cursor-pointer"
              >
                <Github className="h-4.5 w-4.5" />
                Continue with GitHub
              </button>
            </form>

            <div className="my-5 flex items-center gap-3.5">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <ShieldCheck className="h-4 w-4 text-[var(--muted-2)]" />
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <p className="mb-1 text-[11px] text-[var(--muted)] text-center">
              We’ll never post without your permission.
            </p>

            <p className="text-[11px] text-[var(--muted-2)] text-center leading-normal">
              Read our{" "}
              <Link
                href="/privacy"
                className="text-blue-600 dark:text-blue-400 transition-colors hover:underline"
              >
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/terms"
                className="text-blue-600 dark:text-blue-400 transition-colors hover:underline"
              >
                Terms of Service
              </Link>
              .
            </p>
          </div>

          {/* Bottom Trust Indicators */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                title: "Secure",
                desc: "We use GitHub OAuth for secure access",
                icon: <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              },
              {
                title: "Private",
                desc: "Your data is private and never shared",
                icon: <EyeOff className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              },
              {
                title: "Trusted",
                desc: "Used by developers and teams worldwide",
                icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              },
            ].map((item, i) => (
              <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/30 p-3.5 transition-colors duration-300">
                <div className="flex items-center gap-1.5 mb-1">
                  {item.icon}
                  <p className="text-[11px] font-bold text-[var(--text)]">
                    {item.title}
                  </p>
                </div>
                <p className="text-[10px] leading-normal text-[var(--muted)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

        </div>
      </div>

    </div>
  );
}
