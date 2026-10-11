"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, ArrowRight, Instagram, Twitter } from "lucide-react";

interface LandingHeroProps {
  jobsCount?: number;
  devsCount?: number;
  avatars?: string[];
}

export function LandingHero({ jobsCount = 0, devsCount = 0, avatars = [] }: LandingHeroProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fadingOutRef = useRef<boolean>(false);
  const animationFrameRef = useRef<number | null>(null);
  const currentOpacityRef = useRef<number>(0);
  const loopTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const cancelActiveFade = () => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  const fadeTo = (targetOpacity: number, duration: number = 500, onComplete?: () => void) => {
    cancelActiveFade();
    const video = videoRef.current;
    if (!video) return;

    const startOpacity = currentOpacityRef.current;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const newOpacity = startOpacity + (targetOpacity - startOpacity) * progress;

      currentOpacityRef.current = newOpacity;
      if (videoRef.current) {
        videoRef.current.style.opacity = newOpacity.toString();
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(step);
      } else {
        animationFrameRef.current = null;
        if (onComplete) onComplete();
      }
    };

    animationFrameRef.current = requestAnimationFrame(step);
  };

  const startFadeIn = () => {
    fadingOutRef.current = false;
    fadeTo(1, 500);
  };

  const startFadeOut = () => {
    fadingOutRef.current = true;
    fadeTo(0, 500);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Start completely invisible (no snapping)
    video.style.opacity = "0";
    currentOpacityRef.current = 0;

    let hasStarted = false;
    const handleCanPlay = () => {
      if (hasStarted) return;
      hasStarted = true;
      video
        .play()
        .then(() => {
          startFadeIn();
        })
        .catch(() => {
          startFadeIn();
        });
    };

    const handleTimeUpdate = () => {
      if (!video.duration || isNaN(video.duration)) return;
      const remaining = video.duration - video.currentTime;
      if (remaining <= 0.55 && !fadingOutRef.current) {
        startFadeOut();
      }
    };

    const handleEnded = () => {
      cancelActiveFade();
      currentOpacityRef.current = 0;
      if (videoRef.current) {
        videoRef.current.style.opacity = "0";
      }

      if (loopTimeoutRef.current) {
        clearTimeout(loopTimeoutRef.current);
      }

      loopTimeoutRef.current = setTimeout(() => {
        const v = videoRef.current;
        if (!v) return;
        v.currentTime = 0;
        v.play()
          .then(() => {
            startFadeIn();
          })
          .catch(() => {
            startFadeIn();
          });
      }, 100);
    };

    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);

    if (video.readyState >= 2) {
      handleCanPlay();
    }

    return () => {
      cancelActiveFade();
      if (loopTimeoutRef.current) {
        clearTimeout(loopTimeoutRef.current);
      }
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
    };
  }, []);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    router.push(`/login?email=${encodeURIComponent(email.trim())}`);
  };

  return (
    <div className="relative min-h-screen h-[100dvh] w-full bg-black overflow-hidden flex flex-col justify-between selection:bg-white/20 selection:text-white">
      {/* Background Looping Video Layer */}
      <video
        ref={videoRef}
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_115001_bcdaa3b4-03de-47e7-ad63-ae3e392c32d4.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover translate-y-[17%] pointer-events-none"
      />

      {/* Subtle Dark Vignette Overlay for Crisp Readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70 pointer-events-none z-[1]" />

      {/* Hero Content Area */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pt-24 pb-8 text-center -translate-y-[8%] md:-translate-y-[12%]">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase text-white/70 mb-5 border border-white/10 bg-white/[0.03] backdrop-blur-sm">
          CODE-FIRST HIRING
        </div>

        {/* Heading in Instrument Serif */}
        <h1
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white mb-6 sm:mb-8 tracking-tight whitespace-normal sm:whitespace-nowrap leading-tight font-serif"
          style={{ fontFamily: "'Instrument Serif', serif" }}
        >
          Get Hired for <span className="italic font-normal">What You Build.</span>
        </h1>

        {/* Hero Form & Actions Container */}
        <div className="max-w-xl w-full space-y-4">
          {/* Email Input Bar */}
          <form
            onSubmit={handleEmailSubmit}
            className="liquid-glass rounded-full pl-6 pr-2 py-2 flex items-center gap-3 w-full"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full bg-transparent text-white placeholder:text-white/40 text-base outline-none border-none ring-0 focus:ring-0 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit"
              className="bg-white rounded-full p-3 text-black hover:bg-white/90 active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {/* Subtitle Text */}
          <p className="text-white text-sm leading-relaxed px-4">
            Crew connects open source developers with verified engineering teams. GitHub signals surface before resumes. One login, real opportunities, zero noise.
          </p>

          {/* Manifesto Button */}
          <div className="flex justify-center pt-1">
            <Link
              href="/how-it-works"
              className="liquid-glass rounded-full px-8 py-3 text-white text-sm font-medium hover:bg-white/5 transition-colors inline-block"
            >
              Read the Manifesto
            </Link>
          </div>

          {/* Social Proof / Live Counts */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-white/60">
            <div className="flex -space-x-2">
              {avatars && avatars.length > 0 ? (
                avatars.slice(0, 4).map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={url}
                    alt="Developer avatar"
                    className="w-6 h-6 rounded-full border border-white/20 object-cover"
                  />
                ))
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://i.pravatar.cc/100?img=33" alt="Dev" className="w-6 h-6 rounded-full border border-white/20" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://i.pravatar.cc/100?img=47" alt="Dev" className="w-6 h-6 rounded-full border border-white/20" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://i.pravatar.cc/100?img=12" alt="Dev" className="w-6 h-6 rounded-full border border-white/20" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="https://i.pravatar.cc/100?img=68" alt="Dev" className="w-6 h-6 rounded-full border border-white/20" />
                </>
              )}
            </div>
            <span>
              Join {devsCount > 0 ? devsCount.toLocaleString() : "12,500+"}+ developers · {jobsCount > 0 ? jobsCount : "40+"} verified roles
            </span>
          </div>
        </div>
      </div>

      {/* Social Icons Footer */}
      <footer className="relative z-10 flex justify-center gap-4 pb-12">
        <a
          href="https://instagram.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="liquid-glass rounded-full p-4 text-white/80 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center"
        >
          <Instagram className="w-5 h-5" />
        </a>
        <a
          href="https://twitter.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Twitter"
          className="liquid-glass rounded-full p-4 text-white/80 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center"
        >
          <Twitter className="w-5 h-5" />
        </a>
        <a
          href="https://crew.tinobritty.me"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Globe"
          className="liquid-glass rounded-full p-4 text-white/80 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center"
        >
          <Globe className="w-5 h-5" />
        </a>
      </footer>
    </div>
  );
}
