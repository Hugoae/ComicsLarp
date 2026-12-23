export type ExternalComicSource =
  | "METRON"
  | "COMICVINE"
  | "GOOGLE_BOOKS"
  | "OPEN_LIBRARY";

export interface ExternalComicSearchResult {
  source: ExternalComicSource;
  externalId: string;
  title: string;
  frenchTitle?: string;
  publisher?: string;
  startYear?: number;
  issueCount?: number;
  coverUrl?: string;
  synopsis?: string;
  isbn?: string;
  type: "SERIES" | "GRAPHIC_NOVEL" | "VOLUME" | "ONESHOT";
  localSlug?: string;
}

export interface ExternalIssueResult {
  externalId: string;
  issueNumber: string;
  sortOrder: number;
  title?: string;
  releaseDate?: string;
  coverUrl?: string;
}

export function getProvidersStatus() {
  return {
    metron: Boolean(process.env.METRON_USERNAME && process.env.METRON_PASSWORD),
    comicvine: Boolean(process.env.COMICVINE_API_KEY),
    googleBooks: true, // Google Books works even without a key (higher quota with key)
  };
}

function metronAuthHeader(): string | null {
  const user = process.env.METRON_USERNAME;
  const pass = process.env.METRON_PASSWORD;
  if (!user || !pass) return null;
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
}

function parseSortOrder(issueNumber: string, fallbackIndex: number): number {
  const trimmed = issueNumber.trim();
  if (trimmed === "½" || trimmed === "1/2") return 0.5;
  const num = Number.parseFloat(trimmed.replace(/[^0-9.]/g, ""));
  return Number.isFinite(num) ? num : fallbackIndex + 1;
}

/**
 * Search series on Metron (primary VO comic database, 5 000 req/day free).
 */
export async function searchMetronSeries(
  query: string
): Promise<ExternalComicSearchResult[]> {
  const auth = metronAuthHeader();
  if (!auth || !query.trim()) return [];

  try {
    const url = `https://metron.cloud/api/series/?name=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, {
      headers: {
        Authorization: auth,
        Accept: "application/json",
        "User-Agent": "ComicsLarp/0.1 (private comic tracker)",
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id: number;
        series: string;
        year_began?: number;
        issue_count?: number;
        publisher?: { name?: string };
      }>;
    };

    return (data.results ?? []).slice(0, 14).map((item) => ({
      source: "METRON",
      externalId: String(item.id),
      title: item.series,
      publisher: item.publisher?.name,
      startYear: item.year_began,
      issueCount: item.issue_count,
      type: "SERIES",
    }));
  } catch (err) {
    console.warn("[metron] search failed:", err);
    return [];
  }
}

export async function getMetronSeriesDetailsAndIssues(
  seriesId: string
): Promise<{
  synopsis?: string;
  publisher?: string;
  startYear?: number;
  endYear?: number;
  issueCount?: number;
  coverUrl?: string;
  issues: ExternalIssueResult[];
}> {
  const auth = metronAuthHeader();
  if (!auth) return { issues: [] };

  const headers = {
    Authorization: auth,
    Accept: "application/json",
    "User-Agent": "ComicsLarp/0.1 (private comic tracker)",
  };

  try {
    const [seriesRes, issuesRes] = await Promise.all([
      fetch(`https://metron.cloud/api/series/${encodeURIComponent(seriesId)}/`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
      fetch(
        `https://metron.cloud/api/series/${encodeURIComponent(seriesId)}/issue_list/?page=1`,
        {
          headers,
          signal: AbortSignal.timeout(8000),
        }
      ),
    ]);

    let synopsis: string | undefined;
    let publisher: string | undefined;
    let startYear: number | undefined;
    let endYear: number | undefined;
    let issueCount: number | undefined;

    if (seriesRes.ok) {
      const s = (await seriesRes.json()) as {
        desc?: string;
        publisher?: { name?: string };
        year_began?: number;
        year_end?: number | null;
        issue_count?: number;
      };
      synopsis = s.desc || undefined;
      publisher = s.publisher?.name;
      startYear = s.year_began;
      endYear = s.year_end ?? undefined;
      issueCount = s.issue_count;
    }

    const issues: ExternalIssueResult[] = [];
    if (issuesRes.ok) {
      const iData = (await issuesRes.json()) as {
        results?: Array<{
          id: number;
          number?: string;
          issue?: string;
          cover_date?: string;
          image?: string;
        }>;
      };

      for (const [idx, item] of (iData.results ?? []).slice(0, 80).entries()) {
        const numStr = String(item.number ?? idx + 1);
        issues.push({
          externalId: String(item.id),
          issueNumber: numStr,
          sortOrder: parseSortOrder(numStr, idx),
          title: item.issue || `N°${numStr}`,
          releaseDate: item.cover_date,
          coverUrl: item.image || undefined,
        });
      }
    }

    return {
      synopsis,
      publisher,
      startYear,
      endYear,
      issueCount: issueCount ?? (issues.length > 0 ? issues.length : undefined),
      coverUrl: issues[0]?.coverUrl,
      issues,
    };
  } catch (err) {
    console.warn("[metron] detail fetch failed:", err);
    return { issues: [] };
  }
}

