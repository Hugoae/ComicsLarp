"use client";

import * as React from "react";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Check,
  Heart,
  MessageSquare,
  PenLine,
  Plus,
  RefreshCw,
  Star,
  Users,
} from "lucide-react";
import { cn, formatRating, clampHalfStar } from "@/lib/utils";
import {
  STATUS_META,
  type ComicIssueItem,
  type ReadingStatus,
} from "@/lib/mock-data";
import type { LiveComicItem } from "@/lib/data/queries";
import {
  markIssuesReadUpToAction,
  saveComicEntryAction,
  saveIssueLogAction,
} from "@/app/actions/comics";
import { Button } from "@/components/ui/button";
import { ComicCover } from "@/components/comics/comic-cover";
import { StarRating } from "@/components/comics/star-rating";
import { SpoilerText } from "@/components/comics/spoiler-text";
import { IssueDrawer } from "@/components/comics/issue-drawer";
import { ReviewVote } from "@/components/comics/review-vote";

interface SeriesDetailClientProps {
  comic: LiveComicItem;
  currentUsername: string;
  currentDisplayName: string;
  currentInitials: string;
}

export function SeriesDetailClient({
  comic,
  currentUsername,
  currentDisplayName,
  currentInitials,
}: SeriesDetailClientProps) {
  const [status, setStatus] = React.useState<ReadingStatus>(
    comic.userEntry.status
  );
  const [issues, setIssues] = React.useState<ComicIssueItem[]>(comic.issues);
  const [progress, setProgress] = React.useState<number>(
    comic.userEntry.progress
  );
  const [totalUnits, setTotalUnits] = React.useState<number>(
    comic.userEntry.customTotalUnits
  );
  const [freeRating, setFreeRating] = React.useState<number | null>(
    comic.userEntry.freeRating
  );
  const [isLiked, setIsLiked] = React.useState<boolean>(
    comic.userEntry.isLiked
  );
  const [seriesReview, setSeriesReview] = React.useState<string>(
    comic.userEntry.reviewBody
  );
  const [seriesReviewSpoilers, setSeriesReviewSpoilers] =
    React.useState<boolean>(comic.userEntry.hasSpoilers);
  const [editingReview, setEditingReview] = React.useState<boolean>(false);
  const [activeIssueIndex, setActiveIssueIndex] = React.useState<number | null>(
    null
  );
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);

  const persistEntry = React.useCallback(
    (overrides?: {
      status?: ReadingStatus;
      progress?: number;
      customTotalUnits?: number;
      rating?: number | null;
      reviewBody?: string;
      hasSpoilers?: boolean;
      isLiked?: boolean;
    }) => {
      if (!comic.isLiveDb) return;
      void saveComicEntryAction({
        comicId: comic.id,
        comicSlug: comic.slug,
        status: overrides?.status ?? status,
        progress: overrides?.progress ?? progress,
        customTotalUnits: overrides?.customTotalUnits ?? totalUnits,
        rating:
          overrides && "rating" in overrides
            ? overrides.rating ?? null
            : freeRating,
        reviewBody: overrides?.reviewBody ?? seriesReview,
        hasSpoilers: overrides?.hasSpoilers ?? seriesReviewSpoilers,
        isLiked: overrides?.isLiked ?? isLiked,
      }).then((res) => {
        if (!res.ok) setSaveNotice(res.error);
        else setSaveNotice(null);
      });
    },
    [
      comic.id,
      comic.isLiveDb,
      comic.slug,
      freeRating,
      isLiked,
      progress,
      seriesReview,
      seriesReviewSpoilers,
      status,
      totalUnits,
    ]
  );

  // Automatic average of rated individual issues
  const issueRatingStats = React.useMemo(() => {
    const rated = issues.filter((i) => i.userRating != null);
    if (rated.length === 0) return { avg: null as number | null, count: 0 };
    const sum = rated.reduce((acc, i) => acc + (i.userRating ?? 0), 0);
    return {
      avg: Number((sum / rated.length).toFixed(2)),
      count: rated.length,
    };
  }, [issues]);

  const activeIssue =
    activeIssueIndex != null ? (issues[activeIssueIndex] ?? null) : null;

  const handleIncrementProgress = () => {
    const next = Math.min(totalUnits, progress + 1);
    const nextStatus: ReadingStatus =
      next >= totalUnits
        ? "COMPLETED"
        : status === "PLAN_TO_READ"
          ? "READING"
          : status;
    setProgress(next);
    setStatus(nextStatus);
    setIssues((prev) =>
      prev.map((iss) => (iss.number <= next ? { ...iss, isRead: true } : iss))
    );
    persistEntry({ progress: next, status: nextStatus });
  };

  const handleSaveIssue = (
    issueId: string,
    patch: {
      isRead: boolean;
      userRating: number | null;
      userShortReview: string;
      userHasSpoilers: boolean;
    }
  ) => {
    const targetIssue = issues.find((i) => i.id === issueId);
    setIssues((prev) => {
      const updated = prev.map((iss) =>
        iss.id === issueId ? { ...iss, ...patch } : iss
      );
      const highestRead = updated.reduce(
        (max, iss) => (iss.isRead && iss.number > max ? iss.number : max),
        0
      );
      if (highestRead > progress) {
        setProgress(highestRead);
        if (status === "PLAN_TO_READ") setStatus("READING");
      }
      return updated;
    });

    if (comic.isLiveDb && targetIssue) {
      void saveIssueLogAction({
        comicId: comic.id,
        comicSlug: comic.slug,
        issueId,
        issueNumber: targetIssue.number,
        isRead: patch.isRead,
        rating: patch.userRating,
        shortReview: patch.userShortReview,
        hasSpoilers: patch.userHasSpoilers,
      }).then((res) => {
        if (!res.ok) setSaveNotice(res.error);
        else setSaveNotice(null);
      });
    }
  };

  const handleMarkReadUpTo = (issueNumber: number) => {
    setIssues((prev) =>
      prev.map((iss) =>
        iss.number <= issueNumber ? { ...iss, isRead: true } : iss
      )
    );
    const nextProgress = Math.max(progress, issueNumber);
    const nextStatus: ReadingStatus =
      issueNumber >= totalUnits
        ? "COMPLETED"
        : status === "PLAN_TO_READ"
          ? "READING"
          : status;
    setProgress(nextProgress);
    setStatus(nextStatus);

    if (comic.isLiveDb) {
      void markIssuesReadUpToAction({
        comicId: comic.id,
        comicSlug: comic.slug,
        upToNumber: issueNumber,
      }).then((res) => {
        if (!res.ok) setSaveNotice(res.error);
        else setSaveNotice(null);
      });
    }
  };

  const histogramBuckets = React.useMemo(() => {
    const ratings: number[] = [];
    let countedSelf = false;
    for (const mp of comic.memberProgress) {
      if (mp.username === currentUsername) {
        countedSelf = true;
        if (freeRating != null) ratings.push(freeRating);
      } else if (mp.rating != null) {
        ratings.push(mp.rating);
      }
    }
    if (!countedSelf && freeRating != null) ratings.push(freeRating);

    const counts = Array.from({ length: 10 }, (_, idx) => {
      const val = (idx + 1) * 0.5;
      return { val, count: ratings.filter((r) => r === val).length };
    });
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount, total: ratings.length };
  }, [comic.memberProgress, currentUsername, freeRating]);

  const progressPct =
    totalUnits > 0 ? Math.min(100, Math.round((progress / totalUnits) * 100)) : 0;

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px] overflow-hidden"
      >
        <div
          className="h-full w-full opacity-30 blur-3xl scale-105"
          style={{
            background: `radial-gradient(ellipse at 30% 10%, ${comic.palette[0]} 0%, ${comic.palette[1]} 50%, transparent 80%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--bg)]/70 to-[var(--bg)]" />
      </div>

      <div className="relative mx-auto max-w-[1160px] px-4 pt-6 sm:px-6 md:pt-10">
        {saveNotice && (
          <div className="mb-5 rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-tint)] px-4 py-2.5 text-xs font-medium text-[var(--accent)]">
            {saveNotice}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 md:grid-cols-[224px_minmax(0,1fr)] lg:grid-cols-[232px_minmax(0,1fr)_256px]">
          {/* LEFT COLUMN: Sticky Cover + Action Panel */}
          <aside className="flex flex-col gap-4 md:sticky md:top-20 md:self-start">
            <div className="mx-auto w-44 sm:w-52 md:w-full">
              <ComicCover
                title={comic.title}
                subtitle={comic.editionLabel}
                publisher={comic.publisher}
                coverUrl={comic.coverUrl}
                palette={comic.palette}
                accentStrip={comic.accentStrip}
                interactive={false}
              />
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-4 space-y-4">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Statut de lecture"
                  value={status}
                  onChange={(e) => {
                    const next = e.target.value as ReadingStatus;
                    setStatus(next);
                    persistEntry({ status: next });
                  }}
                  className="h-9 flex-1 rounded-full border border-white/[0.1] bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  {(Object.keys(STATUS_META) as ReadingStatus[]).map((key) => (
                    <option key={key} value={key}>
                      {STATUS_META[key].label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    const next = !isLiked;
                    setIsLiked(next);
                    persistEntry({ isLiked: next });
                  }}
                  aria-label={
                    isLiked ? "Retirer des coups de cœur" : "Coup de cœur"
                  }
                  className={cn(
                    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer",
                    isLiked
                      ? "border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                      : "border-white/[0.1] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  )}
                >
                  <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Progression</span>
                  <span className="font-bold tabular-nums text-[var(--text)]">
                    {progress} / {totalUnits}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--status-reading)] transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={handleIncrementProgress}
                    disabled={progress >= totalUnits}
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Numéro lu (+1)</span>
                  </Button>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--text-subtle)]">
                  <span>{comic.editionLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextTotal = totalUnits === 70 ? 133 : 70;
                      setTotalUnits(nextTotal);
                      persistEntry({ customTotalUnits: nextTotal });
                    }}
                    className="underline decoration-white/20 underline-offset-2 hover:text-[var(--text-muted)] cursor-pointer"
                    title="Adapter le total de numéros à l'édition lue"
                  >
                    Total : {totalUnits}
                  </button>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Note de la série
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[var(--accent)]">
                    {freeRating != null ? `${formatRating(freeRating)} ★` : "Libre"}
                  </span>
                </div>
                <div className="mt-2 flex justify-center rounded-xl bg-[var(--surface-2)] py-2.5">
                  <StarRating
                    value={freeRating}
                    size="md"
                    onChange={(nextVal) => {
                      setFreeRating(nextVal);
                      persistEntry({ rating: nextVal });
                    }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-subtle)] tabular-nums">
                    {issueRatingStats.avg != null
                      ? `Moy. numéros : ${issueRatingStats.avg.toFixed(2)}★ (${issueRatingStats.count})`
                      : "Aucun numéro noté"}
                  </span>
                  {issueRatingStats.avg != null && (
                    <button
                      type="button"
                      onClick={() => {
                        const aligned = clampHalfStar(issueRatingStats.avg!);
                        setFreeRating(aligned);
                        persistEntry({ rating: aligned });
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Aligner</span>
                    </button>
                  )}
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => setEditingReview(true)}
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>
                  {seriesReview.trim()
                    ? "Modifier ma critique"
                    : "Écrire une critique"}
                </span>
              </Button>
            </div>
          </aside>

          {/* CENTER COLUMN */}
          <section className="min-w-0">
            <header>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="rounded-full bg-[var(--accent-tint)] px-2.5 py-0.5 font-bold text-[var(--accent)]">
                  {comic.publisher}
                </span>
                {comic.startYear > 0 && (
                  <span className="tabular-nums font-medium">
                    {comic.startYear}
                    {comic.endYear ? `–${comic.endYear}` : ""}
                  </span>
                )}
                <span className="text-[var(--text-subtle)]">·</span>
                <span>{comic.editionLabel}</span>
              </div>

              <h1 className="mt-2.5 font-[family-name:var(--font-display)] text-3xl sm:text-5xl font-extrabold leading-[1.03] tracking-[-0.03em] text-[var(--text)]">
                {comic.title}
              </h1>

              {comic.creators.length > 0 && (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Par{" "}
                  <span className="font-semibold text-[var(--text)]">
                    {comic.creators.join(", ")}
                  </span>
                </p>
              )}

              <p className="mt-4 max-w-[65ch] text-[15px] leading-[1.65] text-[var(--text)]/85">
                {comic.synopsis}
              </p>
            </header>

            {editingReview && (
              <div className="mt-6 rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface-1)] p-5">
                <div className="flex items-center justify-between">
                  <span className="section-label text-[var(--accent)]">
                    Critique détaillée de la série
                  </span>
                  <span className="text-[11px] text-[var(--text-subtle)]">
                    Spoiler : <code className="text-[var(--text-muted)]">||texte||</code>
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={seriesReview}
                  onChange={(e) => setSeriesReview(e.target.value)}
                  placeholder="Bilan sur l'écriture, le dessin, le rythme et les arcs marquants…"
                  className="mt-3 w-full resize-y rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 py-3 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={seriesReviewSpoilers}
                      onChange={(e) =>
                        setSeriesReviewSpoilers(e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    <span>Contient des spoilers</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingReview(false)}
                    >
                      Annuler
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setEditingReview(false);
                        persistEntry({
                          reviewBody: seriesReview,
                          hasSpoilers: seriesReviewSpoilers,
                        });
                      }}
                    >
                      Publier
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <Tabs.Root defaultValue="issues" className="mt-8">
              <Tabs.List className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[var(--surface-1)] p-1">
                <Tabs.Trigger
                  value="issues"
                  className="rounded-full px-4 py-1.5 text-xs font-bold text-[var(--text-muted)] transition-colors hover:text-[var(--text)] data-[state=active]:bg-[var(--surface-2)] data-[state=active]:text-[var(--text)] cursor-pointer"
                >
                  Numéros ({issues.length}
                  {totalUnits > issues.length ? ` / ${totalUnits}` : ""})
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="reviews"
                  className="rounded-full px-4 py-1.5 text-xs font-bold text-[var(--text-muted)] transition-colors hover:text-[var(--text)] data-[state=active]:bg-[var(--surface-2)] data-[state=active]:text-[var(--text)] cursor-pointer"
                >
                  Critiques (
                  {comic.reviews.length + (seriesReview.trim() ? 1 : 0)})
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="issues" className="pt-5 focus:outline-none">
                {issues.length === 0 ? (
                  <p className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] px-5 py-8 text-center text-sm text-[var(--text-muted)]">
                    Aucun numéro individuel référencé pour cette édition. Utilisez
                    le panneau de gauche pour suivre votre avancement et publier
                    une critique globale.
                  </p>
                ) : (
                  <>
                    <div className="mb-4 flex items-center justify-between gap-2 text-xs text-[var(--text-subtle)]">
                      <span>
                        Sélectionnez un numéro pour le marquer lu, le noter ou
                        rédiger un avis court.
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[var(--text-muted)]">
                        {issues.filter((i) => i.isRead).length} lus affichés
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5">
                      {issues.map((issue, idx) => (
                        <button
                          key={issue.id}
                          type="button"
                          onClick={() => setActiveIssueIndex(idx)}
                          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl cursor-pointer"
                        >
                          <ComicCover
                            title={comic.title}
                            issueLabel={issue.label}
                            coverUrl={issue.coverUrl}
                            palette={issue.palette}
                            accentStrip={comic.accentStrip}
                            className={cn(
                              !issue.isRead &&
                                "opacity-75 group-hover:opacity-100"
                            )}
                          >
                            {issue.isRead && (
                              <span
                                title="Lu"
                                className="absolute left-2 top-2 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--status-done)] text-[#0A140D] shadow-sm"
                              >
                                <Check className="h-3 w-3 stroke-[3]" />
                              </span>
                            )}

                            {(issue.userRating != null ||
                              issue.userShortReview.trim().length > 0 ||
                              issue.memberReviews.length > 0) && (
                              <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-1">
                                {issue.userRating != null ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent)] ring-1 ring-white/10">
                                    <Star className="h-2.5 w-2.5 fill-current" />
                                    {formatRating(issue.userRating)}
                                  </span>
                                ) : (
                                  <span />
                                )}

                                {(issue.userShortReview.trim().length > 0 ||
                                  issue.memberReviews.length > 0) && (
                                  <span
                                    title="Contient un avis"
                                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-[var(--text)] ring-1 ring-white/10"
                                  >
                                    <MessageSquare className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </div>
                            )}
                          </ComicCover>

                          <p className="mt-2 truncate text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--text)]">
                            {issue.label} · {issue.title}
                          </p>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </Tabs.Content>

              <Tabs.Content value="reviews" className="pt-4 focus:outline-none">
                <div className="divide-y divide-white/[0.08]">
                  {seriesReview.trim().length > 0 && (
                    <article className="py-5 first:pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-bold text-[var(--on-accent)]">
                            {currentInitials}
                          </span>
                          <span className="text-sm font-bold text-[var(--text)]">
                            {currentDisplayName}
                          </span>
                          {freeRating != null && (
                            <StarRating value={freeRating} size="sm" readOnly />
                          )}
                          {issueRatingStats.avg != null && (
                            <span className="text-xs tabular-nums text-[var(--text-subtle)]">
                              (moy. numéros {issueRatingStats.avg.toFixed(1)}★)
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingReview(true)}
                          className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          Modifier
                        </button>
                      </div>
                      <SpoilerText
                        text={seriesReview}
                        defaultHidden={seriesReviewSpoilers}
                        className="mt-3"
                      />
                    </article>
                  )}

                  {comic.reviews.map((rev) => (
                    <article key={rev.id} className="py-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-3)] text-[11px] font-bold text-[var(--text)]">
                            {rev.initials}
                          </span>
                          <span className="text-sm font-bold text-[var(--text)]">
                            {rev.displayName}
                          </span>
                          <StarRating value={rev.rating} size="sm" readOnly />
                          {rev.issueAvg != null && (
                            <span className="text-xs tabular-nums text-[var(--text-subtle)]">
                              (moy. {rev.issueAvg.toFixed(1)}★)
                            </span>
                          )}
                        </div>
                        <span className="text-xs tabular-nums text-[var(--text-subtle)]">
                          {rev.progressLabel} · {rev.date}
                        </span>
                      </div>
                      <SpoilerText
                        text={rev.body}
                        defaultHidden={rev.hasSpoilers}
                        className="mt-3"
                      />
                      <div className="mt-3.5 flex items-center gap-3">
                        <ReviewVote
                          initialLikes={rev.likes}
                          initialDislikes={rev.dislikes}
                          initialUserVote={rev.userVote ?? 0}
                          targetType={comic.isLiveDb ? "entry" : undefined}
                          targetId={comic.isLiveDb ? rev.id : undefined}
                          revalidateRoute={`/comics/${comic.slug}`}
                        />
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-subtle)]">
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{rev.comments}</span>
                        </span>
                      </div>
                    </article>
                  ))}

                  {comic.reviews.length === 0 && !seriesReview.trim() && (
                    <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                      Aucune critique publiée sur cette série pour le moment.
                    </p>
                  )}
                </div>
              </Tabs.Content>
            </Tabs.Root>
          </section>

          {/* RIGHT COLUMN */}
          <aside className="space-y-6 md:col-span-2 lg:col-span-1">
            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-4">
              <div className="flex items-baseline justify-between">
                <span className="section-label">Note moyenne</span>
                <span className="font-[family-name:var(--font-display)] text-2xl font-extrabold tabular-nums text-[var(--accent)]">
                  {comic.communityAvgRating > 0
                    ? comic.communityAvgRating.toFixed(1)
                    : "—"}{" "}
                  <span className="text-sm font-medium text-[var(--text-subtle)]">
                    / 5
                  </span>
                </span>
              </div>

              <div className="mt-3 flex h-12 items-end gap-1.5 border-b border-white/[0.08] pb-2">
                {histogramBuckets.counts.map((b) => {
                  const pct =
                    b.count > 0
                      ? Math.max(
                          18,
                          Math.round((b.count / histogramBuckets.maxCount) * 100)
                        )
                      : 10;
                  return (
                    <div
                      key={b.val}
                      title={`${formatRating(b.val)} ★ : ${b.count} note${b.count > 1 ? "s" : ""}`}
                      className="flex h-full flex-1 items-end"
                    >
                      <div
                        className={cn(
                          "w-full rounded-t-full transition-all",
                          b.count > 0 ? "bg-[var(--accent)]" : "bg-white/[0.07]"
                        )}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-[var(--text-subtle)]">
                <span>0.5 ★</span>
                <span>{histogramBuckets.total} notes</span>
                <span>5.0 ★</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[var(--surface-1)] p-4">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="section-label">Progression des membres</span>
              </div>

              {comic.memberProgress.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--text-subtle)]">
                  Personne ne suit encore cette série.
                </p>
              ) : (
                <ul className="mt-4 space-y-3.5">
                  {comic.memberProgress.map((mp) => {
                    const isMe = mp.username === currentUsername;
                    const curProg = isMe ? progress : mp.progress;
                    const curTot = isMe ? totalUnits : mp.totalUnits;
                    const curStatus = isMe ? status : mp.status;
                    const curRating = isMe ? freeRating : mp.rating;
                    const curPct =
                      curTot > 0
                        ? Math.min(100, Math.round((curProg / curTot) * 100))
                        : 0;

                    return (
                      <li key={mp.username} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                                isMe
                                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                                  : "bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-white/10"
                              )}
                            >
                              {mp.initials}
                            </span>
                            <span className="truncate font-semibold text-[var(--text)]">
                              {mp.displayName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            {curRating != null && (
                              <span className="text-[11px] font-bold text-[var(--accent)]">
                                {formatRating(curRating)}★
                              </span>
                            )}
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {curStatus === "PLAN_TO_READ"
                                ? "À lire"
                                : `${curProg}/${curTot}`}
                            </span>
                          </div>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-200",
                              curStatus === "COMPLETED"
                                ? "bg-[var(--status-done)]"
                                : curStatus === "READING"
                                  ? "bg-[var(--status-reading)]"
                                  : "bg-white/20"
                            )}
                            style={{ width: `${curPct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>

      <IssueDrawer
        open={activeIssueIndex != null}
        onOpenChange={(isOpen) => !isOpen && setActiveIssueIndex(null)}
        seriesTitle={comic.title}
        publisher={comic.publisher}
        accentStrip={comic.accentStrip}
        issue={activeIssue}
        hasPrev={activeIssueIndex != null && activeIssueIndex > 0}
        hasNext={
          activeIssueIndex != null && activeIssueIndex < issues.length - 1
        }
        onNavigate={(dir) => {
          if (activeIssueIndex == null) return;
          setActiveIssueIndex(
            dir === "prev"
              ? Math.max(0, activeIssueIndex - 1)
              : Math.min(issues.length - 1, activeIssueIndex + 1)
          );
        }}
        onSaveIssue={handleSaveIssue}
        onMarkReadUpTo={handleMarkReadUpTo}
      />
    </div>
  );
}
