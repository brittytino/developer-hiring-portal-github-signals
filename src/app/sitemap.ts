import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

const BASE_URL = "https://crew.tinobritty.me";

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
  ];

  // Dynamic job pages
  let jobRoutes: MetadataRoute.Sitemap = [];
  let devRoutes: MetadataRoute.Sitemap = [];

  try {
    const [jobs, devProfiles] = await Promise.all([
      prisma.job.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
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

  return [...staticRoutes, ...jobRoutes, ...devRoutes];
}
