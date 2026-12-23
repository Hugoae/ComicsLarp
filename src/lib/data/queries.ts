import { getDb } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getInitials, type SessionUser } from "@/lib/auth";
import {
  ACTIVITY_FEED,
  COMICS,
  CURRENT_USER,
  SHARED_LISTS,
  getComicBySlug as getMockComicBySlug,
  type ActivityFeedItem,
  type ComicItem,
  type MemberProfile,
  type SharedReadingList,
} from "@/lib/mock-data";

const FALLBACK_PALETTES: Array<[string, string]> = [
  ["#8B1A1A", "#141418"],
  ["#1E3A8A", "#121218"],
  ["#075985", "#141417"],
  ["#713F12", "#141417"],
  ["#27272A", "#0E0E11"],
  ["#14532D", "#121215"],
];

function paletteForSlug(slug: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
}

function formatRelativeFr(date: Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "À l'instant";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `Il y a ${diffHour} h`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return "Hier";
  if (diffDay < 30) return `Il y a ${diffDay} jours`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export interface LiveComicItem extends ComicItem {
  id: string;
  coverUrl?: string | null;
  isLiveDb: boolean;
}

export async function listCatalogComics(
  currentUser: SessionUser | null
): Promise<{ comics: LiveComicItem[]; isLiveDb: boolean }> {
  if (!isDatabaseConfigured()) {
    return {
      isLiveDb: false,
      comics: COMICS.map((c) => ({ ...c, id: c.slug, isLiveDb: false })),
    };
  }

  try {
    const db = getDb();
    const rows = await db.comic.findMany({
      orderBy: { updatedAt: "desc" },
      take: 60,
      include: {
        entries: {
          include: {
            user: { select: { id: true, username: true, name: true } },
          },
        },
      },
    });

    if (rows.length === 0) {
      return { isLiveDb: true, comics: [] };
    }

    const mapped: LiveComicItem[] = rows.map((row) => {
      const palette = paletteForSlug(row.slug);
      const userEntryRow = currentUser
        ? row.entries.find((e) => e.userId === currentUser.id)
        : undefined;
      const ratedEntries = row.entries.filter((e) => e.rating !== null);
      const avg =
        ratedEntries.length > 0
          ? Number(
              (
                ratedEntries.reduce((acc, e) => acc + Number(e.rating), 0) /
                ratedEntries.length
              ).toFixed(1)
            )
          : 0;
      const defaultTotal = row.defaultTotalUnits ?? 1;

      return {
        id: row.id,
        slug: row.slug,
        title: row.frenchTitle || row.title,
        frenchTitle: row.frenchTitle ?? undefined,
        type: row.type,
        publisher: row.publisher ?? "Éditeur inconnu",
        startYear: row.startYear ?? 0,
        endYear: row.endYear ?? undefined,
        creators: Array.isArray(row.creators)
          ? (row.creators as unknown[]).map((c) => String(c))
          : [],
        editionLabel:
          row.type === "SERIES"
            ? `Série (${defaultTotal} n°)`
            : row.type === "GRAPHIC_NOVEL"
              ? "Roman graphique"
              : row.type === "ONESHOT"
                ? "One-shot"
                : "Volume",
        defaultTotalUnits: defaultTotal,
        synopsis: row.synopsis ?? "Aucun synopsis renseigné.",
        coverUrl: row.coverUrl,
        palette,
        accentStrip: "#F5B727",
        communityAvgRating: avg,
        isLiveDb: true,
        userEntry: {
          status: userEntryRow?.status ?? "PLAN_TO_READ",
          progress: userEntryRow?.progress ?? 0,
          customTotalUnits: userEntryRow?.customTotalUnits ?? defaultTotal,
          freeRating: userEntryRow?.rating ? Number(userEntryRow.rating) : null,
          reviewBody: userEntryRow?.reviewBody ?? "",
          hasSpoilers: userEntryRow?.hasSpoilers ?? false,
          isLiked: userEntryRow?.isLiked ?? false,
        },
        memberProgress: row.entries.map((e) => ({
          username: e.user.username ?? e.user.id,
          displayName: e.user.name,
          initials: getInitials(e.user.name),
          status: e.status,
          progress: e.progress,
          totalUnits: e.customTotalUnits ?? defaultTotal,
          rating: e.rating ? Number(e.rating) : null,
          issueAvg: e.issueRatingAvg ? Number(e.issueRatingAvg) : null,
        })),
        reviews: [],
        issues: [],
      };
    });

    return { isLiveDb: true, comics: mapped };
  } catch (err) {
    console.warn("[queries] Falling back to preview catalog:", err);
    return {
      isLiveDb: false,
      comics: COMICS.map((c) => ({ ...c, id: c.slug, isLiveDb: false })),
    };
  }
}

export async function getComicDetailBySlug(
  slug: string,
  currentUser: SessionUser | null
): Promise<LiveComicItem | null> {
  if (!isDatabaseConfigured()) {
    const mock = getMockComicBySlug(slug);
    return mock ? { ...mock, id: mock.slug, isLiveDb: false } : null;
  }

  try {
    const db = getDb();
    const row = await db.comic.findUnique({
      where: { slug },
      include: {
        issues: {
          orderBy: { sortOrder: "asc" },
          include: {
            issueLogs: {
              include: {
                user: { select: { id: true, username: true, name: true } },
                votes: true,
              },
            },
          },
        },
        entries: {
          orderBy: { updatedAt: "desc" },
          include: {
            user: { select: { id: true, username: true, name: true } },
            votes: true,
            _count: { select: { comments: true } },
          },
        },
      },
    });

    if (!row) {
      // Allow preview routes to still work if DB has no entry for a mock slug
      const mock = getMockComicBySlug(slug);
      return mock ? { ...mock, id: mock.slug, isLiveDb: false } : null;
    }

    const palette = paletteForSlug(row.slug);
    const defaultTotal = row.defaultTotalUnits ?? (row.issues.length || 1);
    const myEntry = currentUser
      ? row.entries.find((e) => e.userId === currentUser.id)
      : undefined;

    const ratedEntries = row.entries.filter((e) => e.rating !== null);
    const avg =
      ratedEntries.length > 0
        ? Number(
            (
              ratedEntries.reduce((acc, e) => acc + Number(e.rating), 0) /
              ratedEntries.length
            ).toFixed(1)
          )
        : 0;

    return {
      id: row.id,
      slug: row.slug,
      title: row.frenchTitle || row.title,
      frenchTitle: row.frenchTitle ?? undefined,
      type: row.type,
      publisher: row.publisher ?? "Éditeur inconnu",
      startYear: row.startYear ?? 0,
      endYear: row.endYear ?? undefined,
      creators: Array.isArray(row.creators)
        ? (row.creators as unknown[]).map((c) => String(c))
        : [],
      editionLabel:
        row.type === "SERIES"
          ? `Série (${defaultTotal} n°)`
          : row.type === "GRAPHIC_NOVEL"
            ? "Roman graphique"
            : row.type === "ONESHOT"
              ? "One-shot"
              : "Volume",
      defaultTotalUnits: defaultTotal,
      synopsis: row.synopsis ?? "Aucun synopsis renseigné.",
      coverUrl: row.coverUrl,
      palette,
      accentStrip: "#F5B727",
      communityAvgRating: avg,
      isLiveDb: true,
      userEntry: {
        status: myEntry?.status ?? "PLAN_TO_READ",
        progress: myEntry?.progress ?? 0,
        customTotalUnits: myEntry?.customTotalUnits ?? defaultTotal,
        freeRating: myEntry?.rating ? Number(myEntry.rating) : null,
        reviewBody: myEntry?.reviewBody ?? "",
        hasSpoilers: myEntry?.hasSpoilers ?? false,
        isLiked: myEntry?.isLiked ?? false,
      },
      memberProgress: row.entries.map((e) => ({
        username: e.user.username ?? e.user.id,
        displayName: e.user.name,
        initials: getInitials(e.user.name),
        status: e.status,
        progress: e.progress,
        totalUnits: e.customTotalUnits ?? defaultTotal,
        rating: e.rating ? Number(e.rating) : null,
        issueAvg: e.issueRatingAvg ? Number(e.issueRatingAvg) : null,
      })),
      reviews: row.entries
        .filter(
          (e) =>
            e.reviewBody &&
            e.reviewBody.trim().length > 0 &&
            e.userId !== currentUser?.id
        )
        .map((e) => {
          const likes = e.votes.filter((v) => v.value === 1).length;
          const dislikes = e.votes.filter((v) => v.value === -1).length;
          const userVote = currentUser
            ? ((e.votes.find((v) => v.userId === currentUser.id)?.value as
                | 1
                | -1
                | undefined) ?? 0)
            : 0;
          return {
            id: e.id,
            username: e.user.username ?? e.user.id,
            displayName: e.user.name,
            initials: getInitials(e.user.name),
            rating: e.rating ? Number(e.rating) : 0,
            issueAvg: e.issueRatingAvg ? Number(e.issueRatingAvg) : null,
            status: e.status,
            progressLabel: `${e.progress} / ${e.customTotalUnits ?? defaultTotal}`,
            date: formatRelativeFr(e.updatedAt),
            body: e.reviewBody ?? "",
            hasSpoilers: e.hasSpoilers,
            likes,
            dislikes,
            userVote,
            comments: e._count.comments,
          };
        }),
      issues: row.issues.map((iss, idx) => {
        const myLog = currentUser
          ? iss.issueLogs.find((l) => l.userId === currentUser.id)
          : undefined;

        return {
          id: iss.id,
          number: Math.floor(iss.sortOrder) || idx + 1,
          label: `N°${iss.issueNumber}`,
          title: iss.title ?? `Numéro ${iss.issueNumber}`,
          releaseYear: iss.releaseDate
            ? iss.releaseDate.getUTCFullYear()
            : row.startYear ?? 0,
          coverUrl: iss.coverUrl,
          palette,
          isRead: myLog?.isRead ?? false,
          userRating: myLog?.rating ? Number(myLog.rating) : null,
          userShortReview: myLog?.shortReview ?? "",
          userHasSpoilers: myLog?.hasSpoilers ?? false,
          memberReviews: iss.issueLogs
            .filter(
              (l) =>
                l.shortReview &&
                l.shortReview.trim().length > 0 &&
                l.userId !== currentUser?.id
            )
            .map((l) => ({
              issueLogId: l.id,
              username: l.user.username ?? l.user.id,
              displayName: l.user.name,
              initials: getInitials(l.user.name),
              rating: l.rating ? Number(l.rating) : null,
              shortReview: l.shortReview ?? "",
              hasSpoilers: l.hasSpoilers,
              readAt: formatRelativeFr(l.readAt),
              likes: l.votes.filter((v) => v.value === 1).length,
              dislikes: l.votes.filter((v) => v.value === -1).length,
              userVote: currentUser
                ? ((l.votes.find((v) => v.userId === currentUser.id)?.value as
                    | 1
                    | -1
                    | undefined) ?? 0)
                : 0,
            })),
        };
      }),
    };
  } catch (err) {
    console.warn("[queries] getComicDetailBySlug fallback:", err);
    const mock = getMockComicBySlug(slug);
    return mock ? { ...mock, id: mock.slug, isLiveDb: false } : null;
  }
}

export async function getHomeFeedData(currentUser: SessionUser | null): Promise<{
  isLiveDb: boolean;
  currentlyReading: LiveComicItem[];
  activities: ActivityFeedItem[];
  lists: SharedReadingList[];
}> {
  if (!isDatabaseConfigured()) {
    const reading = COMICS.filter(
      (c) =>
        c.userEntry.status === "READING" ||
        c.memberProgress.some((m) => m.status === "READING")
    ).map((c) => ({ ...c, id: c.slug, isLiveDb: false }));

    return {
      isLiveDb: false,
      currentlyReading: reading,
      activities: ACTIVITY_FEED,
      lists: SHARED_LISTS,
    };
  }

  try {
    const { comics } = await listCatalogComics(currentUser);
    const db = getDb();

    const [events, dbLists] = await Promise.all([
      db.activityEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { id: true, username: true, name: true } },
          comic: {
            select: {
              slug: true,
              title: true,
              frenchTitle: true,
              publisher: true,
              coverUrl: true,
            },
          },
          issue: { select: { issueNumber: true } },
        },
      }),
      db.readingList.findMany({
        orderBy: { updatedAt: "desc" },
        take: 4,
        include: {
          createdBy: { select: { name: true } },
          items: {
            orderBy: { position: "asc" },
            include: { comic: { select: { slug: true } } },
          },
        },
      }),
    ]);

    const activities: ActivityFeedItem[] = events
      .filter((ev) => ev.comic !== null)
      .map((ev) => {
        const comic = ev.comic!;
        const payload = (ev.payload ?? {}) as Record<string, unknown>;
        const actionLabel =
          ev.type === "LOGGED_ISSUE"
            ? "a noté le numéro"
            : ev.type === "REVIEWED_COMIC"
              ? "a publié une critique"
              : ev.type === "COMPLETED_COMIC"
                ? "a terminé la série"
                : `a avancé au N°${payload.progress ?? "?"}`;

        return {
          id: ev.id,
          username: ev.user.username ?? ev.user.id,
          displayName: ev.user.name,
          initials: getInitials(ev.user.name),
          comicSlug: comic.slug,
          comicTitle: comic.frenchTitle || comic.title,
          comicCoverUrl: comic.coverUrl,
          comicPalette: paletteForSlug(comic.slug),
          comicAccent: "#F5B727",
          comicPublisher: comic.publisher ?? "",
          actionLabel,
          issueBadge: ev.issue ? `N°${ev.issue.issueNumber}` : undefined,
          rating: typeof payload.rating === "number" ? payload.rating : null,
          reviewExcerpt:
            typeof payload.excerpt === "string" ? payload.excerpt : undefined,
          hasSpoilers: Boolean(payload.hasSpoilers),
          timestamp: formatRelativeFr(ev.createdAt),
          likes: 0,
          dislikes: 0,
          comments: 0,
        };
      });

    const lists: SharedReadingList[] = dbLists.map((l) => ({
      slug: l.slug,
      title: l.title,
      description: l.description ?? "",
      isOrdered: l.isOrdered,
      isCollaborative: l.isCollaborative,
      creators: [l.createdBy.name],
      items: l.items.map((it) => ({
        position: it.position,
        comicSlug: it.comic.slug,
        note: it.note ?? "",
        completedBy: [],
      })),
    }));

    return {
      isLiveDb: true,
      currentlyReading: comics.slice(0, 6),
      activities,
      lists,
    };
  } catch (err) {
    console.warn("[queries] getHomeFeedData fallback:", err);
    return {
      isLiveDb: false,
      currentlyReading: COMICS.map((c) => ({ ...c, id: c.slug, isLiveDb: false })),
      activities: ACTIVITY_FEED,
      lists: SHARED_LISTS,
    };
  }
}

