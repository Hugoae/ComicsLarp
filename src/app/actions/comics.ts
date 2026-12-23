"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, slugify } from "@/lib/env";

export type ActionResult<T = void> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireAuthenticatedDb(): Promise<
  | { ok: false; error: string }
  | { ok: true; db: ReturnType<typeof getDb>; user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error: "Mode aperçu actif : configurez DATABASE_URL pour persister en base.",
    };
  }
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: "Connectez-vous avec Discord pour enregistrer vos modifications.",
    };
  }
  return { ok: true, db: getDb(), user };
}

const saveEntrySchema = z.object({
  comicId: z.string().min(1),
  comicSlug: z.string().min(1),
  status: z.enum(["READING", "COMPLETED", "PLAN_TO_READ", "ON_HOLD", "DROPPED"]),
  progress: z.number().int().min(0).max(5000),
  customTotalUnits: z.number().int().min(1).max(5000).nullable().optional(),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  reviewBody: z.string().max(10000).optional(),
  hasSpoilers: z.boolean().optional(),
  isLiked: z.boolean().optional(),
});

export async function saveComicEntryAction(
  raw: z.infer<typeof saveEntrySchema>
): Promise<ActionResult> {
  const ctx = await requireAuthenticatedDb();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const parsed = saveEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Données de suivi invalides." };
  }

  const input = parsed.data;
  const { db, user } = ctx;

  const existing = await db.userComicEntry.findUnique({
    where: { userId_comicId: { userId: user.id, comicId: input.comicId } },
  });

  const now = new Date();
  const entry = await db.userComicEntry.upsert({
    where: { userId_comicId: { userId: user.id, comicId: input.comicId } },
    create: {
      userId: user.id,
      comicId: input.comicId,
      status: input.status,
      progress: input.progress,
      customTotalUnits: input.customTotalUnits ?? null,
      rating: input.rating ?? null,
      reviewBody: input.reviewBody?.trim() || null,
      hasSpoilers: input.hasSpoilers ?? false,
      isLiked: input.isLiked ?? false,
      startedAt: input.status === "READING" ? now : null,
      completedAt: input.status === "COMPLETED" ? now : null,
    },
    update: {
      status: input.status,
      progress: input.progress,
      customTotalUnits:
        input.customTotalUnits !== undefined
          ? input.customTotalUnits
          : existing?.customTotalUnits,
      rating: input.rating !== undefined ? input.rating : existing?.rating,
      reviewBody:
        input.reviewBody !== undefined
          ? input.reviewBody.trim() || null
          : existing?.reviewBody,
      hasSpoilers:
        input.hasSpoilers !== undefined
          ? input.hasSpoilers
          : existing?.hasSpoilers,
      isLiked:
        input.isLiked !== undefined ? input.isLiked : existing?.isLiked,
      startedAt:
        !existing?.startedAt && input.status === "READING"
          ? now
          : existing?.startedAt,
      completedAt:
        input.status === "COMPLETED"
          ? existing?.completedAt ?? now
          : existing?.completedAt,
    },
  });

  // Record meaningful activity event
  const reviewChanged =
    input.reviewBody !== undefined &&
    input.reviewBody.trim().length > 0 &&
    input.reviewBody.trim() !== (existing?.reviewBody ?? "");
  const completedNow =
    input.status === "COMPLETED" && existing?.status !== "COMPLETED";
  const progressAdvanced = input.progress > (existing?.progress ?? 0);

  if (reviewChanged || completedNow || progressAdvanced) {
    await db.activityEvent.create({
      data: {
        userId: user.id,
        comicId: input.comicId,
        type: reviewChanged
          ? "REVIEWED_COMIC"
          : completedNow
            ? "COMPLETED_COMIC"
            : "UPDATED_PROGRESS",
        payload: {
          entryId: entry.id,
          progress: input.progress,
          totalUnits: input.customTotalUnits ?? null,
          rating: input.rating ?? null,
          excerpt: input.reviewBody?.trim().slice(0, 280) || null,
          hasSpoilers: input.hasSpoilers ?? false,
        },
      },
    });
  }

  revalidatePath(`/comics/${input.comicSlug}`);
  revalidatePath("/");
  revalidatePath(`/profile/${user.username}`);
  revalidatePath("/stats");
  return { ok: true };
}

