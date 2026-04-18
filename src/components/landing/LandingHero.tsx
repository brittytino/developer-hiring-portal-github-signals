"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Link from "next/link";
import { Github, ArrowUpRight } from "lucide-react";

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
      style={{
        height: "100dvh",
        background:
          "radial-gradient(80% 55% at 20% 20%, rgba(37,99,235,0.14) 0%, transparent 65%), radial-gradient(70% 60% at 80% 0%, rgba(14,165,233,0.12) 0%, transparent 60%), var(--bg)",
      }}
    >
      {/* Dot grid texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: "radial-gradient(var(--hero-grid) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Blue radial bloom — centered, soft */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 55% 52%, rgba(37,99,235,0.12) 0%, transparent 100%)",
        }}
      />

      {/* Vignette — darkens edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 50%, var(--hero-vignette) 100%)",
        }}
      />

      {/* ─── NAV ─── */}
      <nav className="gsap-nav relative z-10 flex items-center justify-between px-8 md:px-14 py-6 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-bold tracking-tight" style={{ color: "var(--text)" }}>
            crew
          </span>
        </div>

        <div className="flex items-center gap-5">
          <Link
            href="/jobs"
            className="text-[13px] transition-colors tracking-wide"
            style={{ color: "var(--muted-2)" }}
          >
            Browse jobs
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-1.5 text-[13px] font-medium rounded-lg px-4 py-2 border transition-all"
            style={{
              color: "var(--text-2)",
              borderColor: "var(--border)",
              background: "var(--surface-2)",
            }}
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
          <span className="text-[10px] md:text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: "var(--blue)" }}>
            Code&#x2011;first hiring
          </span>
        </div>

        {/* Headline with clip-reveal per line */}
        <h1 className="font-extrabold leading-[1.03] tracking-tight select-none">
          {/* Line 1 */}
          <div className="overflow-hidden pb-1">
            <div className="gsap-line1 text-[58px] sm:text-[76px] md:text-[96px] lg:text-[112px]" style={{ color: "var(--text)" }}>
              Hired for
            </div>
          </div>
          {/* Line 2 — gradient */}
          <div className="overflow-hidden pb-1">
            <div
              className="gsap-line2 text-[58px] sm:text-[76px] md:text-[96px] lg:text-[112px] italic"
              style={{
                background: "linear-gradient(105deg, #60A5FA 0%, #818CF8 55%, #F59E0B 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              what you ship.
            </div>
          </div>
        </h1>

        {/* Subtitle */}
        <p className="gsap-sub mt-7 md:mt-9 text-[15px] md:text-[17px] leading-[1.7] max-w-[460px]" style={{ color: "var(--muted-2)" }}>
          One GitHub login for candidates and verified hiring teams.
          <br />
          Hiring access is manually reviewed before any job goes live.
        </p>

        {/* CTAs */}
        <div className="gsap-ctas mt-9 md:mt-11 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/login"
            className="flex items-center gap-2.5 px-6 py-[13px] text-[13.5px] font-semibold text-white rounded-xl transition-all"
            style={{
              background: "linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #38bdf8 100%)",
              boxShadow: "0 18px 30px rgba(37,99,235,0.28)",
            }}
          >
            <Github className="h-[15px] w-[15px]" />
            Continue with GitHub
            <ArrowUpRight className="h-[13px] w-[13px] -mr-0.5" />
          </Link>
          <Link
            href="/jobs"
            className="flex items-center gap-2 px-6 py-[13px] text-[13.5px] font-medium rounded-xl transition-all"
            style={{ color: "var(--muted-2)", border: "1px solid var(--border)" }}
          >
            Explore open roles
          </Link>
        </div>
      </main>

      {/* ─── BOTTOM STRIP ─── */}
      <div className="gsap-strip relative z-10 border-t border-white/[0.05] py-4 px-8 md:px-14 flex-shrink-0">
        <div className="flex items-center justify-center gap-10 md:gap-20">
          {[
            ["GitHub-first", "single account for all users"],
            ["Verified hiring", "manual admin approval"],
            ["Real signal", "code over keywords"],
          ].map(([title, sub]) => (
            <div key={title} className="hidden sm:flex flex-col items-center gap-0.5">
              <span className="text-[12px] font-semibold" style={{ color: "var(--text-2)" }}>{title}</span>
              <span className="text-[10px]" style={{ color: "var(--muted)" }}>{sub}</span>
            </div>
          ))}
          {/* Mobile: single inline line */}
          <p className="sm:hidden text-[11px] tracking-wide" style={{ color: "var(--muted)" }}>
            GitHub-first &nbsp;·&nbsp; Verified hiring &nbsp;·&nbsp; Real signal
          </p>
        </div>
      </div>
    </div>
  );
}
