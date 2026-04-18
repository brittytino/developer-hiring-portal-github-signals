import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/dev"],
        disallow: [
          "/api/",
          "/profile",
          "/applications",
          "/hr/",
          "/admin/",
          "/_next/",
        ],
      },
    ],
    sitemap: "https://crew.tinobritty.me/sitemap.xml",
    host: "https://crew.tinobritty.me",
  };
}