const saveIssueLogSchema = z.object({
  comicId: z.string().min(1),
  comicSlug: z.string().min(1),
  issueId: z.string().min(1),
  issueNumber: z.number().int().min(1),
  isRead: z.boolean(),
  rating: z.number().min(0.5).max(5).nullable(),
  shortReview: z.string().max(2000),
  hasSpoilers: z.boolean(),
});

export async function saveIssueLogAction(
  raw: z.infer<typeof saveIssueLogSchema>
): Promise<ActionResult<{ issueRatingAvg: number | null; ratedCount: number }>> {
  const ctx = await requireAuthenticatedDb();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const parsed = saveIssueLogSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Données du numéro invalides." };
  }

  const input = parsed.data;
  const { db, user } = ctx;

  const trimmedReview = input.shortReview.trim() || null;

  const log = await db.userIssueLog.upsert({
    where: { userId_issueId: { userId: user.id, issueId: input.issueId } },
    create: {
      userId: user.id,
      comicId: input.comicId,
      issueId: input.issueId,
      isRead: input.isRead,
      rating: input.rating,
      shortReview: trimmedReview,
      hasSpoilers: input.hasSpoilers,
    },
    update: {
      isRead: input.isRead,
      rating: input.rating,
      shortReview: trimmedReview,
      hasSpoilers: input.hasSpoilers,
      readAt: input.isRead ? new Date() : undefined,
    },
  });

  // Recalculate user's automatic issue average & highest progress for this comic
  const allUserLogs = await db.userIssueLog.findMany({
    where: { userId: user.id, comicId: input.comicId },
    include: { issue: { select: { sortOrder: true } } },
  });

  const ratedLogs = allUserLogs.filter((l) => l.rating !== null);
  const ratedCount = ratedLogs.length;
  const issueRatingAvg =
    ratedCount > 0
      ? Number(
          (
            ratedLogs.reduce((acc, l) => acc + Number(l.rating), 0) / ratedCount
          ).toFixed(2)
        )
      : null;

  const maxReadIssue = allUserLogs
    .filter((l) => l.isRead)
    .reduce((max, l) => Math.max(max, Math.floor(l.issue.sortOrder)), 0);

  const existingEntry = await db.userComicEntry.findUnique({
    where: { userId_comicId: { userId: user.id, comicId: input.comicId } },
  });

  await db.userComicEntry.upsert({
    where: { userId_comicId: { userId: user.id, comicId: input.comicId } },
    create: {
      userId: user.id,
      comicId: input.comicId,
      status: maxReadIssue > 0 ? "READING" : "PLAN_TO_READ",
      progress: maxReadIssue,
      issueRatingAvg,
      ratedIssuesCount: ratedCount,
      startedAt: maxReadIssue > 0 ? new Date() : null,
    },
    update: {
      progress: Math.max(existingEntry?.progress ?? 0, maxReadIssue),
      status:
        existingEntry?.status === "PLAN_TO_READ" && maxReadIssue > 0
          ? "READING"
          : existingEntry?.status,
      issueRatingAvg,
      ratedIssuesCount: ratedCount,
    },
  });

  if (input.rating !== null || trimmedReview) {
    await db.activityEvent.create({
      data: {
        userId: user.id,
        comicId: input.comicId,
        issueId: input.issueId,
        type: "LOGGED_ISSUE",
        payload: {
          issueLogId: log.id,
          issueNumber: input.issueNumber,
          rating: input.rating,
          excerpt: trimmedReview,
          hasSpoilers: input.hasSpoilers,
        },
      },
    });
  }

  revalidatePath(`/comics/${input.comicSlug}`);
  revalidatePath("/");
  revalidatePath(`/profile/${user.username}`);
  return { ok: true, data: { issueRatingAvg, ratedCount } };
}

