"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  MessageSquare,
  X,
} from "lucide-react";
import { cn, formatRating } from "@/lib/utils";
import type { ComicIssueItem } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { ComicCover } from "@/components/comics/comic-cover";
import { StarRating } from "@/components/comics/star-rating";
import { SpoilerText } from "@/components/comics/spoiler-text";
import { ReviewVote } from "@/components/comics/review-vote";

interface IssueDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seriesTitle: string;
  publisher: string;
  accentStrip: string;
  issue: ComicIssueItem | null;
  hasPrev: boolean;
  hasNext: boolean;
  onNavigate: (direction: "prev" | "next") => void;
  onSaveIssue: (
    issueId: string,
    patch: {
      isRead: boolean;
      userRating: number | null;
      userShortReview: string;
      userHasSpoilers: boolean;
    }
  ) => void;
  onMarkReadUpTo: (issueNumber: number) => void;
}

/**
 * Responsive issue logger:
 * - Desktop (md+): slides in from the right so the issue grid stays visible.
 * - Mobile (<md): slides up as a rounded Bottom Sheet.
 */
export function IssueDrawer({
  open,
  onOpenChange,
  seriesTitle,
  publisher,
  accentStrip,
  issue,
  hasPrev,
  hasNext,
  onNavigate,
  onSaveIssue,
  onMarkReadUpTo,
}: IssueDrawerProps) {
  const [isRead, setIsRead] = React.useState(false);
  const [rating, setRating] = React.useState<number | null>(null);
  const [shortReview, setShortReview] = React.useState("");
  const [hasSpoilers, setHasSpoilers] = React.useState(false);
  const [savedFeedback, setSavedFeedback] = React.useState(false);

  React.useEffect(() => {
    if (!issue) return;
    setIsRead(issue.isRead);
    setRating(issue.userRating);
    setShortReview(issue.userShortReview);
    setHasSpoilers(issue.userHasSpoilers);
    setSavedFeedback(false);
  }, [issue]);

  if (!issue) return null;

  const commit = (
    overrides?: Partial<{
      isRead: boolean;
      rating: number | null;
      shortReview: string;
      hasSpoilers: boolean;
    }>
  ) => {
    const nextIsRead = overrides?.isRead ?? isRead;
    const nextRating =
      overrides && "rating" in overrides ? (overrides.rating ?? null) : rating;
    const nextReview = overrides?.shortReview ?? shortReview;
    const nextSpoilers = overrides?.hasSpoilers ?? hasSpoilers;

    onSaveIssue(issue.id, {
      isRead: nextIsRead,
      userRating: nextRating,
      userShortReview: nextReview,
      userHasSpoilers: nextSpoilers,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1400);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-3xl border-t border-white/[0.12] bg-[var(--surface-1)] shadow-2xl focus:outline-none md:inset-y-3 md:left-auto md:right-3 md:max-h-[calc(100dvh-1.5rem)] md:w-full md:max-w-[450px] md:rounded-2xl md:border">
          {/* Mobile pull indicator */}
          <div className="flex justify-center pt-3 md:hidden">
            <span className="h-1 w-10 rounded-full bg-white/15" />
          </div>

          {/* Top Bar with Prev/Next navigation */}
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => onNavigate("prev")}
                aria-label="Numéro précédent"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-[var(--surface-2)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => onNavigate("next")}
                aria-label="Numéro suivant"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-[var(--surface-2)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="ml-2 rounded-full bg-[var(--accent-tint)] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[var(--accent)]">
                {issue.label}
              </span>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-white/[0.07] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            {/* Issue Identity */}
            <div className="flex gap-4">
              <div className="w-20 shrink-0">
                <ComicCover
                  title={seriesTitle}
                  issueLabel={issue.label}
                  publisher={publisher}
                  coverUrl={issue.coverUrl}
                  palette={issue.palette}
                  accentStrip={accentStrip}
                  interactive={false}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--text-muted)] truncate">
                  {seriesTitle}
                </p>
                <Dialog.Title className="mt-1 font-[family-name:var(--font-display)] text-xl font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--text)]">
                  {issue.label} — {issue.title}
                </Dialog.Title>
                <p className="mt-1.5 text-xs text-[var(--text-subtle)] tabular-nums">
                  Parution {issue.releaseYear} · {publisher}
                </p>
              </div>
            </div>

            {/* Quick Read Controls */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = !isRead;
                  setIsRead(next);
                  commit({ isRead: next });
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-full border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer",
                  isRead
                    ? "border-[var(--status-done)]/40 bg-[var(--status-done-bg)] text-[var(--status-done)]"
                    : "border-white/[0.1] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                )}
              >
                <Check className="h-4 w-4" />
                <span>{isRead ? "Lu" : "Marquer lu"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRead(true);
                  onMarkReadUpTo(issue.number);
                  setSavedFeedback(true);
                  window.setTimeout(() => setSavedFeedback(false), 1400);
                }}
                className="flex items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--text)] cursor-pointer"
              >
                <CheckCheck className="h-4 w-4 text-[var(--accent)]" />
                <span>Lu jusqu&apos;au {issue.label}</span>
              </button>
            </div>

            {/* Individual Issue Rating */}
            <div className="border-t border-white/[0.08] pt-5">
              <div className="flex items-center justify-between">
                <span className="section-label">Note du numéro</span>
                <span className="text-xs font-bold tabular-nums text-[var(--accent)]">
                  {rating != null ? `${formatRating(rating)} / 5` : "Optionnel"}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-4 py-3">
                <StarRating
                  value={rating}
                  size="lg"
                  onChange={(nextVal) => {
                    setRating(nextVal);
                    const autoRead = nextVal != null ? true : isRead;
                    setIsRead(autoRead);
                    commit({ isRead: autoRead, rating: nextVal });
                  }}
                />
                {rating != null && (
                  <button
                    type="button"
                    onClick={() => {
                      setRating(null);
                      commit({ rating: null });
                    }}
                    className="text-xs font-medium text-[var(--text-subtle)] hover:text-[var(--text-muted)] cursor-pointer"
                  >
                    Effacer
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-[var(--text-subtle)]">
                Recalcule automatiquement votre moyenne des numéros sur la fiche
                série.
              </p>
            </div>

            {/* Short Issue Review */}
            <div className="border-t border-white/[0.08] pt-5">
              <div className="flex items-center justify-between">
                <label htmlFor="issue-short-review" className="section-label">
                  Avis sur le {issue.label}
                </label>
                <span className="text-[11px] text-[var(--text-subtle)]">
                  Spoiler : <code className="text-[var(--text-muted)]">||texte||</code>
                </span>
              </div>

              <textarea
                id="issue-short-review"
                rows={3}
                value={shortReview}
                onChange={(e) => setShortReview(e.target.value)}
                placeholder="Note rapide sur ce numéro, une scène marquante ou le rythme…"
                className="mt-2.5 w-full resize-none rounded-xl border border-white/[0.1] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />

              <div className="mt-3 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasSpoilers}
                    onChange={(e) => setHasSpoilers(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
                  />
                  <EyeOff className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
                  <span>Contient des spoilers</span>
                </label>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const autoRead =
                      shortReview.trim().length > 0 ? true : isRead;
                    setIsRead(autoRead);
                    commit({ isRead: autoRead });
                  }}
                >
                  {savedFeedback ? "Enregistré" : "Enregistrer"}
                </Button>
              </div>
            </div>

            {/* Member Micro-Reviews on This Specific Issue */}
            <div className="border-t border-white/[0.08] pt-5">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
                <span className="section-label">
                  Avis des membres ({issue.memberReviews.length})
                </span>
              </div>

              {issue.memberReviews.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--text-subtle)]">
                  Aucun avis publié sur ce numéro pour le moment.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-white/[0.06]">
                  {issue.memberReviews.map((mr, idx) => (
                    <li key={`${mr.username}-${idx}`} className="py-3.5 first:pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-3)] text-[10px] font-bold text-[var(--text)]">
                            {mr.initials}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text)]">
                            {mr.displayName}
                          </span>
                          {mr.rating != null && (
                            <StarRating value={mr.rating} size="sm" readOnly />
                          )}
                        </div>
                        <span className="text-[11px] text-[var(--text-subtle)]">
                          {mr.readAt}
                        </span>
                      </div>
                      <SpoilerText
                        text={mr.shortReview}
                        defaultHidden={mr.hasSpoilers}
                        className="mt-2 text-xs leading-relaxed"
                      />
                      <div className="mt-2.5">
                        <ReviewVote
                          initialLikes={mr.likes}
                          initialDislikes={mr.dislikes}
                          initialUserVote={mr.userVote ?? 0}
                          targetType={mr.issueLogId ? "issueLog" : undefined}
                          targetId={mr.issueLogId}
                          size="sm"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
