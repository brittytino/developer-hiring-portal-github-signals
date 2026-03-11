import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import type { UserRole } from "@prisma/client";
import slugify from "slugify";
import ShortUniqueId from "short-uuid";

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
      // Bootstrap: auto-promote GitHub usernames listed in ADMIN_GITHUB_USERNAMES to admin.
      // This runs on every sign-in so admins are always correctly promoted.
      if (account?.provider === "github" && user.id) {
        const githubLogin = (profile as { login?: string })?.login?.toLowerCase();
        const adminList = (process.env.ADMIN_GITHUB_USERNAMES ?? "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (githubLogin && adminList.includes(githubLogin)) {
          const current = await prisma.user.findUnique({
            where: { id: user.id },
            select: { role: true },
          });
          if (current && current.role !== "admin") {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "admin" },
            });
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
