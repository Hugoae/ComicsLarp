"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { cn, formatRating } from "@/lib/utils";

interface StarRatingProps {
  value: number | null;
  onChange?: (nextValue: number | null) => void;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  readOnly?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

/**
 * Half-star rating control (0.5 -> 5.0) in Ambre Kiosque (#F5A623).
 * Clicking the currently active value clears the rating.
 */
export function StarRating({
  value,
  onChange,
  size = "md",
  showValue = false,
  readOnly = false,
  className,
}: StarRatingProps) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const displayed = hovered ?? value ?? 0;
  const interactive = !readOnly && Boolean(onChange);

  const handleSelect = (candidate: number) => {
    if (!onChange) return;
    onChange(value === candidate ? null : candidate);
  };

  return (
    <div
      className={cn("inline-flex items-center gap-1.5", className)}
      onMouseLeave={() => interactive && setHovered(null)}
    >
      <div
        className="inline-flex items-center gap-0.5"
        role={interactive ? "radiogroup" : undefined}
        aria-label={
          value != null ? `Note : ${formatRating(value)} sur 5` : "Non noté"
        }
      >
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const halfVal = starIndex - 0.5;
          const fullVal = starIndex;
          const isFull = displayed >= fullVal;
          const isHalf = !isFull && displayed >= halfVal;

          return (
            <div
              key={starIndex}
              className={cn(
                "relative inline-flex shrink-0",
                SIZE_MAP[size],
                interactive && "cursor-pointer"
              )}
            >
              {/* Base empty star */}
              <Star
                className={cn(
                  "h-full w-full text-[#334155] transition-colors duration-100"
                )}
                strokeWidth={1.75}
              />

              {/* Filled overlay (full or half clipped) */}
              {(isFull || isHalf) && (
                <div
                  className={cn(
                    "pointer-events-none absolute inset-0 overflow-hidden",
                    isHalf ? "w-1/2" : "w-full"
                  )}
                >
                  <Star
                    className={cn(
                      SIZE_MAP[size],
                      "fill-[var(--accent)] text-[var(--accent)]"
                    )}
                    strokeWidth={1.75}
                  />
                </div>
              )}

              {/* Left & right half hit targets for interactive mode */}
              {interactive && (
                <>
                  <button
                    type="button"
                    aria-label={`${halfVal} étoiles`}
                    onMouseEnter={() => setHovered(halfVal)}
                    onFocus={() => setHovered(halfVal)}
                    onBlur={() => setHovered(null)}
                    onClick={() => handleSelect(halfVal)}
                    className="absolute inset-y-0 left-0 w-1/2 cursor-pointer focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`${fullVal} étoiles`}
                    onMouseEnter={() => setHovered(fullVal)}
                    onFocus={() => setHovered(fullVal)}
                    onBlur={() => setHovered(null)}
                    onClick={() => handleSelect(fullVal)}
                    className="absolute inset-y-0 right-0 w-1/2 cursor-pointer focus:outline-none"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {showValue && (
        <span className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
          {displayed > 0 ? formatRating(displayed) : "—"}
        </span>
      )}
    </div>
  );
}
