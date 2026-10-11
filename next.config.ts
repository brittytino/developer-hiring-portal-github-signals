import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prevent pg and prisma from being bundled — use native Node.js modules
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],

  // Crew is free for everyone — send old pricing links to the hiring-teams page.
  async redirects() {
    return [{ source: "/pricing", destination: "/hiring-teams", permanent: true }];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
    ],
  },
};

export default nextConfig;
