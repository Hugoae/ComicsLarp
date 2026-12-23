import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { isAuthConfigured, isDatabaseConfigured, slugify } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { cacheExternalCoverToR2 } from "@/lib/r2";
import {
  getComicVineVolumeIssues,
  getMetronSeriesDetailsAndIssues,
  type ExternalIssueResult,
} from "@/lib/comics/providers";

const importSchema = z.object({
  source: z.enum(["METRON", "COMICVINE", "GOOGLE_BOOKS", "OPEN_LIBRARY"]),
  externalId: z.string().min(1),
  title: z.string().min(1).max(200),
  frenchTitle: z.string().max(200).optional(),
  publisher: z.string().max(120).optional(),
  startYear: z.number().int().min(1900).max(2100).optional(),
  issueCount: z.number().int().min(1).max(2000).optional(),
  coverUrl: z.string().url().optional(),
  synopsis: z.string().max(5000).optional(),
  isbn: z.string().max(32).optional(),
  type: z.enum(["SERIES", "GRAPHIC_NOVEL", "VOLUME", "ONESHOT"]).default("SERIES"),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Base de données non configurée (DATABASE_URL manquant)." },
      { status: 503 }
    );
  }

  if (isAuthConfigured()) {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connexion requise pour importer un comic." },
        { status: 401 }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Données d'import invalides.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const db = getDb();

  // Check if already imported
  const existing = await db.comic.findUnique({
    where: {
      source_externalId: {
        source: input.source,
        externalId: input.externalId,
      },
    },
    select: { id: true, slug: true },
  });

  if (existing) {
    return NextResponse.json({
      id: existing.id,
      slug: existing.slug,
      alreadyExisted: true,
    });
  }

  // Enrich metadata & issues from provider
  let synopsis = input.synopsis;
  let publisher = input.publisher;
  let startYear = input.startYear;
  let endYear: number | undefined;
  let totalUnits = input.issueCount;
  let rawCoverUrl = input.coverUrl;
  let fetchedIssues: ExternalIssueResult[] = [];

  if (input.source === "METRON") {
    const details = await getMetronSeriesDetailsAndIssues(input.externalId);
    synopsis = synopsis ?? details.synopsis;
    publisher = publisher ?? details.publisher;
    startYear = startYear ?? details.startYear;
    endYear = details.endYear;
    totalUnits = totalUnits ?? details.issueCount;
    rawCoverUrl = rawCoverUrl ?? details.coverUrl;
    fetchedIssues = details.issues;
  } else if (input.source === "COMICVINE") {
    fetchedIssues = await getComicVineVolumeIssues(input.externalId);
    totalUnits = totalUnits ?? (fetchedIssues.length || undefined);
    rawCoverUrl = rawCoverUrl ?? fetchedIssues[0]?.coverUrl;
  }

  // Unique slug generation
  const baseSlug = slugify(
    startYear ? `${input.title}-${startYear}` : input.title
  );
  let slug = baseSlug || `comic-${Date.now()}`;
  const slugConflict = await db.comic.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (slugConflict) {
    slug = `${slug}-${input.externalId.slice(0, 6)}`;
  }

  // Cache cover as WebP on Cloudflare R2 (falls back cleanly if R2 isn't set)
  const cachedCoverUrl = await cacheExternalCoverToR2(
    rawCoverUrl,
    "covers",
    slug
  );

  // Create Comic + ComicIssues in Postgres
  const created = await db.comic.create({
    data: {
      slug,
      type: input.type,
      title: input.title,
      frenchTitle: input.frenchTitle ?? null,
      publisher: publisher ?? null,
      startYear: startYear ?? null,
      endYear: endYear ?? null,
      synopsis: synopsis ?? null,
      defaultTotalUnits:
        totalUnits ?? (input.type === "SERIES" ? fetchedIssues.length || 1 : 1),
      coverUrl: cachedCoverUrl,
      source: input.source,
      externalId: input.externalId,
      isbn: input.isbn ?? null,
      issues:
        fetchedIssues.length > 0
          ? {
              createMany: {
                skipDuplicates: true,
                data: fetchedIssues.map((iss) => ({
                  issueNumber: iss.issueNumber,
                  sortOrder: iss.sortOrder,
                  title: iss.title ?? null,
                  releaseDate: iss.releaseDate
                    ? new Date(iss.releaseDate)
                    : null,
                  coverUrl: iss.coverUrl ?? null,
                  externalId: iss.externalId,
                })),
              },
            }
          : undefined,
    },
    select: { id: true, slug: true },
  });

  return NextResponse.json({
    id: created.id,
    slug: created.slug,
    alreadyExisted: false,
  });
}
