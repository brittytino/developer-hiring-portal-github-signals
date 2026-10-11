"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Github, ShieldCheck, Sun, Moon, Triangle, CheckCircle2, LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

interface LandingHeroProps {
  jobsCount?: number;
  devsCount?: number;
  avatars?: string[];
}

export function LandingHero({ jobsCount = 0, devsCount = 0, avatars = [] }: LandingHeroProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      setMounted(true);
    });
    return () => cancelAnimationFrame(handle);
  }, []);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 24, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  const floatVariants1 = {
    animate: { y: [0, -10, 0] },
    transition: { duration: 4.5, repeat: Infinity, ease: "easeInOut" as const },
  };

  const floatVariants2 = {
    animate: { y: [0, 12, 0] },
    transition: { duration: 5.5, repeat: Infinity, ease: "easeInOut" as const, delay: 0.5 },
  };

  const floatVariants3 = {
    animate: { y: [0, -8, 0] },
    transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const, delay: 1 },
  };

  return (
    <div className="relative h-full w-full flex flex-col overflow-x-clip bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 py-6 md:py-10">
      
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-[var(--blue-glow)] rounded-full blur-[120px]" />
        <div className="absolute top-[20%] right-[0%] w-[40%] h-[60%] bg-[var(--accent)] opacity-20 rounded-full blur-[140px]" />
      </div>

      {/* Main Hero */}
      <main className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-4 md:px-8 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-12">
        
        {/* Left Column */}
        <motion.div
          className="w-full lg:w-[50%] flex flex-col items-start text-left z-20 shrink-0"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Eyebrow */}
          <motion.div
            variants={itemVariants}
            className="flex items-center px-3 py-1 rounded-full border border-blue-500/30 text-blue-500 dark:text-blue-400 text-[10px] font-bold tracking-widest uppercase mb-4 lg:mb-6"
          >
            CODE-FIRST HIRING
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={itemVariants}
            className="font-bold leading-[1.05] tracking-tight mb-4 lg:mb-5"
          >
            <div className="text-[42px] sm:text-[56px] md:text-[64px] lg:text-[72px] xl:text-[84px] text-[var(--text)]">
              Get Hired for
            </div>
            <div 
              className="text-[42px] sm:text-[56px] md:text-[64px] lg:text-[72px] xl:text-[84px] gradient-text"
            >
              What You Build.
            </div>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={itemVariants}
            className="text-base md:text-[18px] leading-[1.5] max-w-[500px] mb-6 lg:mb-8 text-[var(--muted-2)]"
          >
            Crew connects open source developers with verified hiring teams. One GitHub login. Real opportunities. Zero noise.
          </motion.p>

          {/* CTAs */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto mb-6 lg:mb-10"
          >
            <Link
              href="/login"
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-3 text-[15px] font-bold text-white rounded-full transition-all hover:scale-[1.02] active:scale-[0.98] btn-primary"
            >
              <Github className="h-5 w-5" />
              Continue with GitHub
            </Link>
            <Link
              href="/jobs"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 text-[15px] font-semibold rounded-full border border-[var(--border)] hover:bg-[var(--surface-2)] transition-all text-[var(--text)]"
            >
              Explore open roles
            </Link>
          </motion.div>

          {/* Value Props */}
          <motion.div
            variants={itemVariants}
            className="flex flex-wrap items-center gap-4 lg:gap-6 text-[12px] text-[var(--muted-2)]"
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[var(--surface-3)] flex items-center justify-center">
                <Github className="h-4 w-4 text-[var(--text)]" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text)]">GitHub-first</p>
                <p>Single account for all</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[var(--blue-dim)] flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4 text-[var(--blue)]" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text)]">Verified hiring</p>
                <p>Manual admin approval</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[var(--accent)]/10 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text)]">Real signal</p>
                <p>Code over keywords</p>
              </div>
            </div>
            
            {/* Avatars */}
            <div className="flex items-center gap-3 ml-0 lg:ml-4 pl-0 lg:pl-8 border-l-0 lg:border-l border-[var(--border)]">
              <div className="flex -space-x-2">
                {avatars.length > 0 ? (
                  avatars.map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={url} alt="Dev" className="w-8 h-8 rounded-full border-2 border-[var(--bg)] object-cover bg-[var(--surface-3)]" />
                  ))
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="https://i.pravatar.cc/100?img=33" alt="Dev" className="w-8 h-8 rounded-full border-2 border-[var(--bg)]" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="https://i.pravatar.cc/100?img=47" alt="Dev" className="w-8 h-8 rounded-full border-2 border-[var(--bg)]" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="https://i.pravatar.cc/100?img=12" alt="Dev" className="w-8 h-8 rounded-full border-2 border-[var(--bg)]" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="https://i.pravatar.cc/100?img=68" alt="Dev" className="w-8 h-8 rounded-full border-2 border-[var(--bg)]" />
                  </>
                )}
              </div>
              <div className="text-[11px]">
                <p className="font-semibold text-[var(--text)]">Join {devsCount > 0 ? devsCount.toLocaleString() : "12,500+"}+ developers</p>
                <p>building their future</p>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Right Column (Character & Badges) */}
        <div className="w-full lg:w-[50%] relative min-h-[350px] lg:min-h-[600px] lg:h-[70vh] flex items-center justify-center mt-6 lg:mt-0">
          
          <div className="absolute inset-0 bg-gradient-to-tr from-[var(--blue-glow)] to-[var(--accent)] opacity-30 blur-[80px] rounded-full pointer-events-none" />

          <motion.div
            className="relative z-10 w-full h-[350px] md:h-[450px] lg:h-[550px] xl:h-[600px] flex items-center justify-center drop-shadow-2xl"
            initial={{ scale: 0.9, opacity: 0.01 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <Image
              src="/HeroCharacter.png"
              alt="Crew Character"
              fill
              className="object-contain"
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </motion.div>

          {/* GitHub Activity Badge */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="hidden md:block absolute top-[15%] left-0 sm:-left-4 md:-left-12 z-20"
          >
            <motion.div 
              {...floatVariants1}
              className="glass p-4 rounded-[var(--radius-xl)] shadow-xl w-[220px]"
            >
              <div className="flex items-center gap-2 mb-3">
                <Github className="w-4 h-4 text-[var(--text-2)]" />
                <span className="text-[12px] font-medium text-[var(--text-2)]">GitHub Activity</span>
              </div>
              <div className="mb-3">
                <p className="text-2xl font-bold text-[var(--text)]">1,249</p>
                <p className="text-[11px] text-[var(--muted)]">Contributions</p>
              </div>
              {/* Fake Graph */}
              <div className="h-10 w-full flex items-end gap-1">
                {[4, 6, 3, 7, 5, 8, 4, 9, 6, 10, 8, 12, 7].map((h, i) => (
                  <div key={i} className="flex-1 bg-[var(--success)] opacity-80 rounded-sm" style={{ height: `${h * 8}%` }} />
                ))}
              </div>
            </motion.div>
          </motion.div>

          {/* Top Languages Badge */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="hidden md:block absolute top-[10%] right-0 sm:-right-4 md:right-0 xl:-right-2 z-20"
          >
            <motion.div 
              {...floatVariants2}
              className="glass p-5 rounded-[var(--radius-xl)] shadow-xl w-[220px]"
            >
              <p className="text-[12px] font-medium text-[var(--text-2)] mb-4">Top Languages</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-[var(--blue)] text-[9px] flex items-center justify-center text-white font-bold">TS</span>
                    <span className="font-medium text-[var(--text)]">TypeScript</span>
                  </div>
                  <span className="text-[var(--muted)]">45%</span>
                </div>
                <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--blue)] w-[45%]" />
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-[#EAB308] text-[9px] flex items-center justify-center text-black font-bold">JS</span>
                    <span className="font-medium text-[var(--text)]">JavaScript</span>
                  </div>
                  <span className="text-[var(--muted)]">30%</span>
                </div>
                <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                  <div className="h-full bg-[#EAB308] w-[30%]" />
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-[var(--blue-light)] text-[9px] flex items-center justify-center text-white font-bold">PY</span>
                    <span className="font-medium text-[var(--text)]">Python</span>
                  </div>
                  <span className="text-[var(--muted)]">15%</span>
                </div>
                <div className="w-full h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--blue-light)] w-[15%]" />
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Repositories Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8 }}
            className="hidden md:block absolute bottom-[20%] right-0 sm:-right-4 md:right-0 xl:-right-2 z-20"
          >
            <motion.div 
              {...floatVariants3}
              className="glass p-5 rounded-[var(--radius-xl)] shadow-xl w-[180px]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-medium text-[var(--text-2)]">Repositories</span>
                <LayoutDashboard className="w-4 h-4 text-[var(--blue)]" />
              </div>
              <p className="text-3xl font-bold text-[var(--text)]">42</p>
              <p className="text-[11px] text-[var(--muted)]">Total Repos</p>
            </motion.div>
          </motion.div>

        </div>
      </main>



    </div>
  );
}
