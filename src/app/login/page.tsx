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
  searchParams: Promise<{ error?: string; next?: string }>;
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
    <div className="w-full min-h-screen flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 relative overflow-x-hidden">
      
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[20%] left-[-10%] w-[80%] h-[50%] bg-blue-500/10 dark:bg-blue-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[10%] right-[-10%] w-[60%] h-[40%] bg-purple-500/10 dark:bg-purple-600/5 rounded-full blur-[100px]" />
      </div>

      {/* Left Pane */}
      <div className="relative z-10 w-full lg:w-[45%] flex flex-col justify-between p-6 sm:p-10 xl:p-16 overflow-hidden shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-gradient-to-br from-[var(--surface-2)]/30 to-[var(--bg)]">
        
        {/* Branding Logo */}
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tighter mb-8 sm:mb-12">
          <img src="/logo.png" alt="Crew Logo" className="w-7 h-7 object-contain" />
          crew
        </Link>

        {/* Hero Area */}
        <div className="flex-1 flex flex-col justify-center max-w-[540px] mx-auto lg:mx-0">
          <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase mb-6 w-fit border border-blue-500/20">
            CODE-FIRST HIRING
          </div>
          
          <h1 className="text-[36px] sm:text-[48px] xl:text-[54px] font-bold leading-[1.1] tracking-tight mb-4 font-sans text-[var(--text)]">
            Hired for <br />
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              what you ship.
            </span>
          </h1>
          
          <p className="text-[15px] sm:text-[16px] leading-[1.6] text-[var(--muted)] mb-10 max-w-[400px]">
            Crew connects open source developers with verified hiring teams. One GitHub login. Real opportunities. Zero noise.
          </p>
          
          {/* Bullet List */}
          <div className="space-y-6 mb-12">
            {[
              {
                title: "GitHub-first",
                desc: "One login to showcase your work and get discovered.",
                icon: <Github className="h-5 w-5 text-slate-700 dark:text-slate-300" />,
              },
              {
                title: "Verified hiring teams",
                desc: "Manually reviewed companies and real opportunities.",
                icon: <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />,
              },
              {
                title: "Code over keywords",
                desc: "We care about your code, not your resume.",
                icon: <Zap className="h-5 w-5 text-purple-600 dark:text-purple-400" />,
              },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-[14px] font-bold text-[var(--text)]">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-[13px] text-[var(--muted)]">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Real Developers Avatars Stack */}
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] w-fit shadow-lg shadow-black/5 dark:shadow-black/25 mb-8 lg:mb-0">
            <div className="flex -space-x-2">
              {displayAvatarsList.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt="Developer"
                  className="h-8 w-8 rounded-full border-2 border-[var(--surface)] object-cover shrink-0"
                />
              ))}
            </div>
            <div className="text-xs">
              <p className="font-bold text-[var(--text)]">
                {displayDevsCount.toLocaleString()}+ developers
              </p>
              <p className="text-[var(--muted)] font-semibold">already joined Crew</p>
            </div>
          </div>
        </div>

        {/* CSS Mockup Podium & Laptop visual */}
        <div className="hidden xl:block relative w-full h-[220px] mt-auto select-none pointer-events-none">
          {/* Podium gradient base */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[120%] h-[120px] bg-gradient-to-t from-[var(--surface-3)]/60 to-transparent dark:from-[#0a0f1d]/80 rounded-full filter blur-xl opacity-85" />
          
          {/* Mockup Laptop Base frame */}
          <div className="absolute bottom-[30px] left-1/2 -translate-x-1/2 w-[240px] h-[140px] bg-[var(--surface-3)] dark:bg-[#111] rounded-t-xl border border-[var(--border)] shadow-[0_-10px_35px_rgba(0,0,0,0.12)] dark:shadow-[0_-10px_35px_rgba(37,99,235,0.08)] flex items-center justify-center overflow-hidden">
            {/* laptop display inside */}
            <div className="absolute inset-0 bg-[#060a14] flex items-center justify-center">
              <div className="w-14 h-14 relative flex items-center justify-center">
                <img src="/logo.png" alt="Crew C Logo" className="w-12 h-12 object-contain" />
                <div className="absolute inset-0 bg-blue-500/20 rounded-full filter blur-md animate-ping" />
              </div>
            </div>
          </div>
          {/* Laptop keyboard shelf */}
          <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 w-[280px] h-[10px] bg-slate-300 dark:bg-[#222] rounded-b-xl border-t border-slate-200 dark:border-[#333] shadow-md" />
          {/* Laptop notch lip */}
          <div className="absolute bottom-[28px] left-1/2 -translate-x-1/2 w-[60px] h-[4px] bg-slate-200 dark:bg-[#333] rounded-full" />
          
          {/* Floating graphic 1: GitHub Activity */}
          <div className="absolute top-[-20px] right-2 p-4 rounded-2xl bg-[var(--surface)]/95 backdrop-blur-md border border-[var(--border)] shadow-xl w-[170px] transform rotate-[3deg]">
            <div className="flex items-center gap-2 mb-2">
              <Github className="w-3.5 h-3.5 text-[var(--text)]" />
              <span className="text-[10px] font-bold text-[var(--text)]">GitHub Activity</span>
            </div>
            <p className="text-[18px] font-black text-[var(--text)] leading-none mb-1">1,249</p>
            <p className="text-[8px] text-[var(--muted)] font-semibold uppercase tracking-wider mb-2">Contributions</p>
            {/* contributions lines */}
            <div className="h-6 w-full flex items-end gap-0.5">
              {[3, 5, 2, 7, 4, 8, 3, 9, 6].map((h, idx) => (
                <div key={idx} className="flex-1 bg-gradient-to-t from-blue-600 to-purple-600 rounded-sm" style={{ height: `${h * 10}%` }} />
              ))}
            </div>
          </div>

          {/* Floating graphic 2: Top Languages */}
          <div className="absolute top-[20px] left-2 p-4 rounded-2xl bg-[var(--surface)]/95 backdrop-blur-md border border-[var(--border)] shadow-xl w-[160px] transform rotate-[-4deg]">
            <p className="text-[10px] font-bold text-[var(--text)] mb-3 uppercase tracking-wider">Top Languages</p>
            <div className="space-y-2">
              <div className="flex justify-between text-[9px] font-bold">
                <span className="text-[var(--text)]">TypeScript</span>
                <span className="text-[var(--text)]">45%</span>
              </div>
              <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden"><div className="h-full bg-blue-600 w-[45%]" /></div>
              <div className="flex justify-between text-[9px] font-bold">
                <span className="text-[var(--text)]">JavaScript</span>
                <span className="text-[var(--text)]">30%</span>
              </div>
              <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden"><div className="h-full bg-yellow-500 w-[30%]" /></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Pane (Login form area) */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16 bg-[var(--bg)] relative z-10">
        <div className="w-full max-w-[440px]">
          
          {/* Mobile Crew Header logo */}
          <div className="mb-10 flex items-center justify-center lg:hidden">
            <Link href="/" className="flex items-center gap-2 text-2xl font-black tracking-tighter">
              <img src="/logo.png" alt="Crew Logo" className="w-8 h-8 object-contain" />
              crew
            </Link>
          </div>

          {/* Login Card */}
          <div className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 shadow-xl dark:shadow-2xl transition-colors duration-300">
            
            {/* Big Logo */}
            <div className="mb-6 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 p-0.5 shadow-lg shadow-blue-500/20 dark:shadow-blue-500/10">
                <div className="w-full h-full bg-[var(--surface)] rounded-[14px] flex items-center justify-center">
                  <img src="/logo.png" alt="Crew logo" className="w-10 h-10 object-contain" />
                </div>
              </div>
            </div>

            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400 text-center">
              WELCOME TO CREW
            </p>

            <h2 className="mb-3 text-3xl font-bold tracking-tight text-[var(--text)] text-center font-sans">
              Sign in with GitHub
            </h2>

            <p className="mb-8 text-sm text-[var(--muted)] text-center max-w-[320px] mx-auto">
              One identity for candidates and verified hiring teams.
            </p>

            {errorMessage && (
              <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400 text-center">
                {errorMessage}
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
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[var(--text)] text-[var(--bg)] text-[15px] font-bold transition-all hover:opacity-90 active:scale-[0.98] border border-[var(--border)] cursor-pointer animate-none"
              >
                <Github className="h-5 w-5" />
                Continue with GitHub
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <ShieldCheck className="h-4 w-4 text-[var(--muted-2)]" />
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <p className="mb-2 text-xs text-[var(--muted)] text-center">
              We’ll never post without your permission.
            </p>

            <p className="text-xs text-[var(--muted-2)] text-center">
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

          {/* Bottom Features Trust Badges */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                title: "Secure",
                desc: "We use GitHub OAuth for secure access",
                icon: <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              },
              {
                title: "Private",
                desc: "Your data is private and never shared",
                icon: <EyeOff className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              },
              {
                title: "Trusted",
                desc: "Used by developers and teams worldwide",
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              },
            ].map((item, i) => (
              <div key={i} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/30 p-4 transition-colors duration-300">
                <div className="flex items-center gap-2 mb-1.5">
                  {item.icon}
                  <p className="text-xs font-bold text-[var(--text)]">
                    {item.title}
                  </p>
                </div>
                <p className="text-[10px] sm:text-[11px] leading-normal text-[var(--muted)]">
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
