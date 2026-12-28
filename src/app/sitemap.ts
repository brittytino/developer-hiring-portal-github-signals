import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { companySlug } from "@/lib/companies";
import { liveJobsWhere } from "@/lib/jobs";

const BASE_URL = "https://crew.tinobritty.in";

export const revalidate = 3600; // Regenerate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/jobs`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/companies`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.7,
    },
    ...["developers", "hiring-teams", "how-it-works", "help"].map((path) => ({
      url: `${BASE_URL}/${path}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  // Dynamic job pages
  let jobRoutes: MetadataRoute.Sitemap = [];
  let companyRoutes: MetadataRoute.Sitemap = [];
  let devRoutes: MetadataRoute.Sitemap = [];

  try {
    const [jobs, devProfiles] = await Promise.all([
      prisma.job.findMany({
        where: liveJobsWhere(),
        select: { slug: true, company: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.user.findMany({
        where: { role: "candidate", slug: { not: null } },
        select: { slug: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
    ]);

    jobRoutes = jobs.map((job) => ({
      url: `${BASE_URL}/jobs/${job.slug}`,
      lastModified: job.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

    companyRoutes = [...new Set(jobs.map((job) => companySlug(job.company)))].map((slug) => ({
      url: `${BASE_URL}/companies/${slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.6,
    }));

    devRoutes = devProfiles
      .filter((u) => u.slug)
      .map((u) => ({
        url: `${BASE_URL}/dev/${u.slug}`,
        lastModified: u.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }));
  } catch {
    // If DB is unavailable during build, return static routes only
  }

  return [...staticRoutes, ...jobRoutes, ...companyRoutes, ...devRoutes];
}
