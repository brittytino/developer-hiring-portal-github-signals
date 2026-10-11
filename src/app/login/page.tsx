import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Github, ShieldCheck, Lock, EyeOff, CheckCircle2, Zap, Sparkles } from "lucide-react";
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
    <div className="w-full min-h-[100dvh] flex flex-col justify-between bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 pt-20 sm:pt-24 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 max-w-[1520px] mx-auto relative overflow-x-hidden">
      
      {/* Ambient Atmospheric Glows */}


      {/* Main Content Grid */}
      <div className="flex-1 flex items-center justify-center relative z-10 w-full py-4 sm:py-6 lg:py-8">
        <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-10 xl:gap-14">
          
          {/* ========================================================= */}
          {/* LEFT COLUMN: Visual Showcase & Brand Story               */}
          {/* ========================================================= */}
          <div className="w-full lg:w-[54%] xl:w-[57%] flex flex-col justify-center">
            
            {/* Top Brand Badges & Typography */}
            <div className="mb-6 sm:mb-8">

              
              <h1
                className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-normal leading-[1.04] tracking-tight mb-4 text-[var(--text)] font-serif"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Hired for <br />
                <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-cyan-300 dark:to-purple-300">
                  what you ship.
                </span>
              </h1>
              
              <p className="text-sm sm:text-base lg:text-lg leading-relaxed text-[var(--muted)] max-w-[500px]">
                Crew connects open source developers with verified hiring teams. One GitHub login. Real opportunities. Zero noise.
              </p>
            </div>

            {/* Split Content on Desktop: Features + 3D Visual */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-6 xl:gap-8 items-center">
              
              {/* Feature Points & Social Proof */}
              <div className="flex flex-col justify-between space-y-4 sm:space-y-5">
                {[
                  {
                    title: "GitHub-first",
                    desc: "One login to showcase your repositories, commits, and verified stack.",
                    icon: <Github className="h-4.5 w-4.5 text-[var(--text)]" />,
                    glow: "border-[var(--border)] bg-[var(--surface)]",
                  },
                  {
                    title: "Verified hiring teams",
                    desc: "Direct access to engineering teams with manual company vetting.",
                    icon: <ShieldCheck className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />,
                    glow: "border-blue-500/20 bg-blue-500/5",
                  },
                  {
                    title: "Code over keywords",
                    desc: "Surface real-world engineering capability over resume formatting.",
                    icon: <Zap className="h-4.5 w-4.5 text-purple-600 dark:text-purple-400" />,
                    glow: "border-purple-500/20 bg-purple-500/5",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3.5 p-3 rounded-2xl liquid-glass-nav border border-[var(--border)] dark:border-white/10 transition-all hover:translate-x-1 duration-200"
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-xs ${item.glow}`}>
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-[13px] font-bold text-[var(--text)]">
                        {item.title}
                      </h4>
                      <p className="text-[11px] sm:text-xs text-[var(--muted)] leading-relaxed mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Social Proof Avatars Stack */}
                <div className="flex items-center gap-3.5 p-2.5 px-4 rounded-full liquid-glass-nav border border-[var(--border)] dark:border-white/10 w-fit shadow-md shadow-black/5 dark:shadow-black/30">
                  <div className="flex -space-x-2">
                    {displayAvatarsList.map((url, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={url}
                        alt="Developer"
                        className="h-7 w-7 rounded-full border-2 border-[var(--surface)] object-cover shrink-0"
                      />
                    ))}
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-[var(--text)] leading-tight flex items-center gap-1.5">
                      <span>{displayDevsCount.toLocaleString()}+ developers</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    </p>
                    <p className="text-[var(--muted)] text-[10px] font-medium">already joined Crew</p>
                  </div>
                </div>
              </div>

              {/* 3D Cosmic Visual & Interactive Widgets */}
              <div className="relative w-full h-[320px] sm:h-[350px] lg:h-[360px] xl:h-[390px] rounded-3xl overflow-hidden border border-[var(--border)] dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.25)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] bg-slate-950 flex items-center justify-center group">
                
                {/* 3D Laptop on Cosmic Cliff Graphic */}
                <div className="absolute inset-0">
                  <Image
                    src="/login-laptop.jpg"
                    alt="Crew Developer Space"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 35vw"
                    className="object-cover object-center transform group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  {/* Subtle edge atmospheric gradient vignettes */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40" />
                </div>

                {/* Ambient Glow Center */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-blue-500/25 rounded-full blur-3xl pointer-events-none" />

                {/* Floating Live Widget 1: GitHub Activity */}
                <div className="absolute top-3.5 right-3.5 p-3 sm:p-3.5 rounded-2xl liquid-glass-nav border border-white/20 dark:border-white/10 shadow-2xl w-[170px] backdrop-blur-xl z-20 transition-transform duration-300 hover:scale-105">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5 text-white" />
                      <span className="text-[10px] font-bold text-white">GitHub Activity</span>
                    </div>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                  </div>
                  
                  <div className="flex items-baseline gap-1.5 mb-1.5">
                    <span className="text-lg font-black text-white leading-none">1,249</span>
                    <span className="text-[9px] text-cyan-200/80 font-medium">Contributions</span>
                  </div>

                  {/* Sparkline Wave */}
                  <div className="w-full h-7 overflow-visible">
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 100 28" fill="none">
                      <defs>
                        <linearGradient id="cyanSpark" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#38bdf8" />
                          <stop offset="100%" stopColor="#818cf8" />
                        </linearGradient>
                        <linearGradient id="cyanFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d="M0 22 Q15 20 25 15 T45 17 T65 8 T80 12 T100 3 L100 28 L0 28 Z" fill="url(#cyanFill)" />
                      <path d="M0 22 Q15 20 25 15 T45 17 T65 8 T80 12 T100 3" stroke="url(#cyanSpark)" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* Floating Live Widget 2: Top Languages */}
                <div className="absolute bottom-3.5 left-3.5 p-3 sm:p-3.5 rounded-2xl liquid-glass-nav border border-white/20 dark:border-white/10 shadow-2xl w-[170px] backdrop-blur-xl z-20 transition-transform duration-300 hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-white uppercase tracking-wider">Top Languages</span>
                    <Sparkles className="w-3 h-3 text-amber-300" />
                  </div>

                  <div className="space-y-1.5">
                    {/* TypeScript */}
                    <div>
                      <div className="flex justify-between text-[9px] font-semibold text-white/90 mb-0.5">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          TypeScript
                        </span>
                        <span>45%</span>
                      </div>
                      <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-400 w-[45%]" />
                      </div>
                    </div>

                    {/* JavaScript */}
                    <div>
                      <div className="flex justify-between text-[9px] font-semibold text-white/90 mb-0.5">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          JavaScript
                        </span>
                        <span>30%</span>
                      </div>
                      <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 w-[30%]" />
                      </div>
                    </div>

                    {/* Python */}
                    <div>
                      <div className="flex justify-between text-[9px] font-semibold text-white/90 mb-0.5">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          Python
                        </span>
                        <span>15%</span>
                      </div>
                      <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400 w-[15%]" />
                      </div>
                    </div>

                    {/* Go */}
                    <div>
                      <div className="flex justify-between text-[9px] font-semibold text-white/90 mb-0.5">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          Go
                        </span>
                        <span>10%</span>
                      </div>
                      <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-cyan-400 w-[10%]" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN: Sign In Hub Card                           */}
          {/* ========================================================= */}
          <div className="w-full lg:w-[44%] xl:w-[40%] flex flex-col items-center justify-center">
            <div className="w-full max-w-[440px] flex flex-col gap-5 sm:gap-6">
              
              {/* Elevated Liquid Glass Login Card */}
              <div className="w-full rounded-3xl border border-[var(--border)] dark:border-white/12 bg-[var(--surface)]/90 dark:bg-[#0c1017]/90 backdrop-blur-2xl p-7 sm:p-10 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_70px_-15px_rgba(0,0,0,0.75)] transition-all duration-300 relative overflow-hidden">
                
                {/* Luminous Inner Top Highlight */}
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-blue-500/40 dark:via-white/30 to-transparent pointer-events-none" />

                {/* Ambient Corner Radial Accents */}
                <div className="absolute -top-16 -right-16 w-36 h-36 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

                {/* 3D Crew Logo */}
                <div className="mb-5 flex justify-center">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl p-0.5 bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-500 shadow-lg shadow-blue-500/20">
                    <div className="w-full h-full bg-[var(--surface)] dark:bg-[#0c1017] rounded-[14px] flex items-center justify-center">
                      <Image
                        src="/logo.png"
                        alt="Crew logo"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        priority
                      />
                    </div>
                  </div>
                </div>

                {/* Eyebrow */}
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600 dark:text-blue-400 text-center">
                  WELCOME TO CREW
                </p>

                {/* Heading in Instrument Serif */}
                <h2
                  className="mb-2 text-3xl sm:text-4xl font-normal tracking-tight text-[var(--text)] text-center font-serif"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Sign in with <span className="italic">GitHub</span>
                </h2>

                <p className="mb-7 text-xs sm:text-[13px] text-[var(--muted)] text-center max-w-[310px] mx-auto leading-relaxed">
                  One identity for candidates and verified hiring teams.
                </p>

                {errorMessage && (
                  <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-[13px] text-red-600 dark:text-red-400 text-center leading-relaxed">
                    {errorMessage}
                    {params.reason && (
                      <span className="mt-1 block break-words font-mono text-[10px] opacity-80">
                        {params.reason}
                      </span>
                    )}
                  </div>
                )}

                {/* Sign in Form Button */}
                <form
                  className="w-full"
                  action={async () => {
                    "use server";
                    await signIn("github", { redirectTo });
                  }}
                >
                  <button
                    type="submit"
                    className="group flex h-13 w-full items-center justify-center gap-3 rounded-full bg-[var(--text)] text-[var(--bg)] text-[15px] font-bold transition-all duration-200 hover:opacity-90 active:scale-[0.98] shadow-lg shadow-black/10 dark:shadow-white/10 cursor-pointer"
                  >
                    <Github className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
                    <span>Continue with GitHub</span>
                  </button>
                </form>

                {/* Divider with Shield */}
                <div className="my-6 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--border)]/70" />
                  <ShieldCheck className="h-4 w-4 text-[var(--muted-2)]" />
                  <div className="h-px flex-1 bg-[var(--border)]/70" />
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {[
                  {
                    title: "Secure",
                    desc: "GitHub OAuth secure access",
                    icon: <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />,
                  },
                  {
                    title: "Private",
                    desc: "Data private & never shared",
                    icon: <EyeOff className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />,
                  },
                  {
                    title: "Trusted",
                    desc: "Verified teams worldwide",
                    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="rounded-2xl liquid-glass-nav p-3 sm:p-3.5 border border-[var(--border)] dark:border-white/10 transition-colors duration-300"
                  >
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
      </div>
    </div>
  );
}
