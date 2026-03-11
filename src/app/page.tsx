import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Github, Code2, Users, Zap, Shield, Star, BarChart3, ArrowRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crew — Code-First Developer Hiring",
  description:
    "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords. Browse jobs, build your reputation score.",
  alternates: { canonical: "https://crew.tinobritty.me" },
  openGraph: {
    title: "Crew — Code-First Developer Hiring",
    description:
      "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
    url: "https://crew.tinobritty.me",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Crew",
  url: "https://crew.tinobritty.me",
  description:
    "Code-first developer hiring portal. GitHub signals surface before resumes.",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://crew.tinobritty.me/jobs?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dev");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    <div className="min-h-screen bg-[#0B0F1A] text-white">
      {/* Nav */}
      <nav className="border-b border-white/[0.06] px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <Code2 className="h-6 w-6 text-[#2563EB]" />
          <span className="text-lg font-bold tracking-tight">crew</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/jobs"
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            Browse Jobs
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
          >
            <Github className="h-4 w-4" />
            Sign in with GitHub
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden py-24 px-6">
        {/* Glowing blur blobs */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-[#2563EB]/10 blur-[120px]" />
        <div className="pointer-events-none absolute top-60 right-0 h-[300px] w-[500px] rounded-full bg-[#4F46E5]/8 blur-[100px]" />

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2563EB]/10 border border-[#2563EB]/20 text-[#60A5FA] text-xs font-medium mb-6">
            <Star className="h-3 w-3" />
            Code-first developer hiring
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Hire developers
            <br />
            <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
              by their code
            </span>
          </h1>

          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Crew surfaces GitHub signals before resumes. Recruiters see real
            contributions, stars, and languages. Developers are hired on merit.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] text-white font-semibold hover:bg-[#1d4ed8] transition-all shadow-lg shadow-[#2563EB]/25"
            >
              <Github className="h-5 w-5" />
              Get started with GitHub
            </Link>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/10 text-gray-300 font-semibold hover:border-white/20 hover:text-white transition-all"
            >
              Browse Jobs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold mb-3">
              Built for the way developers{" "}
              <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
                actually work
              </span>
            </h2>
            <p className="text-gray-400">
              No more keyword-matching resumes. Real signals from real code.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-xl bg-[#111827] border border-white/[0.06] p-6 hover:-translate-y-1 transition-transform"
              >
                <div className="h-10 w-10 rounded-lg bg-[#2563EB]/15 flex items-center justify-center mb-4">
                  <f.icon className="h-5 w-5 text-[#60A5FA]" />
                </div>
                <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reputation formula */}
      <section className="py-20 px-6 bg-[#111827]/50 border-y border-white/[0.04]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">
            Reputation{" "}
            <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
              Score
            </span>
          </h2>
          <p className="text-gray-400 mb-8">
            A single number that captures your open source impact.
          </p>
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.06] p-8 font-mono text-lg">
            <span className="text-[#60A5FA]">stars</span>
            <span className="text-gray-500"> x 4 + </span>
            <span className="text-green-400">repos</span>
            <span className="text-gray-500"> x 2 + </span>
            <span className="text-purple-400">followers</span>
            <span className="text-gray-500"> x 3 + </span>
            <span className="text-yellow-400">mergedPRs</span>
          </div>
          <p className="text-xs text-gray-600 mt-4">
            Refreshed automatically when you sync GitHub from your profile.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">
            Ready to get hired{" "}
            <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
              for your code?
            </span>
          </h2>
          <p className="text-gray-400 mb-8">
            Connect your GitHub in seconds. Let your contributions speak for themselves.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1d4ed8] transition-all shadow-xl shadow-[#2563EB]/20 text-lg"
          >
            <Github className="h-5 w-5" />
            Join Crew with GitHub
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] px-6 py-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#2563EB]" />
            <span>crew</span>
          </div>
          <p>Built with Next.js, Prisma, and GitHub OAuth.</p>
        </div>
      </footer>
    </div>
    </>
  );
}

const features = [
  {
    icon: Github,
    title: "GitHub-First Profiles",
    desc: "Your public repos, stars, and languages are your profile. No need to write a bio.",
  },
  {
    icon: BarChart3,
    title: "Reputation Score",
    desc: "A single number calculated from your open source activity — transparent and objective.",
  },
  {
    icon: Code2,
    title: "Skill Matching",
    desc: "Jobs surface based on your actual languages and skills, not keyword-stuffed resumes.",
  },
  {
    icon: Zap,
    title: "Instant Applications",
    desc: "One-click apply. Your profile is already filled out from GitHub. No cover letter needed.",
  },
  {
    icon: Users,
    title: "HR Sees Code First",
    desc: "Recruiters see your contribution graph and top repos before they even see your name.",
  },
  {
    icon: Shield,
    title: "Rate-Limited & Secure",
    desc: "Built-in rate limiting, GitHub OAuth, and zero-trust access control throughout.",
  },
];
