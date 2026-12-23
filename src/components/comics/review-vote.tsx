"use client";

import * as React from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleReviewVoteAction } from "@/app/actions/comics";

interface ReviewVoteProps {
  initialLikes: number;
  initialDislikes?: number;
  initialUserVote?: 1 | -1 | 0;
  targetType?: "entry" | "issueLog";
  targetId?: string;
  revalidateRoute?: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Reddit-style Like / Dislike voting pill with optimistic UI and optional Prisma persistence.
 */
export function ReviewVote({
  initialLikes,
  initialDislikes = 0,
  initialUserVote = 0,
  targetType,
  targetId,
  revalidateRoute,
  size = "md",
  className,
}: ReviewVoteProps) {
  const [userVote, setUserVote] = React.useState<1 | -1 | 0>(initialUserVote);
  const [isPending, startTransition] = React.useTransition();

  const likes =
    initialLikes +
    (userVote === 1 ? 1 : 0) -
    (initialUserVote === 1 ? 1 : 0);
  const dislikes =
    initialDislikes +
    (userVote === -1 ? 1 : 0) -
    (initialUserVote === -1 ? 1 : 0);
  const score = likes - dislikes;

  const toggleVote = (target: 1 | -1) => {
    const previous = userVote;
    const next: 1 | -1 | 0 = previous === target ? 0 : target;
    setUserVote(next);

    if (targetType && targetId) {
      startTransition(async () => {
        const res = await toggleReviewVoteAction({
          targetType,
          targetId,
          value: next,
          revalidateRoute,
        });
        if (!res.ok) {
          setUserVote(previous);
        }
      });
    }
  };

  const iconCls = size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5";
  const btnPad = size === "sm" ? "px-2 py-1" : "px-2.5 py-1.5";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-white/[0.08] bg-[var(--surface-2)] text-xs",
        isPending && "opacity-75",
        className
      )}
      role="group"
      aria-label="Voter pour cette critique"
    >
      <button
        type="button"
        onClick={() => toggleVote(1)}
        aria-pressed={userVote === 1}
        aria-label={`Aimer (${likes})`}
        title={`${likes} j'aime`}
        className={cn(
          "inline-flex items-center gap-1 rounded-l-full transition-colors cursor-pointer",
          btnPad,
          userVote === 1
            ? "bg-[var(--accent-tint)] text-[var(--accent)]"
            : "text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text)]"
        )}
      >
        <ThumbsUp className={cn(iconCls, userVote === 1 && "fill-current")} />
      </button>

      <span
        className={cn(
          "min-w-[1.75rem] px-1 text-center font-bold tabular-nums",
          size === "sm" ? "text-[11px]" : "text-xs",
          userVote === 1
            ? "text-[var(--accent)]"
            : userVote === -1
              ? "text-[var(--status-danger)]"
              : score > 0
                ? "text-[var(--text)]"
                : score < 0
                  ? "text-[var(--status-danger)]/90"
                  : "text-[var(--text-subtle)]"
        )}
        title={`Score : ${score} (${likes} j'aime, ${dislikes} je n'aime pas)`}
      >
        {score > 0 ? `+${score}` : score}
      </span>

      <button
        type="button"
        onClick={() => toggleVote(-1)}
        aria-pressed={userVote === -1}
        aria-label={`Ne pas aimer (${dislikes})`}
        title={`${dislikes} je n'aime pas`}
        className={cn(
          "inline-flex items-center gap-1 rounded-r-full transition-colors cursor-pointer",
          btnPad,
          userVote === -1
            ? "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
            : "text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text)]"
        )}
      >
        <ThumbsDown
          className={cn(iconCls, userVote === -1 && "fill-current")}
        />
      </button>
    </div>
  );
}
