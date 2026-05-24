"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Github, UserCircle, Search, MessageSquare, Trophy } from "lucide-react";

export default function HowItWorksPage() {
  const steps = [
    {
      num: 1,
      title: "Connect your GitHub",
      desc: "Sign in with GitHub to instantly import your repositories, code stats, and contributions.",
      icon: <Github className="w-8 h-8 text-blue-600 dark:text-blue-400" />,
      textClass: "text-blue-600 dark:text-blue-400",
      borderClass: "border-blue-200 dark:border-blue-500/30",
      bg: "bg-blue-50 dark:bg-blue-900/20"
    },
    {
      num: 2,
      title: "Create your profile",
      desc: "We analyze your code, projects, and activity to build a verified developer profile.",
      icon: <UserCircle className="w-8 h-8 text-purple-600 dark:text-purple-400" />,
      textClass: "text-purple-600 dark:text-purple-400",
      borderClass: "border-purple-200 dark:border-purple-500/30",
      bg: "bg-purple-50 dark:bg-purple-900/20"
    },
    {
      num: 3,
      title: "Discover or get discovered",
      desc: "Developers find relevant roles. Hiring teams discover qualified engineers.",
      icon: <Search className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />,
      textClass: "text-emerald-600 dark:text-emerald-400",
      borderClass: "border-emerald-200 dark:border-emerald-500/30",
      bg: "bg-emerald-50 dark:bg-emerald-900/20"
    },
    {
      num: 4,
      title: "Connect & collaborate",
      desc: "Start conversations, share details, and evaluate fit — all in one place.",
      icon: <MessageSquare className="w-8 h-8 text-orange-600 dark:text-orange-400" />,
      textClass: "text-orange-600 dark:text-orange-400",
      borderClass: "border-orange-200 dark:border-orange-500/30",
      bg: "bg-orange-50 dark:bg-orange-900/20"
    },
    {
      num: 5,
      title: "Hire with confidence",
      desc: "Every profile and company is verified so you can build great teams with confidence.",
      icon: <Trophy className="w-8 h-8 text-pink-600 dark:text-pink-400" />,
      textClass: "text-pink-600 dark:text-pink-400",
      borderClass: "border-pink-200 dark:border-pink-500/30",
      bg: "bg-pink-50 dark:bg-pink-900/20"
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
      
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden flex justify-center">
        <div className="absolute top-[0%] w-[60%] h-[40%] bg-blue-500/5 rounded-full blur-[140px]" />
      </div>

      <div className="flex-1 flex flex-col justify-center items-center relative z-10 w-full max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 py-8">
        
        {/* HERO SECTION */}
        <section className="text-center max-w-4xl mx-auto space-y-4 mb-16">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold tracking-widest uppercase mb-2 border border-blue-100 dark:border-blue-500/20"
          >
            HOW IT WORKS
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-[32px] sm:text-[44px] lg:text-[60px] font-bold leading-[1.1] tracking-tight text-[var(--text)]"
          >
            A better way to hire <br className="hidden sm:block" /> and get hired.
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-[17px] sm:text-[19px] text-[var(--muted)] max-w-2xl mx-auto leading-relaxed"
          >
            Crew makes engineering hiring transparent and efficient. <br className="hidden sm:block" /> For developers and hiring teams.
          </motion.p>
        </section>

        {/* TIMELINE SECTION */}
        <section className="relative w-full max-w-6xl mx-auto transform scale-95 origin-top">
          
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-[5.5rem] left-[10%] right-[10%] h-[2px] bg-[var(--border)] z-0">
             <div className="w-full h-full border-t-2 border-dashed border-[var(--border-2)]" />
          </div>

          <motion.div 
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-5 relative z-10"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {steps.map((step, i) => (
              <motion.div key={i} variants={itemVariants} className="flex flex-col items-center text-center">
                
                {/* Number Circle */}
                <div className={`w-10 h-10 rounded-full bg-[var(--surface)] border-2 shadow-sm flex items-center justify-center text-[16px] font-bold mb-6 relative z-10 ${step.borderClass} ${step.textClass}`}>
                  {step.num}
                </div>

                {/* Card */}
                <div className="w-full h-full bg-[var(--surface)] rounded-[1.5rem] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-[var(--border)] flex flex-col items-center hover:-translate-y-2 transition-transform duration-300">
                  
                  {/* Icon illustration area */}
                  <div className={`w-full aspect-[4/3] rounded-xl ${step.bg} mb-5 flex items-center justify-center relative overflow-hidden group`}>
                    <div className="absolute inset-0 bg-white/40 dark:bg-black/20" />
                    <div className="relative z-10 w-14 h-14 bg-[var(--surface)] rounded-xl shadow-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      {step.icon}
                    </div>
                  </div>

                  <h3 className="text-[16px] font-bold text-[var(--text)] mb-2 leading-tight">{step.title}</h3>
                  <p className="text-[13px] text-[var(--text-2)] leading-relaxed">
                    {step.desc}
                  </p>

                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>

      </div>

     
    </div>
  );
}
