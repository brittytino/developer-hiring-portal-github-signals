"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Github, UserCircle, Search, MessageSquare, Trophy, ArrowRight, Code2 } from "lucide-react";

export default function HowItWorksPage() {
  const steps = [
    {
      num: 1,
      title: "Connect GitHub",
      desc: "One-click authentication imports your public repositories, contributions, and verified languages.",
      icon: <Github className="w-6 h-6 text-blue-600 dark:text-blue-400" />,
      textClass: "text-blue-600 dark:text-blue-400",
      borderClass: "border-blue-500/30",
      bg: "bg-blue-50 dark:bg-blue-900/20",
    },
    {
      num: 2,
      title: "Signal Profile",
      desc: "We analyze code velocity, project depth, and consistency to build an objective developer signal.",
      icon: <UserCircle className="w-6 h-6 text-purple-600 dark:text-purple-400" />,
      textClass: "text-purple-600 dark:text-purple-400",
      borderClass: "border-purple-500/30",
      bg: "bg-purple-50 dark:bg-purple-900/20",
    },
    {
      num: 3,
      title: "Direct Discovery",
      desc: "Engineering leads search by real technical stack and repo depth, cutting out keyword filters.",
      icon: <Search className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      textClass: "text-emerald-600 dark:text-emerald-400",
      borderClass: "border-emerald-500/30",
      bg: "bg-emerald-50 dark:bg-emerald-900/20",
    },
    {
      num: 4,
      title: "Fast Collaboration",
      desc: "Start technical conversations directly with engineering teams. Zero intermediaries.",
      icon: <MessageSquare className="w-6 h-6 text-orange-600 dark:text-orange-400" />,
      textClass: "text-orange-600 dark:text-orange-400",
      borderClass: "border-orange-500/30",
      bg: "bg-orange-50 dark:bg-orange-900/20",
    },
    {
      num: 5,
      title: "Verified Hiring",
      desc: "Companies hire developers based on what they actually build. High confidence on both sides.",
      icon: <Trophy className="w-6 h-6 text-pink-600 dark:text-pink-400" />,
      textClass: "text-pink-600 dark:text-pink-400",
      borderClass: "border-pink-500/30",
      bg: "bg-pink-50 dark:bg-pink-900/20",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
  };

  return (
    <div className="w-full h-full min-h-[100dvh] lg:h-[100dvh] flex flex-col justify-between bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 pt-20 sm:pt-24 pb-6 px-4 sm:px-8 max-w-[1500px] mx-auto overflow-y-auto lg:overflow-hidden relative">
      {/* Ambient Atmospheric Glow */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden flex justify-center">
        <div className="absolute top-[5%] w-[60%] h-[40%] bg-blue-500/10 dark:bg-blue-500/15 rounded-full blur-[140px]" />
      </div>

      <div className="flex-1 flex flex-col justify-center items-center relative z-10 w-full py-4 lg:py-0">
        {/* Header Area */}
        <section className="text-center max-w-3xl mx-auto space-y-3 mb-8 sm:mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase border border-blue-500/20"
          >
            HOW IT WORKS
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-normal leading-tight tracking-tight text-[var(--text)] font-serif"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            A better way to hire <br className="hidden sm:block" /> <span className="italic">and get hired.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="text-sm sm:text-base text-[var(--muted)] max-w-xl mx-auto leading-relaxed"
          >
            Crew connects open source developers with verified engineering teams through code signals before resumes.
          </motion.p>
        </section>

        {/* 5-Step Timeline Cards */}
        <section className="relative w-full max-w-6xl mx-auto">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-5 left-[10%] right-[10%] h-[2px] z-0">
            <div className="w-full h-full border-t-2 border-dashed border-[var(--border)]" />
          </div>

          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4 relative z-10"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {steps.map((step, i) => (
              <motion.div key={i} variants={itemVariants} className="flex flex-col items-center text-center">
                {/* Number Pill */}
                <div
                  className={`w-9 h-9 rounded-full bg-[var(--surface)] border-2 shadow-xs flex items-center justify-center text-sm font-bold mb-3 relative z-10 ${step.borderClass} ${step.textClass}`}
                >
                  {step.num}
                </div>

                {/* Step Card */}
                <div className="w-full h-full bg-[var(--surface)]/90 dark:bg-[var(--surface)]/60 rounded-2xl p-4 sm:p-5 shadow-xs border border-[var(--border)] flex flex-col items-center hover:-translate-y-1.5 transition-transform duration-300">
                  {/* Icon Area */}
                  <div className={`w-12 h-12 rounded-xl ${step.bg} mb-3.5 flex items-center justify-center relative overflow-hidden shrink-0`}>
                    {step.icon}
                  </div>

                  <h3 className="text-sm font-bold text-[var(--text)] mb-1.5 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8 sm:mt-10">
          <Link
            href="/login"
            className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20"
          >
            <Code2 className="w-4 h-4" />
            Join as a Developer
          </Link>
          <Link
            href="/jobs"
            className="flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text)] transition-all"
          >
            Explore Open Roles
            <ArrowRight className="w-3.5 h-3.5 text-[var(--muted)]" />
          </Link>
        </div>
      </div>

      {/* Integrated Bottom Status Line */}
      <footer className="relative z-10 w-full pt-3 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--muted)] border-t border-[var(--border)]/60">
        <span>© {new Date().getFullYear()} Crew · The Code-First Platform</span>
        <div className="flex items-center gap-5 mt-2 sm:mt-0 font-medium">
          <Link href="/developers" className="hover:text-[var(--text)] transition-colors">
            For Developers
          </Link>
          <Link href="/hiring-teams" className="hover:text-[var(--text)] transition-colors">
            For Hiring Teams
          </Link>
          <Link href="/jobs" className="hover:text-[var(--text)] transition-colors">
            Open Roles
          </Link>
        </div>
      </footer>
    </div>
  );
}
