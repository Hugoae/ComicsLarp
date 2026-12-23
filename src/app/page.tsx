import Link from "next/link";
import { ArrowRight, Flame, ListOrdered, MessageSquare } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getHomeFeedData } from "@/lib/data/queries";
import { getComicBySlug } from "@/lib/mock-data";
import { ComicCover } from "@/components/comics/comic-cover";
import { StarRating } from "@/components/comics/star-rating";
import { SpoilerText } from "@/components/comics/spoiler-text";
import { ReviewVote } from "@/components/comics/review-vote";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const currentUser = await getCurrentUser();
  const { currentlyReading, activities, lists, weeklyLeaders } =
    await getHomeFeedData(currentUser);

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-9 space-y-11">
      {/* Top Strip: Currently Reading */}
      <section aria-labelledby="reading-now-heading">
        <div className="mb-5 flex items-end justify-between gap-3 border-b border-white/[0.08] pb-3">
          <h1
            id="reading-now-heading"
            className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[var(--text)]"
          >
            Lectures en cours
          </h1>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[var(--surface-1)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-white/[0.2] hover:text-[var(--text)]"
          >
            <span>Catalogue</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {currentlyReading.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[var(--text)]">
              Aucune lecture en cours pour le moment.
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Recherchez une série ou créez votre première fiche dans Explorer.
            </p>
            <Link
              href="/explore"
              className="mt-4 inline-flex h-9 items-center rounded-full bg-[var(--accent)] px-4 text-xs font-bold text-[var(--on-accent)] hover:bg-[var(--accent-hover)]"
            >
              Ouvrir Explorer
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {currentlyReading.map((comic) => {
              const pct = Math.min(
                100,
                Math.round(
                  (comic.userEntry.progress /
                    Math.max(1, comic.userEntry.customTotalUnits)) *
                    100
                )
              );
              const activeReaders = comic.memberProgress.filter(
                (m) => m.status === "READING"
              );

              return (
                <Link
                  key={comic.slug}
                  href={`/comics/${comic.slug}`}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
                >
                  <ComicCover
                    title={comic.title}
                    publisher={comic.publisher}
                    coverUrl={comic.coverUrl}
                    palette={comic.palette}
                    accentStrip={comic.accentStrip}
                  >
                    {activeReaders.length > 0 && (
                      <div className="absolute right-2 bottom-3 z-20 flex -space-x-1.5">
                        {activeReaders.slice(0, 3).map((r) => (
                          <span
                            key={r.username}
                            title={`${r.displayName} : ${r.progress}/${r.totalUnits}`}
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-1)] text-[9px] font-bold text-[var(--text)] ring-1 ring-white/25"
                          >
                            {r.initials}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-black/60">
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </ComicCover>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                      {comic.title}
                    </p>
                    <span className="shrink-0 text-[11px] font-bold tabular-nums text-[var(--text-subtle)]">
                      {comic.userEntry.progress}/
                      {comic.userEntry.customTotalUnits}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_316px]">
        <section aria-labelledby="feed-heading">
          <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-3">
            <h2
              id="feed-heading"
              className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-[var(--text)]"
            >
              Activité récente
            </h2>
            <span className="text-xs text-[var(--text-subtle)]">
              Dernières critiques &amp; progressions
            </span>
          </div>

          {activities.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              Aucune activité enregistrée pour l&apos;instant. Notez un numéro ou
              publiez une critique pour lancer le fil.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {activities.map((item) => (
                <article key={item.id} className="flex gap-4 py-5">
                  <Link
                    href={`/comics/${item.comicSlug}`}
                    className="w-16 shrink-0 sm:w-[76px]"
                  >
                    <ComicCover
                      title={item.comicTitle}
                      issueLabel={item.issueBadge}
                      coverUrl={item.comicCoverUrl}
                      palette={item.comicPalette}
                      accentStrip={item.comicAccent}
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-3)] text-[9px] font-bold text-[var(--text)]">
                        {item.initials}
                      </span>
                      <span className="font-bold text-[var(--text)]">
                        {item.displayName}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {item.actionLabel}
                      </span>
                      {item.issueBadge && (
                        <span className="rounded-full bg-[var(--accent-tint)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent)]">
                          {item.issueBadge}
                        </span>
                      )}
                      <span className="ml-auto text-[11px] text-[var(--text-subtle)]">
                        {item.timestamp}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/comics/${item.comicSlug}`}
                        className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold tracking-[-0.02em] text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                      >
                        {item.comicTitle}
                      </Link>
                      {item.rating != null && (
                        <StarRating value={item.rating} size="sm" readOnly />
                      )}
                    </div>

                    {item.reviewExcerpt && (
                      <SpoilerText
                        text={item.reviewExcerpt}
                        defaultHidden={item.hasSpoilers}
                        className="mt-2 text-sm"
                      />
                    )}

                    <div className="mt-3.5 flex items-center gap-3">
                      <ReviewVote
                        initialLikes={item.likes}
                        initialDislikes={item.dislikes}
                      />
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-subtle)]">
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{item.comments}</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-8">
          <section>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="section-label text-[var(--text)] flex items-center gap-1.5">
                <ListOrdered className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Ordres de lecture</span>
              </h2>
              <Link
                href="/lists"
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
              >
                Voir tout
              </Link>
            </div>

            {lists.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--text-subtle)]">
                Aucune liste créée.{" "}
                <Link href="/lists" className="text-[var(--accent)] hover:underline">
                  Créer la première
                </Link>
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {lists.map((list) => (
                  <Link
                    key={list.slug}
                    href="/lists"
                    className="group block space-y-2.5"
                  >
                    {list.items.length > 0 && (
                      <div className="grid grid-cols-4 gap-2">
                        {list.items.slice(0, 4).map((entry) => {
                          const c = getComicBySlug(entry.comicSlug);
                          return (
                            <ComicCover
                              key={entry.comicSlug}
                              title={c?.title ?? entry.comicSlug}
                              palette={c?.palette}
                              accentStrip={c?.accentStrip}
                              interactive={false}
                              className="rounded-lg"
                            />
                          );
                        })}
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                        {list.title}
                      </h3>
                      {list.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-muted)]">
                          {list.description}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-4">
            <div className="flex items-center justify-between">
              <h2 className="section-label text-[var(--text)] flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Activité de la semaine</span>
              </h2>
              <Link
                href="/stats"
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
              >
                Stats
              </Link>
            </div>

            {weeklyLeaders.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-subtle)]">
                Aucun numéro lu ces 7 derniers jours.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {weeklyLeaders.map((row) => (
                  <li
                    key={row.username}
                    className="flex items-center justify-between text-xs"
                  >
                    <Link
                      href={`/profile/${row.username}`}
                      className="flex items-center gap-2.5 hover:text-[var(--accent)] transition-colors"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-2)] text-[10px] font-bold text-[var(--text)] ring-1 ring-white/10">
                        {row.initials}
                      </span>
                      <span className="font-semibold text-[var(--text)]">
                        {row.displayName}
                      </span>
                    </Link>
                    <span className="font-bold tabular-nums text-[var(--text-muted)]">
                      {row.issues}{" "}
                      <span className="font-normal text-[var(--text-subtle)]">
                        n° lus
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