export async function markIssuesReadUpToAction(params: {
  comicId: string;
  comicSlug: string;
  upToNumber: number;
}): Promise<ActionResult> {
  const ctx = await requireAuthenticatedDb();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const { db, user } = ctx;
  const issuesToMark = await db.comicIssue.findMany({
    where: {
      comicId: params.comicId,
      sortOrder: { lte: params.upToNumber },
    },
    select: { id: true },
  });

  await db.$transaction(async (tx) => {
    for (const iss of issuesToMark) {
      await tx.userIssueLog.upsert({
        where: { userId_issueId: { userId: user.id, issueId: iss.id } },
        create: {
          userId: user.id,
          comicId: params.comicId,
          issueId: iss.id,
          isRead: true,
        },
        update: { isRead: true },
      });
    }

    const existing = await tx.userComicEntry.findUnique({
      where: { userId_comicId: { userId: user.id, comicId: params.comicId } },
    });

    await tx.userComicEntry.upsert({
      where: { userId_comicId: { userId: user.id, comicId: params.comicId } },
      create: {
        userId: user.id,
        comicId: params.comicId,
        status: "READING",
        progress: params.upToNumber,
        startedAt: new Date(),
      },
      update: {
        progress: Math.max(existing?.progress ?? 0, params.upToNumber),
        status:
          existing?.status === "PLAN_TO_READ" ? "READING" : existing?.status,
      },
    });
  });

  revalidatePath(`/comics/${params.comicSlug}`);
  revalidatePath("/");
  return { ok: true };
}

const voteSchema = z.object({
  targetType: z.enum(["entry", "issueLog"]),
  targetId: z.string().min(1),
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
  revalidateRoute: z.string().optional(),
});

export async function toggleReviewVoteAction(
  raw: z.infer<typeof voteSchema>
): Promise<ActionResult> {
  const ctx = await requireAuthenticatedDb();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const parsed = voteSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Vote invalide." };
  }

  const { db, user } = ctx;
  const { targetType, targetId, value, revalidateRoute } = parsed.data;

  if (targetType === "entry") {
    if (value === 0) {
      await db.reviewVote.deleteMany({
        where: { userId: user.id, entryId: targetId },
      });
    } else {
      await db.reviewVote.upsert({
        where: { userId_entryId: { userId: user.id, entryId: targetId } },
        create: { userId: user.id, entryId: targetId, value },
        update: { value },
      });
    }
  } else {
    if (value === 0) {
      await db.reviewVote.deleteMany({
        where: { userId: user.id, issueLogId: targetId },
      });
    } else {
      await db.reviewVote.upsert({
        where: { userId_issueLogId: { userId: user.id, issueLogId: targetId } },
        create: { userId: user.id, issueLogId: targetId, value },
        update: { value },
      });
    }
  }

  if (revalidateRoute) revalidatePath(revalidateRoute);
  revalidatePath("/");
  return { ok: true };
}

const createListSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  isOrdered: z.boolean().default(true),
  isCollaborative: z.boolean().default(true),
});

export async function createReadingListAction(
  raw: z.infer<typeof createListSchema>
): Promise<ActionResult<{ slug: string }>> {
  const ctx = await requireAuthenticatedDb();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const parsed = createListSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Titre de liste invalide (min. 2 caractères)." };
  }

  const { db, user } = ctx;
  const baseSlug = slugify(parsed.data.title) || `list-${Date.now()}`;
  const conflict = await db.readingList.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = conflict
    ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
    : baseSlug;

  await db.readingList.create({
    data: {
      slug,
      title: parsed.data.title,
      description: parsed.data.description || null,
      isOrdered: parsed.data.isOrdered,
      isCollaborative: parsed.data.isCollaborative,
      createdById: user.id,
    },
  });

  revalidatePath("/lists");
  revalidatePath("/");
  return { ok: true, data: { slug } };
}