export async function getMemberProfileData(
  username: string
): Promise<{ profile: MemberProfile; isLiveDb: boolean } | null> {
  if (!isDatabaseConfigured()) {
    return { profile: CURRENT_USER, isLiveDb: false };
  }

  try {
    const db = getDb();
    const user = await db.user.findUnique({
      where: { username },
      include: {
        favorites: {
          orderBy: { position: "asc" },
          include: { comic: { select: { slug: true } } },
        },
        entries: true,
        issueLogs: { where: { isRead: true } },
      },
    });

    if (!user) return null;

    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const thisYear = user.issueLogs.filter((l) => l.readAt >= yearStart).length;
    const reviewsCount =
      user.entries.filter((e) => Boolean(e.reviewBody?.trim())).length +
      user.issueLogs.filter((l) => Boolean(l.shortReview?.trim())).length;

    return {
      isLiveDb: true,
      profile: {
        username: user.username ?? user.id,
        displayName: user.name,
        initials: getInitials(user.name),
        accentHex: "#F5B727",
        bio: user.bio ?? "Lecteur comics sur ComicsLarp.",
        stats: {
          seriesCount: user.entries.length,
          issuesRead: user.issueLogs.length,
          reviewsCount,
          thisYear,
        },
        favoriteSlugs: user.favorites.map((f) => f.comic.slug),
      },
    };
  } catch (err) {
    console.warn("[queries] getMemberProfileData fallback:", err);
    return { profile: CURRENT_USER, isLiveDb: false };
  }
}
