import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import {
  getProvidersStatus,
  searchComicVineVolumes,
  searchGoogleBooksVF,
  searchMetronSeries,
  type ExternalComicSearchResult,
} from "@/lib/comics/providers";

export const dynamic = "force-dynamic";

export interface UnifiedSearchItem {
  key: string;
  kind: "SERIES" | "EDITION";
  title: string;
  publisher?: string;
  startYear?: number;
  issueCount?: number;
  coverUrl?: string | null;
  localSlug?: string;
  /** Only present for items not yet imported into Postgres */
  importPayload?: ExternalComicSearchResult;
}

/**
 * Unified comic search endpoint:
 * Queries local Neon catalog + all configured external providers in parallel,
 * deduplicates, and returns clean human-friendly groups: `series` and `editions`.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();

  const status = {
    ...getProvidersStatus(),
    database: isDatabaseConfigured(),
  };

  if (!query) {
    return NextResponse.json({
      series: [] as UnifiedSearchItem[],
      editions: [] as UnifiedSearchItem[],
      hasComicSeriesProvider: status.metron || status.comicvine,
    });
  }

  // 1. Query local Neon catalog + external comic/book databases in parallel
  const [localRows, metronRes, comicVineRes, booksRes] = await Promise.all([
    isDatabaseConfigured()
      ? getDb()
          .comic.findMany({
            where: {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { frenchTitle: { contains: query, mode: "insensitive" } },
                { publisher: { contains: query, mode: "insensitive" } },
              ],
            },
            orderBy: { updatedAt: "desc" },
            take: 20,
            select: {
              id: true,
              slug: true,
              type: true,
              title: true,
              frenchTitle: true,
              publisher: true,
              startYear: true,
              defaultTotalUnits: true,
              coverUrl: true,
              source: true,
              externalId: true,
            },
          })
          .catch(() => [])
      : Promise.resolve([]),
    status.metron ? searchMetronSeries(query) : Promise.resolve([]),
    !status.metron && status.comicvine
      ? searchComicVineVolumes(query)
      : Promise.resolve([]),
    searchGoogleBooksVF(query),
  ]);

  const seriesMap = new Map<string, UnifiedSearchItem>();
  const editionsMap = new Map<string, UnifiedSearchItem>();
  const importedExternalKeys = new Set<string>();

  // 2. Seed local results first so already-saved comics always open immediately
  for (const row of localRows) {
    if (row.externalId) {
      importedExternalKeys.add(`${row.source}:${row.externalId}`);
    }
    const item: UnifiedSearchItem = {
      key: `local:${row.slug}`,
      kind: row.type === "SERIES" ? "SERIES" : "EDITION",
      title: row.frenchTitle || row.title,
      publisher: row.publisher ?? undefined,
      startYear: row.startYear ?? undefined,
      issueCount: row.defaultTotalUnits ?? undefined,
      coverUrl: row.coverUrl,
      localSlug: row.slug,
    };

    const norm = `${item.title.toLowerCase()}::${item.startYear ?? ""}`;
    if (item.kind === "SERIES") {
      seriesMap.set(norm, item);
    } else {
      editionsMap.set(norm, item);
    }
  }

  // 3. Merge external comic series (Metron / Comic Vine)
  const externalSeries = [...metronRes, ...comicVineRes];
  for (const ext of externalSeries) {
    const extKey = `${ext.source}:${ext.externalId}`;
    if (importedExternalKeys.has(extKey)) continue;

    const norm = `${ext.title.toLowerCase()}::${ext.startYear ?? ""}`;
    if (seriesMap.has(norm)) continue;

    seriesMap.set(norm, {
      key: extKey,
      kind: "SERIES",
      title: ext.title,
      publisher: ext.publisher,
      startYear: ext.startYear,
      issueCount: ext.issueCount,
      coverUrl: ext.coverUrl ?? null,
      importPayload: ext,
    });
  }

  // 4. Merge books / graphic novels / TPBs (Google Books / Open Library)
  for (const ext of booksRes) {
    const extKey = `${ext.source}:${ext.externalId}`;
    if (importedExternalKeys.has(extKey)) continue;

    // Filter out obvious non-comic reader noise when possible
    const lowerTitle = ext.title.toLowerCase();
    if (
      lowerTitle.includes("coloring book") ||
      lowerTitle.includes("sticker book") ||
      lowerTitle.includes("activity book")
    ) {
      continue;
    }

    const norm = `${lowerTitle}::${ext.startYear ?? ""}`;
    if (editionsMap.has(norm)) continue;

    editionsMap.set(norm, {
      key: extKey,
      kind: "EDITION",
      title: ext.title,
      publisher: ext.publisher,
      startYear: ext.startYear,
      coverUrl: ext.coverUrl ?? null,
      importPayload: ext,
    });
  }

  return NextResponse.json({
    series: Array.from(seriesMap.values()).slice(0, 16),
    editions: Array.from(editionsMap.values()).slice(0, 18),
    hasComicSeriesProvider: status.metron || status.comicvine,
  });
}
