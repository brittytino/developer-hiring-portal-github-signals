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

          {/* Right Column (Dashboard Graphic) */}
          <div className="w-full lg:w-[55%] relative h-[300px] sm:h-[420px] lg:h-[650px] flex items-center justify-center lg:justify-end perspective-1000 overflow-hidden lg:overflow-visible">
            <motion.div
              className="relative z-10 w-[120%] lg:w-[110%] h-[90%] bg-[var(--surface)] rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] border border-[var(--border)] overflow-hidden flex transform rotate-[-2deg] hover:rotate-0 transition-transform duration-700 ease-out"
              initial={{ opacity: 0, x: 50, rotateY: -10 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
            >
              {/* Sidebar */}
              <div className="hidden sm:flex w-[180px] border-r border-[var(--border)]/50 p-6 flex flex-col gap-8 bg-[var(--surface-2)]/30 dark:bg-transparent shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-[var(--text)] text-[var(--bg)] flex items-center justify-center text-[10px] font-bold">R</div>
                    <span className="text-[13px] font-bold text-[var(--text)]">Ranko Pvt Ltd.</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[var(--muted-2)]" />
                </div>
                <div className="space-y-1">
                  {['Overview', 'Jobs', 'Candidates', 'Pipeline', 'Team', 'Analytics', 'Settings'].map((item, i) => (
                    <div key={item} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium ${i === 0 ? 'bg-[var(--surface-2)] text-[var(--text)]' : 'text-[var(--muted)] hover:text-[var(--text)]'}`}>
                      <div className={`w-4 h-4 rounded-sm ${i === 0 ? 'bg-[var(--text)]' : 'bg-[var(--surface-3)]'}`} />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 p-4 sm:p-8 bg-[var(--surface)] overflow-hidden">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-[var(--text)]">Overview</h3>
                  <div className="px-4 py-2 bg-[var(--text)] text-[var(--bg)] rounded-lg text-[12px] font-bold flex items-center gap-2">
                    + Post a Job
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  {[
                    { label: 'Open Roles', val: '12', icon: '📋' },
                    { label: 'Candidates', val: '248', icon: '👥' },
                    { label: 'Interviews', val: '36', icon: '📅' },
                    { label: 'Offers', val: '8', icon: '✓' }
                  ].map((stat, i) => (
                    <div key={i} className="p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/30 dark:bg-transparent flex flex-col justify-between">
                       <div className="flex justify-between items-start mb-2">
                         <span className="text-2xl sm:text-3xl font-bold text-[var(--text)]">{stat.val}</span>
                         <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-[var(--surface)] shadow-sm flex items-center justify-center text-[10px]">{stat.icon}</span>
                       </div>
                       <span className="text-[10px] sm:text-[12px] font-medium text-[var(--muted)]">{stat.label}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8">
                  {/* Recent Candidates */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-[13px] font-bold text-[var(--text)]">Recent Candidates</h4>
                    </div>
                    <div className="space-y-4">
                      {[
                        { n: 'Vergina Sharley MS', r: 'Senior Frontend Engineer', s: 'Interview', c: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
                        { n: 'Ranganathan KP', r: 'Backend Engineer', s: 'Screen', c: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
                        { n: 'Sruthi J', r: 'Full Stack Engineer', s: 'Assessment', c: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
                        { n: 'Nithika R', r: 'DevOps Engineer', s: 'Review', c: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
                      ].map((c, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)]" />
                            <div>
                              <p className="text-[13px] font-bold text-[var(--text)]">{c.n}</p>
                              <p className="text-[11px] text-[var(--muted)]">{c.r}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-1 rounded text-[10px] font-bold ${c.c}`}>{c.s}</span>
                            <span className="text-[11px] text-[var(--muted-2)]">{i + 2}d ago</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[12px] font-bold text-[var(--text)] mt-6 cursor-pointer hover:underline">View all candidates →</p>
                  </div>
                  
                  {/* Pipeline */}
                  <div className="space-y-6">
                    <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-[var(--border)]">
                      <h4 className="text-[13px] font-bold text-[var(--text)] mb-4">Pipeline</h4>
                      <div className="flex items-center gap-6">
                        <div className="w-24 h-24 rounded-full border-[6px] border-indigo-500 border-r-emerald-500 border-b-orange-500 flex items-center justify-center">
                          <div className="text-center">
                            <p className="text-lg font-bold text-[var(--text)] leading-none">248</p>
                            <p className="text-[10px] text-[var(--muted)]">Total</p>
                          </div>
                        </div>
                        <div className="flex-1 space-y-2">
                           <div className="flex items-center justify-between text-[11px]"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-indigo-500"/>Screen</div><span className="font-bold text-[var(--text-2)]">98</span></div>
                           <div className="flex items-center justify-between text-[11px]"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500"/>Assessment</div><span className="font-bold text-[var(--text-2)]">64</span></div>
                           <div className="flex items-center justify-between text-[11px]"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-500"/>Interview</div><span className="font-bold text-[var(--text-2)]">56</span></div>
                           <div className="flex items-center justify-between text-[11px]"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-500"/>Offer</div><span className="font-bold text-[var(--text-2)]">20</span></div>
                           <div className="flex items-center justify-between text-[11px]"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500"/>Hired</div><span className="font-bold text-[var(--text-2)]">10</span></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-[var(--border)]">
                      <h4 className="text-[13px] font-bold text-[var(--text)] mb-2">Time to Hire</h4>
                      <div className="flex items-end justify-between">
                         <div>
                           <p className="text-3xl font-bold text-[var(--text)]">18 <span className="text-[14px] text-[var(--muted)] font-normal">days</span></p>
                           <p className="text-[10px] text-[var(--muted-2)] mt-1">vs last month</p>
                         </div>
                         <div className="px-2 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded text-[10px] font-bold flex items-center gap-1">
                           ↓ 12%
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
