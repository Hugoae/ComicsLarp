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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  const source = (searchParams.get("source") ?? "metron").toLowerCase();

  const status = {
    ...getProvidersStatus(),
    database: isDatabaseConfigured(),
  };

  if (!query) {
    return NextResponse.json({ results: [], status });
  }

  let results: ExternalComicSearchResult[] = [];

  if (source === "metron") {
    results = await searchMetronSeries(query);
    if (results.length === 0 && status.comicvine) {
      results = await searchComicVineVolumes(query);
    }
  } else if (source === "comicvine") {
    results = await searchComicVineVolumes(query);
  } else if (source === "google_books") {
    results = await searchGoogleBooksVF(query);
  } else {
    const [m, gb] = await Promise.all([
      searchMetronSeries(query),
      searchGoogleBooksVF(query),
    ]);
    results = [...m, ...gb];
  }

  // Mark results that are already imported in Postgres so UI can open them directly
  if (isDatabaseConfigured() && results.length > 0) {
    try {
      const db = getDb();
      const existing = await db.comic.findMany({
        where: {
          OR: results.map((r) => ({
            source: r.source,
            externalId: r.externalId,
          })),
        },
        select: { source: true, externalId: true, slug: true },
      });

      const slugMap = new Map(
        existing.map((e) => [`${e.source}:${e.externalId}`, e.slug])
      );
      results = results.map((r) => ({
        ...r,
        localSlug: slugMap.get(`${r.source}:${r.externalId}`),
      }));
    } catch (err) {
      console.warn("[api/comics/search] local check skipped:", err);
    }
  }

  return NextResponse.json({ results, status });
}