/**
 * Comic series search via Comic Vine API, smart-ranked so flagship runs
 * (e.g. Ultimate Spider-Man 2000, 133 issues) surface above 1-issue reprints.
 */
export async function searchComicVineVolumes(
  query: string
): Promise<ExternalComicSearchResult[]> {
  const apiKey = process.env.COMICVINE_API_KEY;
  if (!apiKey || !query.trim()) return [];

  try {
    const params = new URLSearchParams({
      api_key: apiKey,
      format: "json",
      resources: "volume",
      query: query.trim(),
      limit: "25",
      field_list:
        "id,name,start_year,count_of_issues,publisher,image,deck",
    });

    const res = await fetch(
      `https://comicvine.gamespot.com/api/search/?${params.toString()}`,
      {
        headers: {
          "User-Agent": "ComicsLarp/0.1 (private comic tracker)",
        },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id: number;
        name: string;
        start_year?: string;
        count_of_issues?: number;
        publisher?: { name?: string };
        image?: { medium_url?: string; small_url?: string };
        deck?: string;
      }>;
    };

    const qLower = query.trim().toLowerCase();
    const majorPublishers = new Set([
      "marvel",
      "dc comics",
      "image",
      "dark horse comics",
      "vertigo",
      "idw publishing",
      "boom! studios",
      "urban comics",
      "panini comics",
      "delcourt",
    ]);

    const scored = (data.results ?? []).map((item) => {
      const nameLower = item.name.toLowerCase();
      const pubLower = (item.publisher?.name ?? "").toLowerCase();
      const count = item.count_of_issues ?? 0;

      let score = 0;
      if (nameLower === qLower) score += 100;
      else if (nameLower.startsWith(qLower)) score += 60;
      else if (nameLower.includes(qLower)) score += 30;

      if (majorPublishers.has(pubLower)) score += 45;
      // Favor substantial runs over 1-issue regional editions
      score += Math.min(50, Math.round(Math.log2(count + 1) * 8));

      return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, 14).map(({ item }) => ({
      source: "COMICVINE",
      externalId: String(item.id),
      title: item.name,
      publisher: item.publisher?.name,
      startYear: item.start_year
        ? Number.parseInt(item.start_year, 10) || undefined
        : undefined,
      issueCount: item.count_of_issues,
      coverUrl: item.image?.medium_url ?? item.image?.small_url,
      synopsis: item.deck || undefined,
      type: "SERIES",
    }));
  } catch (err) {
    console.warn("[comicvine] search failed:", err);
    return [];
  }
}

export async function getComicVineVolumeIssues(
  volumeId: string
): Promise<ExternalIssueResult[]> {
  const apiKey = process.env.COMICVINE_API_KEY;
  if (!apiKey) return [];

  type CvIssueRow = {
    id: number;
    issue_number?: string;
    name?: string;
    cover_date?: string;
    image?: { medium_url?: string; small_url?: string };
  };

  const fetchPage = async (offset: number): Promise<{ rows: CvIssueRow[]; total: number }> => {
    const params = new URLSearchParams({
      api_key: apiKey,
      format: "json",
      filter: `volume:${volumeId}`,
      sort: "cover_date:asc",
      limit: "100",
      offset: String(offset),
      field_list: "id,issue_number,name,cover_date,image",
    });

    const res = await fetch(
      `https://comicvine.gamespot.com/api/issues/?${params.toString()}`,
      {
        headers: { "User-Agent": "ComicsLarp/0.1 (private comic tracker)" },
        signal: AbortSignal.timeout(9000),
      }
    );
    if (!res.ok) return { rows: [], total: 0 };
    const data = (await res.json()) as {
      results?: CvIssueRow[];
      number_of_total_results?: number;
    };
    return {
      rows: data.results ?? [],
      total: data.number_of_total_results ?? 0,
    };
  };

  try {
    const page1 = await fetchPage(0);
    let allRows = page1.rows;

    // Fetch a second page (up to 200 issues total) for flagship runs like USM (133) or Invincible (144)
    if (page1.total > 100 && page1.rows.length === 100) {
      const page2 = await fetchPage(100);
      allRows = [...allRows, ...page2.rows];
    }

    return allRows
      .map((item, idx) => {
        const numStr = String(item.issue_number ?? idx + 1);
        return {
          externalId: String(item.id),
          issueNumber: numStr,
          sortOrder: parseSortOrder(numStr, idx),
          title: item.name || `N°${numStr}`,
          releaseDate: item.cover_date,
          coverUrl: item.image?.medium_url ?? item.image?.small_url,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    console.warn("[comicvine] issues fetch failed:", err);
    return [];
  }
}

/**
 * Search French TPBs / Graphic Novels via Google Books (when key is set)
 * with automatic zero-key fallback to Open Library.
 */
export async function searchGoogleBooksVF(
  query: string
): Promise<ExternalComicSearchResult[]> {
  if (!query.trim()) return [];

  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (key) {
    try {
      const cleaned = query.trim();
      const isIsbn = /^(97[89])?\d{9}[\dXx]$/.test(cleaned.replace(/[-\s]/g, ""));
      const qParam = isIsbn
        ? `isbn:${cleaned.replace(/[-\s]/g, "")}`
        : cleaned;

      const params = new URLSearchParams({
        q: qParam,
        langRestrict: "fr",
        printType: "books",
        maxResults: "12",
        key,
      });

      const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?${params.toString()}`,
        {
          next: { revalidate: 300 },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{
            id: string;
            volumeInfo?: {
              title?: string;
              publisher?: string;
              publishedDate?: string;
              description?: string;
              imageLinks?: { thumbnail?: string; smallThumbnail?: string };
              industryIdentifiers?: Array<{ type: string; identifier: string }>;
            };
          }>;
        };

        const mapped: ExternalComicSearchResult[] = (data.items ?? []).map(
          (item) => {
            const info = item.volumeInfo ?? {};
            const isbn13 = info.industryIdentifiers?.find(
              (i) => i.type === "ISBN_13"
            )?.identifier;
            const yearMatch = info.publishedDate?.match(/^\d{4}/);
            const rawThumb =
              info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;

            return {
              source: "GOOGLE_BOOKS",
              externalId: item.id,
              title: info.title ?? "Sans titre",
              frenchTitle: info.title,
              publisher: info.publisher,
              startYear: yearMatch ? Number(yearMatch[0]) : undefined,
              synopsis: info.description,
              coverUrl: rawThumb?.replace("http://", "https://"),
              isbn: isbn13,
              type: "GRAPHIC_NOVEL",
            };
          }
        );
        if (mapped.length > 0) return mapped;
      }
    } catch (err) {
      console.warn("[google_books] search failed, falling back to Open Library:", err);
    }
  }

  return searchOpenLibrary(query);
}

/**
 * Zero-key fallback search via Open Library (great coverage for French TPBs & graphic novels).
 */
export async function searchOpenLibrary(
  query: string
): Promise<ExternalComicSearchResult[]> {
  if (!query.trim()) return [];
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query.trim())}&limit=12`;
    const res = await fetch(url, {
      headers: { "User-Agent": "ComicsLarp/0.1 (comic tracker)" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      docs?: Array<{
        key?: string;
        title?: string;
        author_name?: string[];
        publisher?: string[];
        first_publish_year?: number;
        cover_i?: number;
        isbn?: string[];
      }>;
    };

    return (data.docs ?? [])
      .filter((d) => Boolean(d.key && d.title))
      .map((d) => {
        const cleanId = (d.key ?? "").replace(/^\/works\//, "");
        return {
          source: "OPEN_LIBRARY" as const,
          externalId: cleanId,
          title: d.title ?? "Sans titre",
          frenchTitle: d.title,
          publisher: d.publisher?.[0],
          startYear: d.first_publish_year,
          coverUrl: d.cover_i
            ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
            : undefined,
          isbn: d.isbn?.find((i) => i.length === 13) ?? d.isbn?.[0],
          type: "GRAPHIC_NOVEL" as const,
        };
      });
  } catch (err) {
    console.warn("[open_library] search failed:", err);
    return [];
  }
}
