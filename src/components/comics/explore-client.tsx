"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  BookPlus,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  Search,
  Star,
  X,
} from "lucide-react";
import { cn, formatRating } from "@/lib/utils";
import { STATUS_META, type ComicType } from "@/lib/mock-data";
import type { LiveComicItem } from "@/lib/data/queries";
import type { ExternalComicSearchResult } from "@/lib/comics/providers";
import { Button } from "@/components/ui/button";
import { ComicCover } from "@/components/comics/comic-cover";

type SourceTab = "CATALOG" | "METRON" | "GOOGLE_BOOKS";

interface ExploreClientProps {
  initialCatalog: LiveComicItem[];
  isLiveDb: boolean;
  providersStatus: {
    metron: boolean;
    comicvine: boolean;
    googleBooks: boolean;
  };
}

export function ExploreClient({
  initialCatalog,
  isLiveDb,
  providersStatus,
}: ExploreClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = React.useState(initialQuery);
  const [sourceTab, setSourceTab] = React.useState<SourceTab>(
    initialQuery ? "METRON" : "CATALOG"
  );
  const [typeFilter, setTypeFilter] = React.useState<ComicType | "ALL">("ALL");

  // External search state
  const [externalResults, setExternalResults] = React.useState<
    ExternalComicSearchResult[]
  >([]);
  const [searching, setSearching] = React.useState(false);
  const [importingId, setImportingId] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  // Manual creation modal state
  const [manualOpen, setManualOpen] = React.useState(false);
  const [manualSubmitting, setManualSubmitting] = React.useState(false);
  const [manualError, setManualError] = React.useState<string | null>(null);
  const [coverPreview, setCoverPreview] = React.useState<string | null>(null);

  const catalogResults = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialCatalog.filter((c) => {
      if (typeFilter !== "ALL" && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.frenchTitle?.toLowerCase().includes(q) ?? false) ||
        c.publisher.toLowerCase().includes(q) ||
        c.creators.some((cr) => cr.toLowerCase().includes(q))
      );
    });
  }, [initialCatalog, query, typeFilter]);

  const runExternalSearch = React.useCallback(
    async (targetQuery: string, tab: SourceTab) => {
      if (tab === "CATALOG" || !targetQuery.trim()) {
        setExternalResults([]);
        return;
      }
      setSearching(true);
      setFeedbackError(null);
      try {
        const src = tab === "METRON" ? "metron" : "google_books";
        const res = await fetch(
          `/api/comics/search?q=${encodeURIComponent(targetQuery.trim())}&source=${src}`
        );
        const data = (await res.json()) as {
          results?: ExternalComicSearchResult[];
        };
        setExternalResults(data.results ?? []);
      } catch {
        setFeedbackError("Impossible d'interroger la source externe.");
      } finally {
        setSearching(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (sourceTab === "CATALOG") return;
    const handle = window.setTimeout(() => {
      void runExternalSearch(query, sourceTab);
    }, 350);
    return () => window.clearTimeout(handle);
  }, [query, sourceTab, runExternalSearch]);

  const handleImport = async (item: ExternalComicSearchResult) => {
    if (item.localSlug) {
      router.push(`/comics/${item.localSlug}`);
      return;
    }

    setImportingId(`${item.source}:${item.externalId}`);
    setFeedbackError(null);
    try {
      const res = await fetch("/api/comics/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const data = (await res.json()) as { slug?: string; error?: string };
      if (!res.ok || !data.slug) {
        setFeedbackError(data.error ?? "Échec de l'import.");
        return;
      }
      router.push(`/comics/${data.slug}`);
    } catch {
      setFeedbackError("Erreur réseau pendant l'import.");
    } finally {
      setImportingId(null);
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

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-9 space-y-6">
      <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-label text-[var(--accent)]">
            Catalogue &amp; Import
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--text)]">
            Explorer les comics
          </h1>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setManualOpen(true)}
        >
          <BookPlus className="h-4 w-4 text-[var(--accent)]" />
          <span>Ajouter une fiche manuelle</span>
        </Button>
      </header>

      {/* Search & Source Switcher */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-lg">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              sourceTab === "GOOGLE_BOOKS"
                ? "Titre VF (ex. Batman La Cour des Hiboux) ou ISBN…"
                : "Ultimate Spider-Man, Invincible, Watchmen…"
            }
            className="h-10 w-full rounded-full border border-white/[0.1] bg-[var(--surface-1)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-full border border-white/[0.08] bg-[var(--surface-1)] p-1 text-xs">
          {(
            [
              { id: "CATALOG", label: "Catalogue" },
              { id: "METRON", label: "Metron / VO" },
              { id: "GOOGLE_BOOKS", label: "Tomes VF / ISBN" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSourceTab(tab.id);
                setFeedbackError(null);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-semibold transition-colors cursor-pointer",
                sourceTab === tab.id
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              )}
            >
              {tab.label}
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

      {/* CATALOG TAB */}
      {sourceTab === "CATALOG" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: "Tout" },
                { id: "SERIES", label: "Séries" },
                { id: "GRAPHIC_NOVEL", label: "Romans graphiques" },
                { id: "ONESHOT", label: "Mini-séries & One-shots" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setTypeFilter(pill.id)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  typeFilter === pill.id
                    ? "border-[var(--accent)]/40 bg-[var(--accent-tint)] text-[var(--accent)]"
                    : "border-white/[0.08] bg-[var(--surface-1)] text-[var(--text-muted)] hover:text-[var(--text)]"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {catalogResults.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--text)]">
                Aucun comic trouvé dans le catalogue local.
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Utilisez les onglets Metron / Tomes VF pour importer un titre ou
                créez une fiche manuelle.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setSourceTab("GOOGLE_BOOKS")}
                >
                  Chercher en VF (Google Books)
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setManualOpen(true)}
                >
                  Fiche manuelle
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {catalogResults.map((comic) => {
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
        </>
      ) : (
        /* EXTERNAL SEARCH & LAZY-IMPORT TAB */
        <div className="space-y-4">
          {sourceTab === "METRON" &&
            !providersStatus.metron &&
            !providersStatus.comicvine && (
              <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-4 py-3 text-xs text-[var(--text-muted)]">
                Ajoutez{" "}
                <code className="text-[var(--accent)]">METRON_USERNAME</code> /{" "}
                <code className="text-[var(--accent)]">METRON_PASSWORD</code> (ou{" "}
                <code className="text-[var(--accent)]">COMICVINE_API_KEY</code>)
                dans <code className="text-[var(--text)]">.env.local</code> pour
                rechercher les séries VO. L&apos;onglet{" "}
                <strong className="text-[var(--text)]">Tomes VF / ISBN</strong>{" "}
                fonctionne déjà sans clé.
              </div>
            )}

          {!isLiveDb && (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-4 py-3 text-xs text-[var(--text-muted)]">
              La recherche externe fonctionne, mais configurez{" "}
              <code className="text-[var(--accent)]">DATABASE_URL</code> dans{" "}
              <code className="text-[var(--text)]">.env.local</code> pour
              enregistrer les imports en base.
            </div>
          )}

          {searching ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              <span>Recherche en cours…</span>
            </div>
          ) : !query.trim() ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-10 text-center text-sm text-[var(--text-muted)]">
              Saisissez un titre ou un ISBN ci-dessus pour lancer la recherche
              {sourceTab === "METRON" ? " Metron / Comic Vine" : " Google Books VF"}.
            </div>
          ) : externalResults.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-6 py-10 text-center">
              <p className="text-sm text-[var(--text-muted)]">
                Aucun résultat pour « {query.trim()} ».
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => setManualOpen(true)}
              >
                Créer une fiche manuelle
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {externalResults.map((item) => {
                const key = `${item.source}:${item.externalId}`;
                const isImporting = importingId === key;

                return (
                  <div
                    key={key}
                    className="flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-3.5"
                  >
                    <div className="w-20 shrink-0">
                      <ComicCover
                        title={item.title}
                        publisher={item.publisher}
                        coverUrl={item.coverUrl}
                        interactive={false}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <p className="line-clamp-2 font-[family-name:var(--font-display)] text-base font-extrabold leading-tight text-[var(--text)]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
                          {item.publisher ?? "Éditeur inconnu"}
                          {item.startYear ? ` · ${item.startYear}` : ""}
                          {item.issueCount ? ` · ${item.issueCount} n°` : ""}
                        </p>
                        {item.isbn && (
                          <p className="mt-0.5 text-[11px] tabular-nums text-[var(--text-subtle)]">
                            ISBN {item.isbn}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-subtle)]">
                          {item.source === "GOOGLE_BOOKS"
                            ? "Google Books"
                            : item.source === "OPEN_LIBRARY"
                              ? "Open Library"
                              : item.source === "METRON"
                                ? "Metron"
                                : "Comic Vine"}
                        </span>

                        <Button
                          variant={item.localSlug ? "secondary" : "primary"}
                          size="sm"
                          disabled={isImporting}
                          onClick={() => handleImport(item)}
                        >
                          {isImporting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : item.localSlug ? (
                            <ExternalLink className="h-3.5 w-3.5" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isImporting
                              ? "Import…"
                              : item.localSlug
                                ? "Ouvrir"
                                : "Importer"}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Manual Comic Creation Modal (with Cloudflare R2 WebP Cover Upload) */}
      <Dialog.Root open={manualOpen} onOpenChange={setManualOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-white/[0.12] bg-[var(--surface-1)] p-6 shadow-2xl focus:outline-none">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
                Ajouter une fiche manuelle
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
                    Année de début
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
                    Couverture (optimisée WebP sur Cloudflare R2)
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
