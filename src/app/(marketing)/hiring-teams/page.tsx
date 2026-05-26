"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Search, ArrowRight, Users, BarChart3, ChevronDown } from "lucide-react";

export default function HiringTeamsPage() {
  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">

      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[5%] right-[5%] w-[50%] h-[40%] bg-emerald-500/10 rounded-full blur-[140px]" />
        <div className="absolute top-[20%] left-[0%] w-[30%] h-[50%] bg-blue-500/5 rounded-full blur-[140px]" />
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
            <div className="flex items-center px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400 text-[11px] font-bold tracking-widest uppercase mb-6 border border-orange-500/20">
              BUILT FOR HIRING TEAMS
            </div>

            <h1 className="text-[38px] sm:text-[54px] lg:text-[76px] font-medium leading-[1.05] tracking-tight mb-6 text-[var(--text)] font-serif">
              Better engineers.<br />
              Stronger teams.
            </h1>

            <p className="text-[18px] leading-[1.6] mb-8 text-[var(--muted)] max-w-[480px]">
              Crew helps hiring teams discover, evaluate, and hire engineers with confidence.
            </p>

            <div className="space-y-4 mb-10 text-[15px] text-[var(--text-2)] font-medium">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <Search className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                Find candidates with proven real-world impact
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <Users className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                Collaborate with your team in one place
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-orange-500/30 flex items-center justify-center bg-orange-500/10 shrink-0">
                  <BarChart3 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                </div>
                Make data-driven hiring decisions
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
              <Link href="/login" className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 text-[15px] font-bold text-white bg-[#0f172a] hover:bg-black dark:bg-white dark:text-black rounded-xl transition-all shadow-xl shadow-slate-900/10">
                Post a Job
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/hiring/apply" className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 text-[15px] font-bold rounded-xl border border-[var(--border-2)] dark:border-[var(--border)] bg-[var(--surface)] dark:bg-[var(--surface-2)] hover:bg-[var(--surface-2)] dark:hover:bg-[var(--surface-3)] transition-all text-[var(--text)]">
                Book a Demo
              </Link>
            </div>
          </motion.div>

          <div className="w-full lg:w-[55%] relative h-[300px] sm:h-[420px] lg:h-[650px] flex items-center justify-center lg:justify-end perspective-[2000px] overflow-hidden lg:overflow-visible">
            <motion.div
              className="relative z-10 w-[120%] lg:w-[110%] h-[90%] bg-white dark:bg-zinc-950 rounded-3xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.15)] dark:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] border border-slate-200 dark:border-zinc-800 overflow-hidden flex transform origin-right hover:rotate-0 transition-transform duration-700 ease-out"
              style={{ rotateY: "-12deg", rotateX: "4deg", rotateZ: "-1deg" }}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ rotateY: "0deg", rotateX: "0deg", rotateZ: "0deg" }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Sidebar */}
              <div className="hidden sm:flex w-[200px] border-r border-slate-100 dark:border-zinc-800/80 p-6 flex-col gap-8 bg-slate-50/50 dark:bg-zinc-900/30 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center text-[11px] font-black shadow-sm">
                      R
                    </div>
                    <span className="text-[14px] font-bold text-slate-900 dark:text-white tracking-tight">Ranko Pvt.</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
                </div>
                <div className="space-y-1.5">
                  {['Overview', 'Jobs', 'Candidates', 'Pipeline', 'Team', 'Analytics', 'Settings'].map((item, i) => (
                    <div
                      key={item}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${i === 0
                          ? 'bg-white dark:bg-zinc-800 shadow-sm border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/50'
                        }`}
                    >
                      <div className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-300 dark:bg-zinc-600'}`} />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 p-5 sm:p-8 bg-white dark:bg-zinc-950 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Overview</h3>
                  <button className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-slate-900 rounded-lg text-[12px] font-bold flex items-center gap-2 transition-colors shadow-sm">
                    + Post a Job
                  </button>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  {[
                    { label: 'Open Roles', val: '12', icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-500/10' },
                    { label: 'Candidates', val: '248', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-500/10' },
                    { label: 'Interviews', val: '36', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-500/10' },
                    { label: 'Offers', val: '8', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10' }
                  ].map((stat, i) => (
                    <div key={i} className="p-4 rounded-2xl border border-slate-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/50 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">{stat.val}</span>
                        <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                          <svg className={`w-4 h-4 ${stat.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d={stat.icon} />
                          </svg>
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400">{stat.label}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 flex-1">
                  {/* Recent Candidates */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between mb-5">
                      <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">Recent Candidates</h4>
                    </div>
                    <div className="space-y-4 flex-1">
                      {[
                        { n: 'Vergina Sharley MS', r: 'Senior Frontend Engineer', s: 'Interview', c: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border-purple-200 dark:border-purple-500/30' },
                        { n: 'Ranganathan KP', r: 'Backend Engineer', s: 'Screen', c: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border-blue-200 dark:border-blue-500/30' },
                        { n: 'Sruthi J', r: 'Full Stack Engineer', s: 'Assessment', c: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30' },
                        { n: 'Nithika R', r: 'DevOps Engineer', s: 'Review', c: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 border-orange-200 dark:border-orange-500/30' },
                      ].map((c, i) => (
                        <div key={i} className="flex items-center justify-between group cursor-pointer">
                          <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-slate-200 to-slate-100 dark:from-zinc-800 dark:to-zinc-700 border border-slate-300 dark:border-zinc-600 flex items-center justify-center text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                              {c.n.split(' ')[0][0]}{c.n.split(' ')[1][0]}
                            </div>
                            <div>
                              <p className="text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{c.n}</p>
                              <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">{c.r}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${c.c}`}>{c.s}</span>
                            <span className="hidden sm:block text-[11px] font-medium text-slate-400 dark:text-zinc-500 w-10 text-right">{i + 2}d ago</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[12px] font-bold text-blue-600 dark:text-blue-400 mt-4 cursor-pointer hover:underline inline-flex items-center gap-1">
                      View all candidates
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </p>
                  </div>

                  {/* Pipeline & Time to Hire */}
                  <div className="space-y-6 flex flex-col justify-between">
                    {/* Pipeline */}
                    <div className="p-5 rounded-2xl border border-slate-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/50 shadow-sm">
                      <h4 className="text-[14px] font-bold text-slate-900 dark:text-white mb-5">Pipeline</h4>
                      <div className="flex items-center gap-8">
                        <div className="relative w-24 h-24 shrink-0">
                          <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                            <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-100 dark:text-zinc-800" />
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#6366f1" strokeWidth="12" strokeDasharray="251" strokeDashoffset="100" />
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#3b82f6" strokeWidth="12" strokeDasharray="251" strokeDashoffset="180" className="origin-center rotate-[150deg]" />
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#10b981" strokeWidth="12" strokeDasharray="251" strokeDashoffset="220" className="origin-center rotate-[230deg]" />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-black text-slate-900 dark:text-white leading-none">248</span>
                            <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 mt-1 uppercase tracking-wide">Total</span>
                          </div>
                        </div>
                        <div className="flex-1 space-y-2.5">
                          {[
                            { label: 'Screen', val: '98', color: 'bg-indigo-500' },
                            { label: 'Assessment', val: '64', color: 'bg-blue-500' },
                            { label: 'Interview', val: '56', color: 'bg-purple-500' },
                            { label: 'Offer', val: '20', color: 'bg-orange-500' },
                            { label: 'Hired', val: '10', color: 'bg-emerald-500' }
                          ].map(item => (
                            <div key={item.label} className="flex items-center justify-between text-[12px]">
                              <div className="flex items-center gap-2.5">
                                <span className={`w-2 h-2 rounded-full ${item.color}`} />
                                <span className="font-semibold text-slate-600 dark:text-zinc-300">{item.label}</span>
                              </div>
                              <span className="font-bold text-slate-900 dark:text-white">{item.val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Time to Hire */}
                    <div className="p-5 rounded-2xl border border-slate-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/50 shadow-sm">
                      <h4 className="text-[13px] font-bold text-slate-900 dark:text-white mb-3">Average Time to Hire</h4>
                      <div className="flex items-end justify-between">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">18</p>
                            <span className="text-[15px] font-semibold text-slate-400 dark:text-zinc-500">days</span>
                          </div>
                          <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mt-1">vs last month</p>
                        </div>
                        <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-sm">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                          12% faster
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

      </div>


    </div>
  );
}
