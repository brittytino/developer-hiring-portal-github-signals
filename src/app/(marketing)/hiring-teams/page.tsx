"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Search, ArrowRight, Users, BarChart3, ChevronDown, CheckCircle2 } from "lucide-react";

export default function HiringTeamsPage() {
  return (
    <div className="w-full h-full min-h-[100dvh] lg:h-[100dvh] flex flex-col justify-between bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 pt-20 sm:pt-24 pb-6 px-4 sm:px-8 max-w-[1500px] mx-auto overflow-y-auto lg:overflow-hidden relative">
      {/* Ambient Atmospheric Glow */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[8%] right-[8%] w-[45%] h-[45%] bg-emerald-500/10 dark:bg-emerald-500/15 rounded-full blur-[140px]" />
        <div className="absolute top-[20%] left-[8%] w-[35%] h-[45%] bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-[140px]" />
      </div>

      <div className="flex-1 flex items-center justify-center relative z-10 w-full py-4 lg:py-0">
        {/* Main Content Grid */}
        <section className="w-full flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
          {/* Left Column */}
          <motion.div
            className="w-full lg:w-[45%] flex flex-col items-start z-20 shrink-0"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          >
            {/* Eyebrow */}
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400 text-[11px] font-bold tracking-widest uppercase mb-4 sm:mb-5 border border-orange-500/20">
              BUILT FOR HIRING TEAMS
            </div>

            {/* Headline */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-normal leading-[1.05] tracking-tight mb-4 sm:mb-5 text-[var(--text)] font-serif"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Better engineers. <br />
              <span className="italic text-orange-600 dark:text-orange-400">Stronger teams.</span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg leading-relaxed mb-6 sm:mb-8 text-[var(--muted)] max-w-[480px]">
              Crew helps engineering teams discover, evaluate, and hire developers with verified code signals instead of keyword-stuffed resumes.
            </p>

            {/* Value Props */}
            <div className="space-y-3 sm:space-y-3.5 mb-7 sm:mb-9 text-sm sm:text-[15px] text-[var(--text-2)] font-medium">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <Search className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                <span>Find candidates with proven open source contributions</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <Users className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                <span>Streamline recruitment workflow in one collaborative space</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <BarChart3 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                <span>Evaluate verified repo velocity and real developer metrics</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                href="/login"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 text-sm sm:text-[15px] font-bold text-white bg-[#0f172a] hover:bg-black dark:bg-white dark:text-black rounded-full transition-all shadow-xl shadow-slate-900/15"
              >
                Post a Job
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/jobs"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 text-sm sm:text-[15px] font-semibold rounded-full border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] transition-all text-[var(--text)]"
              >
                Explore Candidates
              </Link>
            </div>
          </motion.div>

          {/* Right Column: 3D Interactive Perspective Mockup */}
          <div className="w-full lg:w-[55%] relative min-h-[340px] sm:h-[420px] lg:h-[500px] xl:h-[540px] flex items-center justify-center lg:justify-end lg:perspective-[2000px] overflow-hidden lg:overflow-visible">
            <motion.div
              className="relative z-10 w-full lg:w-[105%] h-auto sm:h-[92%] bg-white dark:bg-zinc-950 rounded-2xl sm:rounded-3xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] border border-slate-200 dark:border-zinc-800 overflow-hidden flex transform origin-right hover:rotate-0 transition-transform duration-700 ease-out"
              style={{ rotateY: "-10deg", rotateX: "3deg", rotateZ: "-1deg" }}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ rotateY: "0deg", rotateX: "0deg", rotateZ: "0deg" }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Mockup Sidebar */}
              <div className="hidden sm:flex w-[180px] border-r border-slate-100 dark:border-zinc-800/80 p-5 flex-col gap-6 bg-slate-50/60 dark:bg-zinc-900/40 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center text-[10px] font-black shadow-xs">
                      C
                    </div>
                    <span className="text-[13px] font-bold text-slate-900 dark:text-white tracking-tight">
                      Crew Team
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                </div>
                <div className="space-y-1">
                  {["Overview", "Candidates", "Open Roles", "Pipeline", "Analytics"].map((item, i) => (
                    <div
                      key={item}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        i === 0
                          ? "bg-white dark:bg-zinc-800 shadow-xs border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/50"
                      }`}
                    >
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${
                          i === 0 ? "bg-orange-500" : "bg-slate-300 dark:bg-zinc-600"
                        }`}
                      />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Mockup Main View */}
              <div className="flex-1 p-4 sm:p-6 bg-white dark:bg-zinc-950 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                      Recruiting Overview
                    </h3>
                    <span className="px-3 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full text-[11px] font-bold">
                      Live Pipeline
                    </span>
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
                    {[
                      { label: "Active Roles", val: "12", color: "text-blue-600 dark:text-blue-400" },
                      { label: "Candidates", val: "248", color: "text-purple-600 dark:text-purple-400" },
                      { label: "Interviews", val: "36", color: "text-orange-600 dark:text-orange-400" },
                      { label: "Offers Sent", val: "8", color: "text-emerald-600 dark:text-emerald-400" },
                    ].map((stat, i) => (
                      <div
                        key={i}
                        className="p-2.5 sm:p-3 rounded-xl border border-slate-100 dark:border-zinc-800/80 bg-slate-50/50 dark:bg-zinc-900/50 flex flex-col justify-between shadow-xs"
                      >
                        <span className={`text-lg sm:text-xl font-black ${stat.color} tracking-tight`}>
                          {stat.val}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                          {stat.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Candidates List Preview */}
                  <div className="space-y-2.5">
                    {[
                      { n: "Vergina Sharley MS", r: "Senior Frontend Engineer", s: "Interview", c: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300" },
                      { n: "Ranganathan KP", r: "Backend Engineer", s: "Screen", c: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" },
                      { n: "Sruthi J", r: "Full Stack Engineer", s: "Code Verified", c: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
                    ].map((c, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                            {c.n.split(" ")[0][0]}
                            {c.n.split(" ")[1][0]}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                              {c.n}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">
                              {c.r}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${c.c}`}>
                          {c.s}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Speed Metric */}
                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-zinc-400 font-medium">Average Time to Hire:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    18 Days · 12% faster
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </div>

      {/* Integrated Bottom Status Line */}
      <footer className="relative z-10 w-full pt-3 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--muted)] border-t border-[var(--border)]/60">
        <span>© {new Date().getFullYear()} Crew · Built for Hiring Teams</span>
        <div className="flex items-center gap-5 mt-2 sm:mt-0 font-medium">
          <Link href="/developers" className="hover:text-[var(--text)] transition-colors">
            For Developers
          </Link>
          <Link href="/how-it-works" className="hover:text-[var(--text)] transition-colors">
            How it Works
          </Link>
          <Link href="/jobs" className="hover:text-[var(--text)] transition-colors">
            Open Roles
          </Link>
        </div>
      </footer>
    </div>
  );
}
