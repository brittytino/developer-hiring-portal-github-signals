"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Link from "next/link";
import { Github, Zap, ArrowUpRight } from "lucide-react";

export function LandingHero() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Set all elements invisible before timeline runs (prevents flash)
      gsap.set(".gsap-nav", { y: -24, opacity: 0 });
      gsap.set(".gsap-badge", { y: 20, opacity: 0 });
      gsap.set(".gsap-line1", { yPercent: 110, opacity: 0 });
      gsap.set(".gsap-line2", { yPercent: 110, opacity: 0 });
      gsap.set(".gsap-sub", { y: 28, opacity: 0 });
      gsap.set(".gsap-ctas", { y: 22, opacity: 0 });
      gsap.set(".gsap-strip", { opacity: 0 });

      const tl = gsap.timeline({ delay: 0.08, defaults: { ease: "power3.out" } });

      tl.to(".gsap-nav", { y: 0, opacity: 1, duration: 0.55 })
        .to(".gsap-badge", { y: 0, opacity: 1, duration: 0.45 }, "-=0.2")
        .to(".gsap-line1", { yPercent: 0, opacity: 1, duration: 0.8 }, "-=0.15")
        .to(".gsap-line2", { yPercent: 0, opacity: 1, duration: 0.8 }, "-=0.6")
        .to(".gsap-sub", { y: 0, opacity: 1, duration: 0.5 }, "-=0.35")
        .to(".gsap-ctas", { y: 0, opacity: 1, duration: 0.5 }, "-=0.3")
        .to(".gsap-strip", { opacity: 1, duration: 0.45 }, "-=0.15");
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="relative flex flex-col overflow-hidden"
      style={{ height: "100dvh", background: "#030812" }}
    >
      {/* Dot grid texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.042) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Blue radial bloom — centered, soft */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 52%, rgba(37,99,235,0.14) 0%, transparent 100%)",
        }}
      />

      {/* Vignette — darkens edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 50%, rgba(3,8,18,0.7) 100%)",
        }}
      />

      {/* ─── NAV ─── */}
      <nav className="gsap-nav relative z-10 flex items-center justify-between px-8 md:px-14 py-6 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB]"
            style={{ boxShadow: "0 0 18px rgba(37,99,235,0.55)" }}
          >
            <Zap className="h-4 w-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white">crew</span>
        </div>

        <div className="flex items-center gap-5">
          <Link
            href="/jobs"
            className="text-[13px] text-[#4B5563] hover:text-[#94A3B8] transition-colors tracking-wide"
          >
            Browse jobs
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-1.5 text-[13px] font-medium text-white/60 rounded-lg px-4 py-2 border border-white/[0.09] hover:text-white hover:border-white/[0.2] hover:bg-white/[0.04] transition-all"
          >
            <Github className="h-3.5 w-3.5" />
            Sign in
          </Link>
        </div>
      </nav>

      {/* ─── HERO BODY ─── */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        {/* Eyebrow badge */}
        <div className="gsap-badge flex items-center gap-2.5 mb-9 md:mb-11">
          <span
            className="h-[5px] w-[5px] rounded-full bg-[#3B82F6] animate-pulse"
            style={{ boxShadow: "0 0 8px #3B82F6" }}
          />
          <span className="text-[10px] md:text-[11px] uppercase tracking-[0.22em] text-[#3B82F6] font-semibold">
            Code&#x2011;first hiring
          </span>
        </div>

        {/* Headline with clip-reveal per line */}
        <h1 className="font-extrabold leading-[1.03] tracking-tight select-none">
          {/* Line 1 */}
          <div className="overflow-hidden pb-1">
            <div className="gsap-line1 text-[58px] sm:text-[76px] md:text-[96px] lg:text-[112px] text-white">
              Hired for
            </div>
          </div>
          {/* Line 2 — gradient */}
          <div className="overflow-hidden pb-1">
            <div
              className="gsap-line2 text-[58px] sm:text-[76px] md:text-[96px] lg:text-[112px] italic"
              style={{
                background: "linear-gradient(105deg, #60A5FA 0%, #818CF8 48%, #C084FC 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              what you ship.
            </div>
          </div>
        </h1>

        {/* Subtitle */}
        <p className="gsap-sub mt-7 md:mt-9 text-[15px] md:text-[17px] text-[#475569] leading-[1.7] max-w-[340px]">
          Your GitHub profile replaces the resume.
          <br />
          No keywords. No cover letters.
        </p>

        {/* CTAs */}
        <div className="gsap-ctas mt-9 md:mt-11 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/login"
            className="flex items-center gap-2.5 px-6 py-[13px] text-[13.5px] font-semibold text-white bg-[#2563EB] rounded-xl transition-all"
            style={{
              boxShadow: "0 0 28px rgba(37,99,235,0.42), 0 1px 0 rgba(255,255,255,0.1) inset",
            }}
          >
            <Github className="h-[15px] w-[15px]" />
            Get started free
            <ArrowUpRight className="h-[13px] w-[13px] -mr-0.5" />
          </Link>
          <Link
            href="/jobs"
            className="flex items-center gap-2 px-6 py-[13px] text-[13.5px] font-medium text-[#6B7280] border border-white/[0.07] rounded-xl hover:text-[#94A3B8] hover:border-white/[0.14] transition-all"
          >
            Explore open roles
          </Link>
        </div>
      </main>

      {/* ─── BOTTOM STRIP ─── */}
      <div className="gsap-strip relative z-10 border-t border-white/[0.05] py-4 px-8 md:px-14 flex-shrink-0">
        <div className="flex items-center justify-center gap-10 md:gap-20">
          {[
            ["GitHub-first", "zero resume required"],
            ["One-click", "instant apply"],
            ["Real signal", "code over keywords"],
          ].map(([title, sub]) => (
            <div key={title} className="hidden sm:flex flex-col items-center gap-0.5">
              <span className="text-[12px] font-semibold text-white/50">{title}</span>
              <span className="text-[10px] text-white/18" style={{ color: "rgba(255,255,255,0.18)" }}>{sub}</span>
            </div>
          ))}
          {/* Mobile: single inline line */}
          <p className="sm:hidden text-[11px] text-white/20 tracking-wide">
            GitHub-first &nbsp;·&nbsp; No resumes &nbsp;·&nbsp; Real signal
          </p>
        </div>
      </div>
    </div>
  );
}
