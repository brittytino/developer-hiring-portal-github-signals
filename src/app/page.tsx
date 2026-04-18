import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LandingHero } from "@/components/landing/LandingHero";

export const metadata: Metadata = {
  title: "Crew — Code-First Developer Hiring",
  description:
    "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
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
  description: "Code-first developer hiring portal. GitHub signals surface before resumes.",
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
  if (session?.user) {
    const role = session.user.role;
    if (role === "hr" || role === "admin") redirect("/hr/dashboard");
    else redirect("/dev");
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingHero />
    </>
  );
}
