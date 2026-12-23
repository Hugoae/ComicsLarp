"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  BookPlus,
  ChevronRight,
  ImagePlus,
  Loader2,
  Search,
  Star,
  X,
} from "lucide-react";
import { cn, formatRating } from "@/lib/utils";
import { STATUS_META } from "@/lib/mock-data";
import type { LiveComicItem } from "@/lib/data/queries";
import type { UnifiedSearchItem } from "@/app/api/comics/search/route";
import { Button } from "@/components/ui/button";
import { ComicCover } from "@/components/comics/comic-cover";

type FilterKind = "ALL" | "SERIES" | "EDITION";

interface ExploreClientProps {
  initialCatalog: LiveComicItem[];
}

export function ExploreClient({ initialCatalog }: ExploreClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = React.useState(initialQuery);
  const [filterKind, setFilterKind] = React.useState<FilterKind>("ALL");

  // Unified search state
  const [seriesResults, setSeriesResults] = React.useState<UnifiedSearchItem[]>(
    []
  );
  const [editionResults, setEditionResults] = React.useState<
    UnifiedSearchItem[]
  >([]);
  const [searching, setSearching] = React.useState(false);
  const [openingKey, setOpeningKey] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Manual creation modal state
  const [manualOpen, setManualOpen] = React.useState(false);
  const [manualSubmitting, setManualSubmitting] = React.useState(false);
  const [manualError, setManualError] = React.useState<string | null>(null);
  const [coverPreview, setCoverPreview] = React.useState<string | null>(null);

  const isSearching = query.trim().length > 0;

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSeriesResults([]);
      setEditionResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setFeedbackError(null);
      try {
        const res = await fetch(
          `/api/comics/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as {
          series?: UnifiedSearchItem[];
          editions?: UnifiedSearchItem[];
        };
        setSeriesResults(data.series ?? []);
        setEditionResults(data.editions ?? []);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setFeedbackError("Erreur lors de la recherche. Réessayez.");
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  // Transparent click-to-open: opens local slug directly, or imports silently behind the scenes
  const handleOpenItem = async (item: UnifiedSearchItem) => {
    if (item.localSlug) {
      router.push(`/comics/${item.localSlug}`);
      return;
    }
    if (!item.importPayload) return;

    setOpeningKey(item.key);
    setFeedbackError(null);
    try {
      const res = await fetch("/api/comics/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.importPayload),
      });
      const data = (await res.json()) as { slug?: string; error?: string };
      if (!res.ok || !data.slug) {
        setFeedbackError(data.error ?? "Impossible d'ouvrir cette fiche.");
        return;
      }
      router.push(`/comics/${data.slug}`);
    } catch {
      setFeedbackError("Erreur réseau lors de l'ouverture de la fiche.");
    } finally {
      setOpeningKey(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setManualSubmitting(true);
    setManualError(null);

    try {
      const formData = new FormData(e.currentTarget);
      const res = await fetch("/api/comics/manual", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { slug?: string; error?: string };
      if (!res.ok || !data.slug) {
        setManualError(data.error ?? "Impossible de créer la fiche.");
        return;
      }
      setManualOpen(false);
      setCoverPreview(null);
      router.push(`/comics/${data.slug}`);
    } catch {
      setManualError("Erreur réseau lors de la création.");
    } finally {
      setManualSubmitting(false);
    }
  };

  const filteredCatalog = React.useMemo(() => {
    return initialCatalog.filter((c) => {
      if (filterKind === "SERIES") return c.type === "SERIES";
      if (filterKind === "EDITION") return c.type !== "SERIES";
      return true;
    });
  }, [initialCatalog, filterKind]);

  const showSeries = filterKind === "ALL" || filterKind === "SERIES";
  const showEditions = filterKind === "ALL" || filterKind === "EDITION";

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-9 space-y-7">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--text)]">
            Rechercher un comic
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Tapez un titre pour trouver la série complète ou un tome précis.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setManualOpen(true)}
        >
          <BookPlus className="h-4 w-4 text-[var(--accent)]" />
          <span>Créer une fiche</span>
        </Button>
      </header>

      {/* Single Unified Search Bar + Simple Filter Pills */}
      <div className="space-y-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ultimate Spider-Man, Batman, Invincible, Watchmen…"
            className="h-12 w-full rounded-2xl border border-white/[0.12] bg-[var(--surface-1)] pl-11 pr-10 text-base text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--text-subtle)] hover:bg-white/[0.06] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "ALL", label: "Tout" },
              { id: "SERIES", label: "Séries" },
              { id: "EDITION", label: "Albums & Tomes" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterKind(pill.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                filterKind === pill.id
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "border border-white/[0.09] bg-[var(--surface-1)] text-[var(--text-muted)] hover:text-[var(--text)]"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {feedbackError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-xs text-[var(--status-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedbackError}</span>
        </div>
      )}

      {/* LIVE UNIFIED SEARCH RESULTS (Comics Tracker layout: Séries + Résultats) */}
      {isSearching ? (
        searching ? (
          <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>Recherche pour « {query.trim()} »…</span>
          </div>
        ) : seriesResults.length === 0 && editionResults.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--text)]">
              Aucun résultat pour « {query.trim()} ».
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Essayez le titre original ou créez directement la fiche avec vos
              propres numéros.
            </p>
            <Button
              variant="primary"
              size="sm"
              className="mt-4"
              onClick={() => setManualOpen(true)}
            >
              Créer « {query.trim()} » manuellement
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            {/* SÉRIES SECTION (Clean 2-column list just like Comics Tracker) */}
            {showSeries && seriesResults.length > 0 && (
              <section>
                <div className="mb-3 flex items-baseline gap-2.5 border-b border-white/[0.08] pb-2.5">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
                    Séries
                  </h2>
                  <span className="text-xs font-bold tabular-nums text-[var(--accent)]">
                    {seriesResults.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {seriesResults.map((item) => {
                    const isOpening = openingKey === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={Boolean(openingKey)}
                        onClick={() => handleOpenItem(item)}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[var(--surface-1)] px-4 py-3 text-left transition-all hover:border-[var(--accent)]/50 hover:bg-[var(--surface-2)] disabled:opacity-60 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="w-10 shrink-0">
                            <ComicCover
                              title={item.title}
                              coverUrl={item.coverUrl}
                              interactive={false}
                              className="rounded-md"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                              {item.title}
                              {item.startYear ? ` (${item.startYear})` : ""}
                            </p>
                            <p className="truncate text-xs text-[var(--text-subtle)]">
                              {item.publisher ?? "Série"}
                              {item.issueCount
                                ? ` · ${item.issueCount} numéros`
                                : ""}
                            </p>
                          </div>
                        </div>

                        {isOpening ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-subtle)] group-hover:text-[var(--accent)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ALBUMS & TOMES SECTION (Edge-to-edge cover grid) */}
            {showEditions && editionResults.length > 0 && (
              <section>
                <div className="mb-4 flex items-baseline gap-2.5 border-b border-white/[0.08] pb-2.5">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
                    Albums &amp; Tomes
                  </h2>
                  <span className="text-xs font-bold tabular-nums text-[var(--text-subtle)]">
                    {editionResults.length}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                  {editionResults.map((item) => {
                    const isOpening = openingKey === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={Boolean(openingKey)}
                        onClick={() => handleOpenItem(item)}
                        className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl disabled:opacity-60 cursor-pointer"
                      >
                        <ComicCover
                          title={item.title}
                          publisher={item.publisher}
                          coverUrl={item.coverUrl}
                        >
                          {isOpening && (
                            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65">
                              <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                            </div>
                          )}
                        </ComicCover>
                        <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-subtle)]">
                          {item.publisher ?? "Édition"}
                          {item.startYear ? ` · ${item.startYear}` : ""}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )
      ) : (
        /* DEFAULT CATALOG VIEW WHEN SEARCH BAR IS EMPTY */
        <section>
          <div className="mb-4 flex items-baseline justify-between border-b border-white/[0.08] pb-2.5">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
              Bibliothèque ({filteredCatalog.length})
            </h2>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--text)]">
                La bibliothèque est encore vide.
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tapez un titre dans la barre ci-dessus ou créez votre première
                série (ex. Ultimate Spider-Man, 70 numéros).
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-4"
                onClick={() => setManualOpen(true)}
              >
                Créer une fiche
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {filteredCatalog.map((comic) => {
                const st = STATUS_META[comic.userEntry.status];
                return (
                  <Link
                    key={comic.slug}
                    href={`/comics/${comic.slug}`}
                    className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
                  >
                    <ComicCover
                      title={comic.title}
                      subtitle={comic.editionLabel}
                      publisher={comic.publisher}
                      coverUrl={comic.coverUrl}
                      palette={comic.palette}
                      accentStrip={comic.accentStrip}
                    >
                      {comic.communityAvgRating > 0 && (
                        <span className="absolute right-2 bottom-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent)] ring-1 ring-white/10">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {formatRating(comic.communityAvgRating)}
                        </span>
                      )}
                    </ComicCover>
                    <div className="mt-2 space-y-0.5">
                      <p className="truncate text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                        {comic.title}
                      </p>
                      <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-subtle)]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              st.dotClass
                            )}
                          />
                          <span>{st.label}</span>
                        </span>
                        {comic.startYear > 0 && (
                          <span className="tabular-nums">{comic.startYear}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Manual Comic Creation Modal */}
      <Dialog.Root open={manualOpen} onOpenChange={setManualOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-white/[0.12] bg-[var(--surface-1)] p-6 shadow-2xl focus:outline-none">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
                Créer une fiche comic
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer"
                  className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-white/[0.07] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
              {manualError && (
                <div className="rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger)]">
                  {manualError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Titre *
                  </label>
                  <input
                    name="title"
                    required
                    defaultValue={query.trim()}
                    placeholder="Ex. Ultimate Spider-Man (2001)"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Format
                  </label>
                  <select
                    name="type"
                    defaultValue="SERIES"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="SERIES">Série (avec grille de numéros)</option>
                    <option value="GRAPHIC_NOVEL">Roman graphique / Tome</option>
                    <option value="ONESHOT">One-shot / Mini-série</option>
                    <option value="VOLUME">Intégrale / Omnibus</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Nombre de numéros / tomes
                  </label>
                  <input
                    name="defaultTotalUnits"
                    type="number"
                    min={1}
                    max={1000}
                    defaultValue={70}
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-sm tabular-nums text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Éditeur
                  </label>
                  <input
                    name="publisher"
                    placeholder="Marvel / Panini VF"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Année
                  </label>
                  <input
                    name="startYear"
                    type="number"
                    min={1900}
                    max={2100}
                    placeholder="2001"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-sm tabular-nums text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Auteurs (séparés par des virgules)
                  </label>
                  <input
                    name="creators"
                    placeholder="Brian Michael Bendis, Mark Bagley"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Couverture
                  </label>
                  <label className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/[0.14] bg-[var(--surface-2)] px-3.5 py-3 text-xs text-[var(--text-muted)] hover:border-[var(--accent)]/60">
                    <ImagePlus className="h-4 w-4 text-[var(--accent)] shrink-0" />
                    <span className="truncate">
                      {coverPreview
                        ? "Image sélectionnée (cliquer pour changer)"
                        : "Importer une image JPG / PNG / WebP (max 8 Mo)"}
                    </span>
                    <input
                      name="cover"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setCoverPreview(URL.createObjectURL(f));
                      }}
                    />
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[var(--text-muted)]">
                    Synopsis
                  </label>
                  <textarea
                    name="synopsis"
                    rows={3}
                    placeholder="Court résumé de la série ou du tome…"
                    className="mt-1.5 w-full resize-none rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setManualOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={manualSubmitting}
                >
                  {manualSubmitting ? "Création…" : "Créer la fiche"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
