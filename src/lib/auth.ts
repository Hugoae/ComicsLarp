import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { isAuthConfigured, isDatabaseConfigured } from "@/lib/env";

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  initials: string;
  role: "MEMBER" | "ADMIN";
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function sanitizeUsername(raw: string, fallbackId: string): string {
  const base = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 24);
  return base.length >= 2 ? base : `member_${fallbackId.slice(0, 6)}`;
}

function createAuthInstance() {
  const db = getDb();

  return betterAuth({
    database: prismaAdapter(db, {
      provider: "postgresql",
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    // Leave BETTER_AUTH_URL unset on Vercel Previews so Better Auth infers the host automatically
    baseURL: process.env.BETTER_AUTH_URL || undefined,
    trustedOrigins: ["https://*.vercel.app"],
    socialProviders: {
      discord: {
        clientId: process.env.DISCORD_CLIENT_ID ?? "",
        clientSecret: process.env.DISCORD_CLIENT_SECRET ?? "",
      },
    },
    user: {
      additionalFields: {
        username: {
          type: "string",
          required: false,
        },
        bio: {
          type: "string",
          required: false,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "MEMBER",
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            let candidate = sanitizeUsername(
              user.name || user.email.split("@")[0] || "member",
              Date.now().toString(36)
            );
            const conflict = await db.user.findUnique({
              where: { username: candidate },
              select: { id: true },
            });
            if (conflict) {
              candidate = `${candidate}_${Math.random().toString(36).slice(2, 6)}`;
            }
            const existingCount = await db.user.count();
            return {
              data: {
                ...user,
                username: candidate,
                role: existingCount === 0 ? "ADMIN" : "MEMBER",
              },
            };
          },
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

type BetterAuthInstance = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as unknown as {
  betterAuthInstance: BetterAuthInstance | undefined;
};

export function getAuth(): BetterAuthInstance {
  if (!globalForAuth.betterAuthInstance) {
    globalForAuth.betterAuthInstance = createAuthInstance();
  }
  return globalForAuth.betterAuthInstance;
}

/**
 * Returns the authenticated user from Better Auth (cookie-cached), or null.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!isDatabaseConfigured() || !isAuthConfigured()) return null;

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user) return null;

    const u = session.user as typeof session.user & {
      username?: string | null;
      role?: string | null;
    };

    const displayName = u.name || u.email.split("@")[0] || "Membre";
    const username =
      u.username && u.username.trim().length > 0
        ? u.username
        : sanitizeUsername(displayName, u.id);

    return {
      id: u.id,
      username,
      displayName,
      avatarUrl: u.image ?? null,
      initials: getInitials(displayName),
      role: u.role === "ADMIN" ? "ADMIN" : "MEMBER",
    };
  } catch (err) {
    console.warn("[auth] Failed to resolve Better Auth session:", err);
    return null;
  }
}
