import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getMemberProfileData, listCatalogComics } from "@/lib/data/queries";
import { STATUS_META } from "@/lib/mock-data";
import { cn, formatRating } from "@/lib/utils";
import { ComicCover } from "@/components/comics/comic-cover";

export const dynamic = "force-dynamic";

const HEATMAP_COLORS = [
  "bg-[var(--surface-2)]",
  "bg-[#F5B727]/25",
  "bg-[#F5B727]/50",
  "bg-[#F5B727]/75",
  "bg-[#F5B727]",
];

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const currentUser = await getCurrentUser();
  const profileResult = await getMemberProfileData(username);
  if (!profileResult) notFound();

  const { profile, heatmapWeeks } = profileResult;
  const { comics } = await listCatalogComics(currentUser);
  const favorites = profile.favoriteSlugs
    .map((slug) => comics.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-10 space-y-10">
      <header className="flex flex-col gap-6 border-b border-white/[0.08] pb-7 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent)] font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--on-accent)] ring-2 ring-white/15">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              profile.initials
            )}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--text)]">
                {profile.displayName}
              </h1>
              <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                @{profile.username}
              </span>
            </div>
            <p className="mt-1 max-w-[54ch] text-sm text-[var(--text-muted)]">
              {profile.bio}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-4 gap-4 sm:gap-7">
          {[
            { label: "Séries", val: profile.stats.seriesCount },
            { label: "Numéros", val: profile.stats.issuesRead },
            { label: "Critiques", val: profile.stats.reviewsCount },
            { label: "Cette année", val: profile.stats.thisYear },
          ].map((stat) => (
            <div key={stat.label} className="text-left md:text-right">
              <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--text-subtle)]">
                {stat.label}
              </dt>
              <dd className="mt-0.5 font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--text)]">
                {stat.val}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Four Favorites */}
      <section aria-labelledby="favorites-heading">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
          <h2
            id="favorites-heading"
            className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]"
          >
            4 Favoris
          </h2>
          <span className="text-xs text-[var(--text-subtle)]">
            Sélection épinglée
          </span>
        </div>

        {favorites.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Aucun favori épinglé pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {favorites.map((comic) => (
              <Link
                key={comic.slug}
                href={`/comics/${comic.slug}`}
                className="group block"
              >
                <ComicCover
                  title={comic.title}
                  subtitle={comic.editionLabel}
                  publisher={comic.publisher}
                  coverUrl={comic.coverUrl}
                  palette={comic.palette}
                  accentStrip={comic.accentStrip}
                />
                <p className="mt-2 truncate text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                  {comic.title}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Live Reading Heatmap */}
      <section aria-labelledby="heatmap-heading">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
          <h2
            id="heatmap-heading"
            className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]"
          >
            Activité de lecture
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
            <span>Moins</span>
            {HEATMAP_COLORS.map((cls, i) => (
              <span key={i} className={cn("h-2.5 w-2.5 rounded-[3px]", cls)} />
            ))}
            <span>Plus</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-1.5">
            {heatmapWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1.5">
                {week.map((level, di) => (
                  <span
                    key={di}
                    className={cn(
                      "h-3.5 w-3.5 rounded-[4px] ring-1 ring-white/[0.04]",
                      HEATMAP_COLORS[level]
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Library Grid */}
      <section aria-labelledby="library-heading">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
          <h2
            id="library-heading"
            className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]"
          >
            Bibliothèque ({comics.length})
          </h2>
        </div>

        {comics.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Aucun comic enregistré pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {comics.map((comic) => {
              const st = STATUS_META[comic.userEntry.status];
              return (
                <Link
                  key={comic.slug}
                  href={`/comics/${comic.slug}`}
                  className="group block"
                >
                  <ComicCover
                    title={comic.title}
                    publisher={comic.publisher}
                    coverUrl={comic.coverUrl}
                    palette={comic.palette}
                    accentStrip={comic.accentStrip}
                  >
                    {comic.userEntry.freeRating != null && (
                      <span className="absolute right-2 bottom-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent)] ring-1 ring-white/10">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {formatRating(comic.userEntry.freeRating)}
                      </span>
                    )}
                  </ComicCover>
                  <p className="mt-2 truncate text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {comic.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                    {st.label} · {comic.userEntry.progress}/
                    {comic.userEntry.customTotalUnits}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
