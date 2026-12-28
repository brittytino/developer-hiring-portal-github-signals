import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { encryptToken } from "@/lib/token-crypto";
import type { UserRole } from "@prisma/client";
import slugify from "slugify";
import { generate as generateShortId } from "short-uuid";

// Ensure canonical AUTH_URL is set so NextAuth constructs HTTPS callback URLs in production
if (!process.env.AUTH_URL && !process.env.NEXTAUTH_URL) {
  process.env.AUTH_URL =
    process.env.NEXT_PUBLIC_APP_URL || "https://crew.tinobritty.in";
} else if (
  process.env.AUTH_URL?.startsWith("http://crew.tinobritty.in") ||
  (process.env.NODE_ENV === "production" &&
    process.env.AUTH_URL?.startsWith("http://") &&
    !process.env.AUTH_URL.includes("localhost"))
) {
  process.env.AUTH_URL = process.env.AUTH_URL.replace(/^http:/, "https:");
}

// Auth.js collapses every non-client-safe failure (GitHub token errors, PKCE/state
// check failures, adapter errors) into `error=Configuration`. Capture the real
// cause so the route handler can surface it instead of a generic message.
let lastAuthErrorReason: string | null = null;

export function consumeAuthErrorReason() {
  const reason = lastAuthErrorReason;
  lastAuthErrorReason = null;
  return reason;
}

type ErrorLike = Error & {
  type?: string;
  error?: string;
  error_description?: string;
  cause?: unknown;
};

function describeAuthError(error: ErrorLike): string {
  const cause = (error.cause ?? {}) as { err?: ErrorLike; body?: { error?: string } };
  const inner = cause.err ?? error;
  const innerCause = (inner.cause ?? {}) as {
    error?: string;
    body?: { error?: string };
    parameters?: URLSearchParams;
  };
  const providerError =
    inner.error ?? cause.body?.error ?? innerCause.error ?? innerCause.body?.error;
  const receivedIss = innerCause.parameters?.get?.("iss");
  const parts = [
    error.type ?? error.name,
    inner !== error ? inner.name : null,
    providerError ?? inner.message,
    receivedIss ? `received iss=${receivedIss}` : null,
  ].filter(Boolean);
  return parts.join(": ").replace(/\s+/g, " ").slice(0, 240);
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

  const { getGitHubStats } = await import("@/lib/github");
  const { computeSignalScore } = await import("@/lib/scoring");
  const ghStats = await getGitHubStats(githubLogin);
  const { score: reputationScore } = computeSignalScore({
    stars: ghStats.stars,
    repoCount: ghStats.repoCount,
    followers: ghStats.followers,
    mergedPRs: profile?.mergedPRs ?? 0,
    languageCount: ghStats.topLanguages.length,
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

// Cast: the global `omit` on candidateProfile changes the client type; the adapter only
// touches users/accounts/sessions, so this is safe.
const baseAdapter = PrismaAdapter(prisma as unknown as Parameters<typeof PrismaAdapter>[0]);

// Encrypt the GitHub sign-in token before a new account is saved.
const adapter: typeof baseAdapter = {
  ...baseAdapter,
  async linkAccount(account) {
    const access_token = account.access_token ? encryptToken(account.access_token) ?? undefined : undefined;
    await baseAdapter.linkAccount!({ ...account, access_token });
  },
};

const nextAuth = NextAuth({
  // Debug output includes access tokens and PKCE values — opt in explicitly only.
  debug: process.env.AUTH_DEBUG === "true",
  logger: {
    error(error) {
      lastAuthErrorReason = describeAuthError(error as ErrorLike);
      console.error(`[auth][error] ${lastAuthErrorReason}`);
      const cause = (error as ErrorLike).cause as { err?: Error } | undefined;
      console.error(cause?.err ?? error);
    },
  },
  adapter,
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
      // GitHub now returns an RFC 9207 `iss` parameter on the OAuth callback. Without an
      // explicit issuer Auth.js compares it against "https://authjs.dev" and rejects
      // every sign-in with error=Configuration.
      issuer: "https://github.com/login/oauth",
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

        // Fix githubUsername and sync OAuth access token for returning users.
        // For first-time sign-ins `user.id` is a temporary id that doesn't exist in the
        // DB yet — the linkAccount event handles those users instead.
        if (githubLogin && user.id) {
          try {
            const existing = await prisma.user.findUnique({
              where: { id: user.id },
              select: { id: true },
            });
            if (!existing) return true;
            await prisma.candidateProfile.upsert({
              where: { userId: user.id },
              create: { userId: user.id, githubUsername: githubLogin },
              update: { githubUsername: githubLogin },
            });
            // Keep the stored sign-in (OAuth) token fresh on the Account row. The profile's
            // githubToken field is reserved for a personal token the candidate adds themselves.
            if (account.access_token) {
              await prisma.account.updateMany({
                where: { provider: "github", providerAccountId: account.providerAccountId },
                data: {
                  access_token: encryptToken(account.access_token),
                  scope: account.scope ?? undefined,
                  token_type: account.token_type ?? undefined,
                },
              });
            }
            await syncGitHubProfile(user.id, githubLogin);
          } catch {
            // non-critical — don't block sign-in
          }
        }
      }
      return true;
    },
    async session({ session, user }) {
      // Build the payload explicitly: with database sessions the incoming `session`
      // also carries the raw DB row (incl. sessionToken), which must not reach the client.
      const dbUser = user as unknown as { role: UserRole; slug: string | null };
      return {
        expires: session.expires,
        user: {
          id: user.id,
          name: user.name ?? null,
          email: user.email,
          image: user.image ?? null,
          role: dbUser.role,
          slug: dbUser.slug ?? null,
        },
      };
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

        // Set the correct GitHub username (profile.login is the authoritative source).
        // The OAuth token itself is stored on the Account row by the adapter.
        if (githubLogin) {
          try {
            const uid = user.id as string;
            await prisma.candidateProfile.upsert({
              where: { userId: uid },
              create: { userId: uid, githubUsername: githubLogin },
              update: { githubUsername: githubLogin },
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
        const translator = generateShortId();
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

export const { handlers, signIn, signOut } = nextAuth;

const isConfigured = Boolean(
  process.env.DATABASE_URL && (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)
);

// Before the variables are set, treat everyone as signed out so the public pages still load.
const signedOutAuth = (handler?: unknown) =>
  typeof handler === "function"
    ? (req: object, ctx: unknown) => handler(Object.assign(req, { auth: null }), ctx)
    : Promise.resolve(null);

export const auth = (isConfigured ? nextAuth.auth : signedOutAuth) as typeof nextAuth.auth;
