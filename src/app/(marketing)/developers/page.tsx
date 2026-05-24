"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Github, CheckCircle2, Code2 } from "lucide-react";

export default function DevelopersPage() {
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
    <div className="w-full h-full flex flex-col bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[10%] left-[10%] w-[40%] h-[40%] bg-[var(--blue-glow)] rounded-full blur-[140px] opacity-40 dark:opacity-20" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[50%] bg-[var(--accent)] opacity-20 rounded-full blur-[140px]" />
      </div>

      <div className="flex-1 flex items-center justify-center relative z-10 w-full max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        
        {/* HERO SECTION */}
        <section className="w-full flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-8">
          {/* Left Column */}
          <motion.div 
            className="w-full lg:w-[45%] flex flex-col items-start z-20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="flex items-center px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase mb-6">
              BUILT FOR DEVELOPERS
            </div>
            
            <h1 className="text-[38px] sm:text-[54px] lg:text-[72px] font-bold leading-[1.05] tracking-tight mb-6 text-[var(--text)]">
              Your code is <br />
              your <span className="text-blue-600 dark:text-blue-500">resume.</span>
            </h1>
            
            <p className="text-[17px] leading-[1.6] mb-8 text-[var(--muted)] max-w-[480px]">
              Crew turns your GitHub into a professional profile that helps you get discovered by top engineering teams.
            </p>

            <div className="space-y-4 mb-10 text-[14px] text-[var(--text-2)] font-medium">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                One profile. All opportunities.
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                </div>
                Showcase real projects, not just documents.
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                Apply to verified roles with confidence.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
              <Link href="/login" className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 text-[15px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-lg shadow-blue-500/20">
                <Code2 className="h-5 w-5" />
                Join as a Developer
              </Link>
              <Link href="/jobs" className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 text-[15px] font-bold rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] transition-all text-[var(--text)]">
                Explore Open Roles
              </Link>
            </div>
          </motion.div>

          {/* Right Column (Hero Graphic) */}
          <div className="w-full lg:w-[50%] relative h-[250px] sm:h-[350px] lg:h-[600px] flex items-center justify-center">
            <motion.div
              className="relative z-10 w-full h-full flex items-center justify-center"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <Image
                src="/HeroCharacter.png"
                alt="Developer Graphic"
                fill
                className="object-contain drop-shadow-2xl"
                priority
              />
            </motion.div>

            {/* Float 1 */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="hidden md:block absolute top-[15%] left-0 z-20"
            >
              <motion.div {...floatVariants1} className="bg-white dark:bg-[#0d1117]/90 backdrop-blur-md p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-[var(--border)] w-[220px]">
                <div className="flex items-center gap-2 mb-3">
                  <Github className="w-4 h-4 text-[var(--text)]" />
                  <span className="text-[12px] font-bold text-[var(--text)]">GitHub Activity</span>
                </div>
                <p className="text-[10px] text-[var(--muted)] font-medium">This month</p>
                <p className="text-2xl font-black text-[var(--text)] mb-3">+128 <span className="text-[10px] font-normal text-[var(--muted)]">Commits</span></p>
                <div className="h-8 w-full flex items-end gap-1">
                  {[4, 6, 3, 7, 5, 8, 4, 9, 6, 10, 8, 12, 7].map((h, i) => (
                    <div key={i} className="flex-1 bg-blue-500 rounded-sm" style={{ height: `${h * 8}%` }} />
                  ))}
                </div>
              </motion.div>
            </motion.div>

            {/* Float 2 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="hidden md:block absolute top-[10%] right-0 z-20"
            >
              <motion.div {...floatVariants2} className="bg-white dark:bg-[#0d1117]/90 backdrop-blur-md p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-[var(--border)] w-[200px]">
                <p className="text-[11px] font-bold text-[var(--text)] mb-4 uppercase tracking-wider">Top Languages</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-blue-600" />TypeScript</div>
                    <span>42%</span>
                  </div>
                  <div className="w-full h-1 bg-[var(--surface-3)] rounded-full"><div className="h-full bg-blue-600 w-[42%]" /></div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-yellow-500" />Python</div>
                    <span>24%</span>
                  </div>
                  <div className="w-full h-1 bg-[var(--surface-3)] rounded-full"><div className="h-full bg-yellow-500 w-[24%]" /></div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-orange-600" />Rust</div>
                    <span>16%</span>
                  </div>
                  <div className="w-full h-1 bg-[var(--surface-3)] rounded-full"><div className="h-full bg-orange-600 w-[16%]" /></div>
                </div>
              </motion.div>
            </motion.div>

            {/* Float 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.8 }}
              className="hidden md:block absolute bottom-[10%] right-[10%] z-20"
            >
              <motion.div {...floatVariants3} className="bg-white dark:bg-[#0d1117]/90 backdrop-blur-md p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-[var(--border)] w-[180px]">
                <p className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Repositories</p>
                <p className="text-3xl font-black text-[var(--text)]">25+</p>
                <p className="text-[11px] text-[var(--muted)] font-medium">Public Repos</p>
              </motion.div>
            </motion.div>
          </div>
        </section>

      </div>
      
      
    </div>
  );
}
