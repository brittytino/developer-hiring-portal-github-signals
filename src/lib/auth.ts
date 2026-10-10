import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import type { UserRole } from "@prisma/client";
import slugify from "slugify";
import ShortUniqueId from "short-uuid";

// Ensure canonical AUTH_URL is set so NextAuth constructs HTTPS callback URLs in production
if (!process.env.AUTH_URL && !process.env.NEXTAUTH_URL) {
  process.env.AUTH_URL =
    process.env.NEXT_PUBLIC_APP_URL || "https://crew.tinobritty.me";
} else if (
  process.env.AUTH_URL?.startsWith("http://crew.tinobritty.me") ||
  (process.env.NODE_ENV === "production" &&
    process.env.AUTH_URL?.startsWith("http://") &&
    !process.env.AUTH_URL.includes("localhost"))
) {
  process.env.AUTH_URL = process.env.AUTH_URL.replace(/^http:/, "https:");
}

function getAdminList() {
  return (process.env.ADMIN_GITHUB_USERNAMES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function syncGitHubProfile(userId: string, githubLogin: string) {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: { repoCount: true, stars: true, followers: true, mergedPRs: true },
  });

  const hasStats =
    profile?.repoCount != null ||
    profile?.stars != null ||
    profile?.followers != null;

  if (hasStats) return;

  const { getGitHubStats, calcReputationScore } = await import("@/lib/github");
  const ghStats = await getGitHubStats(githubLogin);
  const reputationScore = calcReputationScore({
    stars: ghStats.stars,
    repoCount: ghStats.repoCount,
    followers: ghStats.followers,
    mergedPRs: profile?.mergedPRs ?? 0,
  });

  await prisma.candidateProfile.update({
    where: { userId },
    data: {
      repoCount: ghStats.repoCount,
      stars: ghStats.stars,
      followers: ghStats.followers,
      following: ghStats.following,
      topLanguages: ghStats.topLanguages,
      languageBreakdown: ghStats.languageBreakdown as object,
      topRepo: ghStats.topRepo,
      topRepoUrl: ghStats.topRepoUrl,
      topRepoStars: ghStats.topRepoStars,
      pinnedRepos: ghStats.pinnedRepos as object[],
      reputationScore,
      bio: ghStats.bio ?? undefined,
      company: ghStats.company ?? undefined,
      githubBlog: ghStats.blog ?? undefined,
      twitterUrl: ghStats.twitterUsername
        ? `https://twitter.com/${ghStats.twitterUsername}`
        : undefined,
      githubCreatedAt: ghStats.createdAt ?? undefined,
    },
  });
}

if (!process.env.AUTH_SECRET && !process.env.NEXTAUTH_SECRET) {
  console.error(
    "❌ [NextAuth Configuration Error]: Neither AUTH_SECRET nor NEXTAUTH_SECRET is available in process.env! " +
    "In Vercel, variables with the 'Needs Attention' badge are withheld from serverless functions. " +
    "Resolve the 'Needs Attention' badge in Vercel Settings > Environment Variables, then Redeploy."
  );
}

if (
  !process.env.AUTH_GITHUB_ID &&
  !process.env.GITHUB_ID &&
  !process.env.GITHUB_CLIENT_ID
) {
  console.error(
    "❌ [NextAuth Configuration Error]: GitHub Client ID is missing in process.env! Check Vercel Environment Variables."
  );
}

