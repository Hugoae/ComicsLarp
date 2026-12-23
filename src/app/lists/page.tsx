import Link from "next/link";
import { Check, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getHomeFeedData } from "@/lib/data/queries";
import { getComicBySlug } from "@/lib/mock-data";
import { ComicCover } from "@/components/comics/comic-cover";
import { NewListModal } from "@/components/lists/new-list-modal";

export const dynamic = "force-dynamic";

export default async function ListsPage() {
  const currentUser = await getCurrentUser();
  const { lists } = await getHomeFeedData(currentUser);

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-9 space-y-10">
      <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-label text-[var(--accent)]">
            Listes &amp; Ordres de lecture
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--text)]">
            Parcours de lecture
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-[var(--text-muted)]">
            Guides de lecture ordonnés et listes collaboratives avec suivi
            d&apos;avancement par étape.
          </p>
        </div>
        <NewListModal />
      </header>

      {lists.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-12 text-center text-sm text-[var(--text-muted)]">
          Aucun parcours créé pour l&apos;instant. Cliquez sur « Nouvelle liste »
          pour démarrer.
        </div>
      ) : (
        <div className="space-y-12">
          {lists.map((list) => (
            <section key={list.slug} className="space-y-5">
              <div className="flex flex-col gap-2 border-b border-white/[0.08] pb-3.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[var(--text)]">
                    {list.title}
                  </h2>
                  {list.description && (
                    <p className="mt-1 max-w-[65ch] text-sm text-[var(--text-muted)]">
                      {list.description}
                    </p>
                  )}
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[var(--surface-1)] px-3 py-1 text-xs text-[var(--text-muted)]">
                  <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {list.isCollaborative ? "Collaboratif" : "Liste"} ·{" "}
                    {list.creators.join(", ")}
                  </span>
                </div>
              </div>

              {list.items.length === 0 ? (
                <p className="text-xs text-[var(--text-subtle)]">
                  Cette liste est vide pour le moment.
                </p>
              ) : (
                <ol className="divide-y divide-white/[0.08]">
                  {list.items.map((entry) => {
                    const comic = getComicBySlug(entry.comicSlug);
                    if (!comic) return null;
                    const stepNumber = String(entry.position).padStart(2, "0");

                    return (
                      <li
                        key={entry.comicSlug}
                        className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-4">
                          <span className="w-8 shrink-0 font-[family-name:var(--font-display)] text-2xl font-extrabold tabular-nums text-[var(--accent)]">
                            {stepNumber}
                          </span>
                          <Link
                            href={`/comics/${comic.slug}`}
                            className="w-16 shrink-0"
                          >
                            <ComicCover
                              title={comic.title}
                              palette={comic.palette}
                              accentStrip={comic.accentStrip}
                            />
                          </Link>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <Link
                              href={`/comics/${comic.slug}`}
                              className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold tracking-[-0.02em] text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                            >
                              {comic.title}
                            </Link>
                            <span className="text-xs text-[var(--text-subtle)]">
                              {comic.publisher} · {comic.editionLabel}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="mt-1 max-w-[60ch] text-sm text-[var(--text-muted)]">
                              {entry.note}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--text-subtle)]">
                            Terminé par
                          </span>
                          {entry.completedBy.length === 0 ? (
                            <span className="text-xs text-[var(--text-subtle)]">
                              En cours
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {entry.completedBy.map((initials) => (
                                <span
                                  key={initials}
                                  className="inline-flex items-center gap-1 rounded-full bg-[var(--status-done-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-done)] ring-1 ring-[var(--status-done)]/25"
                                >
                                  <Check className="h-3 w-3 stroke-[2.5]" />
                                  {initials}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
