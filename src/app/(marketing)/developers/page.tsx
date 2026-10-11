"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Github, CheckCircle2, Code2, ArrowRight } from "lucide-react";

export default function DevelopersPage() {
  const floatVariants1 = {
    animate: { y: [0, -8, 0] },
    transition: { duration: 4.5, repeat: Infinity, ease: "easeInOut" as const },
  };

  const floatVariants2 = {
    animate: { y: [0, 10, 0] },
    transition: { duration: 5.5, repeat: Infinity, ease: "easeInOut" as const, delay: 0.5 },
  };

  const floatVariants3 = {
    animate: { y: [0, -7, 0] },
    transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const, delay: 1 },
  };

  return (
    <div className="w-full h-full min-h-[100dvh] lg:h-[100dvh] flex flex-col justify-between bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 pt-20 sm:pt-24 pb-6 px-4 sm:px-8 max-w-[1500px] mx-auto overflow-y-auto lg:overflow-hidden relative">
      {/* Ambient Atmospheric Glow */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[8%] left-[8%] w-[45%] h-[45%] bg-[var(--blue-glow)] rounded-full blur-[140px] opacity-35 dark:opacity-20" />
        <div className="absolute top-[20%] right-[8%] w-[35%] h-[45%] bg-[var(--accent)] rounded-full blur-[140px] opacity-15 dark:opacity-20" />
      </div>

      <div className="flex-1 flex items-center justify-center relative z-10 w-full py-4 lg:py-0">
        {/* Main Content Grid */}
        <section className="w-full flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
          {/* Left Column */}
          <motion.div
            className="w-full lg:w-[48%] flex flex-col items-start z-20 shrink-0"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          >
            {/* Eyebrow */}
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase mb-4 sm:mb-5 border border-blue-500/20">
              BUILT FOR DEVELOPERS
            </div>

            {/* Headline */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-normal leading-[1.05] tracking-tight mb-4 sm:mb-5 text-[var(--text)] font-serif"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Your code is <br />
              your <span className="italic text-blue-600 dark:text-blue-400">resume.</span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg leading-relaxed mb-6 sm:mb-8 text-[var(--muted)] max-w-[480px]">
              Crew turns your GitHub activity into a verified engineering profile. Get discovered by verified teams with zero resume noise.
            </p>

            {/* Feature Bullets */}
            <div className="space-y-3 sm:space-y-3.5 mb-7 sm:mb-9 text-sm sm:text-[15px] text-[var(--text-2)] font-medium">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <span>One profile. All opportunities.</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                </div>
                <span>Showcase real projects, commits, and pull requests.</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <span>Direct access to engineering teams, no recruiter spam.</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                href="/login"
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-7 py-3 text-sm sm:text-[15px] font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-98 rounded-full transition-all shadow-lg shadow-blue-500/25"
              >
                <Code2 className="h-4.5 w-4.5" />
                Join as a Developer
              </Link>
              <Link
                href="/jobs"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 text-sm sm:text-[15px] font-semibold rounded-full border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] active:scale-98 transition-all text-[var(--text)]"
              >
                Explore Open Roles
                <ArrowRight className="w-4 h-4 text-[var(--muted)]" />
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Graphic Character & Floating Badges */}
          <div className="w-full lg:w-[50%] relative min-h-[300px] sm:min-h-[420px] lg:h-[540px] xl:h-[600px] flex items-center justify-center">
            {/* Center Character */}
            <motion.div
              className="relative z-10 w-full h-[280px] sm:h-[380px] lg:h-[500px] flex items-center justify-center drop-shadow-2xl"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.75, ease: "easeOut" }}
            >
              <Image
                src="/DevCharacter.png"
                alt="Developer Illustration"
                fill
                className="object-contain"
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </motion.div>

            {/* Float 1: GitHub Activity */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="hidden md:block absolute top-[12%] left-0 sm:-left-4 xl:-left-6 z-20"
            >
              <motion.div
                {...floatVariants1}
                className="liquid-glass-nav p-4 rounded-2xl shadow-xl w-[210px]"
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <Github className="w-4 h-4 text-[var(--text)]" />
                  <span className="text-xs font-bold text-[var(--text)]">GitHub Activity</span>
                </div>
                <p className="text-[10px] text-[var(--muted)] font-medium">This month</p>
                <p className="text-2xl font-black text-[var(--text)] mb-3">
                  +128 <span className="text-[10px] font-normal text-[var(--muted)]">Commits</span>
                </p>
                <div className="h-8 w-full flex items-end gap-1">
                  {[4, 6, 3, 7, 5, 8, 4, 9, 6, 10, 8, 12, 7].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 bg-blue-600 dark:bg-blue-500 rounded-xs"
                      style={{ height: `${h * 8}%` }}
                    />
                  ))}
                </div>
              </motion.div>
            </motion.div>

            {/* Float 2: Top Languages */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="hidden md:block absolute top-[8%] right-0 sm:-right-4 xl:-right-4 z-20"
            >
              <motion.div
                {...floatVariants2}
                className="liquid-glass-nav p-4 rounded-2xl shadow-xl w-[200px]"
              >
                <p className="text-[11px] font-bold text-[var(--text)] mb-3 uppercase tracking-wider">
                  Top Languages
                </p>
                <div className="space-y-2.5 text-xs font-semibold">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                        <span className="text-[var(--text)]">TypeScript</span>
                      </div>
                      <span className="text-[var(--muted)]">82%</span>
                    </div>
                    <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 w-[82%]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                        <span className="text-[var(--text)]">Python</span>
                      </div>
                      <span className="text-[var(--muted)]">44%</span>
                    </div>
                    <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-500 w-[44%]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                        <span className="text-[var(--text)]">Rust</span>
                      </div>
                      <span className="text-[var(--muted)]">26%</span>
                    </div>
                    <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                      <div className="h-full bg-orange-600 w-[26%]" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Float 3: Public Repositories */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
              className="hidden md:block absolute bottom-[8%] right-[8%] z-20"
            >
              <motion.div
                {...floatVariants3}
                className="liquid-glass-nav p-4 rounded-2xl shadow-xl w-[170px]"
              >
                <p className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-wider mb-1">
                  Repositories
                </p>
                <p className="text-3xl font-black text-[var(--text)] leading-none my-1">25+</p>
                <p className="text-[11px] text-[var(--muted)] font-medium">Public Repos</p>
              </motion.div>
            </motion.div>
            {/* Mobile Stats Summary Row */}
            <div className="flex md:hidden flex-wrap items-center justify-center gap-2 mt-3 w-full relative z-20">
              <div className="liquid-glass-nav px-3 py-1.5 rounded-full text-[11px] font-semibold text-[var(--text)] flex items-center gap-1.5 shadow-xs">
                <Github className="w-3.5 h-3.5 text-blue-500" />
                <span>+128 Commits</span>
              </div>
              <div className="liquid-glass-nav px-3 py-1.5 rounded-full text-[11px] font-semibold text-[var(--text)] flex items-center gap-1.5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>TypeScript 82%</span>
              </div>
              <div className="liquid-glass-nav px-3 py-1.5 rounded-full text-[11px] font-semibold text-[var(--text)] flex items-center gap-1.5 shadow-xs">
                <span>25+ Repos</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Integrated Bottom Status Line */}
      <footer className="relative z-10 w-full pt-3 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--muted)] border-t border-[var(--border)]/60">
        <span>© {new Date().getFullYear()} Crew · Built for Developers</span>
        <div className="flex items-center gap-5 mt-2 sm:mt-0 font-medium">
          <Link href="/jobs" className="hover:text-[var(--text)] transition-colors">
            Open Roles
          </Link>
          <Link href="/how-it-works" className="hover:text-[var(--text)] transition-colors">
            How it Works
          </Link>
          <Link href="/hiring-teams" className="hover:text-[var(--text)] transition-colors">
            For Hiring Teams
          </Link>
        </div>
      </footer>
    </div>
  );
}