if (
  !process.env.AUTH_GITHUB_SECRET &&
  !process.env.GITHUB_SECRET &&
  !process.env.GITHUB_CLIENT_SECRET
) {
  console.error(
    "❌ [NextAuth Configuration Error]: GitHub Client Secret is missing in process.env! Check Vercel Environment Variables."
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  debug: true,
  adapter: PrismaAdapter(prisma),
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  basePath: "/api/auth",
  useSecureCookies:
    process.env.NODE_ENV === "production" &&
    !process.env.AUTH_URL?.includes("localhost"),
  providers: [
    GitHub({
      clientId:
        process.env.AUTH_GITHUB_ID ||
        process.env.GITHUB_ID ||
        process.env.GITHUB_CLIENT_ID ||
        "",
      clientSecret:
        process.env.AUTH_GITHUB_SECRET ||
        process.env.GITHUB_SECRET ||
        process.env.GITHUB_CLIENT_SECRET ||
        "",
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          scope: "read:user user:email",
        },
      },
    }),
  ],
  session: {
    strategy: "database",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      // Admin promotion for returning users
      if (account?.provider === "github") {
        const githubLogin = (profile as { login?: string })?.login;
        const adminList = getAdminList();
        if (githubLogin && adminList.includes(githubLogin.toLowerCase()) && user.email) {
          try {
            await prisma.user.updateMany({
              where: { email: user.email, role: { not: "admin" } },
              data: { role: "admin" },
            });
          } catch (err) {
            console.error("[auth] signIn admin promotion failed:", err);
          }
        }

        // Fix githubUsername and sync OAuth access token for returning users
        if (githubLogin && user.id) {
          try {
            await prisma.candidateProfile.upsert({
              where: { userId: user.id },
              create: {
                userId: user.id,
                githubUsername: githubLogin,
                ...(account.access_token ? { githubToken: account.access_token } : {}),
              },
              update: {
                githubUsername: githubLogin,
                ...(account.access_token ? { githubToken: account.access_token } : {}),
              },
            });
            await syncGitHubProfile(user.id, githubLogin);
          } catch {
            // non-critical — don't block sign-in
          }
        }
      }
      return true;
    },
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        session.user.role = (user as unknown as { role: UserRole }).role;
        session.user.slug = (user as unknown as { slug: string | null }).slug ?? null;
      }
      return session;
    },
  },
  events: {
    async linkAccount({ user, account, profile }) {
      if (account.provider === "github") {
        const githubLogin = (profile as { login?: string })?.login;
        const adminList = getAdminList();

        // Admin promotion for brand-new users
        if (githubLogin && adminList.includes(githubLogin.toLowerCase())) {
          try {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "admin" },
            });
          } catch (err) {
            console.error("[auth] linkAccount admin promotion failed:", err);
          }
        }

        // Set the correct GitHub username and OAuth token (profile.login is the authoritative source)
        if (githubLogin) {
          try {
            const uid = user.id as string;
            await prisma.candidateProfile.upsert({
              where: { userId: uid },
              create: {
                userId: uid,
                githubUsername: githubLogin,
                ...(account.access_token ? { githubToken: account.access_token } : {}),
              },
              update: {
                githubUsername: githubLogin,
                ...(account.access_token ? { githubToken: account.access_token } : {}),
              },
            });

            // Trigger initial GitHub stats sync for new users
            try {
              await syncGitHubProfile(uid, githubLogin);
            } catch (syncErr) {
              console.error("[auth] linkAccount github sync failed:", syncErr);
            }
          } catch (err) {
            console.error("[auth] linkAccount profile update failed:", err);
          }
        }
      }
    },
    async createUser({ user }) {
      if (!user.id) return;
      try {
        const raw = user.name ? slugify(user.name, { lower: true, strict: true }) : "dev";
        const translator = ShortUniqueId.generate();
        const slug = `${raw}-${translator.slice(0, 8)}`;
        await Promise.all([
          prisma.user.update({
            where: { id: user.id },
            data: { slug },
          }),
          // Do NOT set githubUsername here — it'll be set correctly in linkAccount
          // using profile.login (the authoritative GitHub login field)
          prisma.candidateProfile.upsert({
            where: { userId: user.id },
            create: { userId: user.id },
            update: {},
          }),
        ]);
      } catch (err) {
        console.error("[auth] createUser event failed:", err);
      }
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
