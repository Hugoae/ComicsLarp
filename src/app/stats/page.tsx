import Link from "next/link";
import { BarChart3, Star, Trophy } from "lucide-react";
import { COMICS } from "@/lib/mock-data";
import { formatRating } from "@/lib/utils";
import { ComicCover } from "@/components/comics/comic-cover";

export default function StatsPage() {
  const publishers = [
    { name: "Marvel / Panini VF", count: 44, pct: 46 },
    { name: "DC / Urban Comics", count: 28, pct: 29 },
    { name: "Image / Delcourt", count: 18, pct: 19 },
    { name: "Indépendants & Autres", count: 6, pct: 6 },
  ];

  const topRated = [...COMICS].sort(
    (a, b) => b.communityAvgRating - a.communityAvgRating
  );

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-9 space-y-10">
      <header className="border-b border-white/[0.08] pb-5">
        <p className="section-label text-[var(--accent)]">Vue d&apos;ensemble</p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--text)]">
          Statistiques
        </h1>
      </header>

      {/* Top KPI Row */}
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Numéros lus", value: "312" },
          { label: "Séries suivies", value: "18" },
          { label: "Note moyenne", value: "4.4 ★" },
          { label: "Critiques & avis", value: "67" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-4"
          >
            <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--text-subtle)]">
              {kpi.label}
            </dt>
            <dd className="mt-1 font-[family-name:var(--font-display)] text-3xl font-extrabold tabular-nums text-[var(--text)]">
              {kpi.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Publisher Breakdown */}
        <section className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-5">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
            <BarChart3 className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="section-label text-[var(--text)]">
              Répartition par éditeur
            </h2>
          </div>
          <ul className="mt-5 space-y-4">
            {publishers.map((p) => (
              <li key={p.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text)]">
                    {p.name}
                  </span>
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {p.count} lectures · {p.pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${p.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Highest Rated */}
        <section className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-5">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
            <Trophy className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="section-label text-[var(--text)]">
              Les mieux notés
            </h2>
          </div>

          <ol className="mt-3 divide-y divide-white/[0.07]">
            {topRated.slice(0, 5).map((comic, idx) => (
              <li key={comic.slug} className="flex items-center gap-3.5 py-3">
                <span className="w-6 font-[family-name:var(--font-display)] text-xl font-extrabold tabular-nums text-[var(--text-subtle)]">
                  {idx + 1}
                </span>
                <Link href={`/comics/${comic.slug}`} className="w-10 shrink-0">
                  <ComicCover
                    title={comic.title}
                    palette={comic.palette}
                    accentStrip={comic.accentStrip}
                    interactive={false}
                    className="rounded-lg"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/comics/${comic.slug}`}
                    className="truncate block text-sm font-bold text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                  >
                    {comic.title}
                  </Link>
                  <p className="truncate text-xs text-[var(--text-subtle)]">
                    {comic.publisher}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-bold tabular-nums text-[var(--accent)]">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {formatRating(comic.communityAvgRating)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
