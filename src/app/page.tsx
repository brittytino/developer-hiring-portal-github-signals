import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LandingHero } from "@/components/landing/LandingHero";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Crew — Code-First Developer Hiring",
  description:
    "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
  alternates: { canonical: "https://crew.tinobritty.in" },
  openGraph: {
    title: "Crew — Code-First Developer Hiring",
    description:
      "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
    url: "https://crew.tinobritty.in",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Crew",
  url: "https://crew.tinobritty.in",
  description: "Code-first developer hiring portal. GitHub signals surface before resumes.",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://crew.tinobritty.in/jobs?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) {
    const role = session.user.role;
    if (role === "hr" || role === "admin") redirect("/hr/dashboard");
    else redirect("/dev");
  }

  let jobsCount = 0;
  let devsCount = 0;
  let recentAvatars: { image: string | null }[] = [];

  try {
    [jobsCount, devsCount, recentAvatars] = await Promise.all([
      prisma.job.count({ where: { status: "live" } }),
      prisma.user.count({ where: { role: "candidate" } }),
      prisma.user.findMany({
        where: { role: "candidate", image: { not: null } },
        select: { image: true },
        take: 4,
        orderBy: { createdAt: "desc" },
      }),
    ]);
  } catch (error) {
    // Gracefully handle DB connection errors during build/dev
    console.error("Failed to fetch landing stats:", error);
  }

  const avatars = recentAvatars.map(u => u.image).filter(Boolean) as string[];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingHero jobsCount={jobsCount} devsCount={devsCount} avatars={avatars} />
    </>
  );
}
