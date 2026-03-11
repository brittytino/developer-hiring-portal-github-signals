import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import type { UserRole } from "@prisma/client";
import slugify from "slugify";
import ShortUniqueId from "short-uuid";

function getAdminList() {
  return (process.env.ADMIN_GITHUB_USERNAMES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID!,
      clientSecret: process.env.AUTH_GITHUB_SECRET!,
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
      // For RETURNING users (user.id is the DB cuid), promote to admin if in list.
      // For NEW users this runs before the DB row exists — handled by linkAccount event.
      if (account?.provider === "github") {
        const githubLogin = (profile as { login?: string })?.login?.toLowerCase();
        const adminList = getAdminList();
        if (githubLogin && adminList.includes(githubLogin) && user.email) {
          try {
            // updateMany is safe: 0 rows affected if user doesn't exist yet
            await prisma.user.updateMany({
              where: { email: user.email, role: { not: "admin" } },
              data: { role: "admin" },
            });
          } catch (err) {
            console.error("[auth] signIn admin promotion failed:", err);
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
    // linkAccount fires after user creation when an OAuth account is linked for the first time.
    // This catches brand-new admin users signing up for the first time.
    async linkAccount({ user, account, profile }) {
      if (account.provider === "github") {
        const githubLogin = (profile as { login?: string })?.login?.toLowerCase();
        const adminList = getAdminList();
        if (githubLogin && adminList.includes(githubLogin)) {
          try {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "admin" },
            });
          } catch (err) {
            console.error("[auth] linkAccount admin promotion failed:", err);
          }
        }
      }
    },
    async createUser({ user }) {
      if (!user.id || !user.name) return;
      try {
        const translator = ShortUniqueId.generate();
        const raw = slugify(user.name, { lower: true, strict: true });
        const slug = `${raw}-${translator.slice(0, 8)}`;
        await Promise.all([
          prisma.user.update({
            where: { id: user.id },
            data: { slug },
          }),
          prisma.candidateProfile.create({
            data: {
              userId: user.id,
              githubUsername: user.email?.split("@")[0] ?? undefined,
            },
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
  trustHost: true,
});
