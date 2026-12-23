import * as React from "react";
import { cn } from "@/lib/utils";

interface ComicCoverProps {
  title: string;
  subtitle?: string;
  issueLabel?: string;
  publisher?: string;
  coverUrl?: string | null;
  palette?: [string, string];
  accentStrip?: string;
  interactive?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Edge-to-edge 2:3 comic cover container with modern rounded-xl corners.
 * Renders real artwork when available, or a clean editorial placeholder.
 */
export function ComicCover({
  title,
  subtitle,
  issueLabel,
  publisher,
  coverUrl,
  palette = ["#1F2937", "#0F172A"],
  accentStrip = "#F5B727",
  interactive = true,
  className,
  children,
}: ComicCoverProps) {
  return (
    <div
      className={cn(
        "group relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[var(--surface-2)] ring-1 ring-white/10 select-none",
        interactive &&
          "transition-all duration-150 ease-out hover:-translate-y-0.5 hover:ring-2 hover:ring-[var(--accent)]/85",
        className
      )}
    >
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-3"
          style={{
            background: `linear-gradient(155deg, ${palette[0]} 0%, ${palette[1]} 100%)`,
          }}
        >
          {/* Thin collectible spine strip on the left edge */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] opacity-90"
            style={{ backgroundColor: accentStrip }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/35" />

          <div className="relative z-10 flex items-start justify-between gap-1.5 pl-1">
            {publisher ? (
              <span className="truncate text-[9px] font-semibold uppercase tracking-[0.08em] text-white/75">
                {publisher}
              </span>
            ) : (
              <span />
            )}
            {issueLabel ? (
              <span className="shrink-0 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent)] ring-1 ring-white/15">
                {issueLabel}
              </span>
            ) : null}
          </div>

          <div className="relative z-10 pl-1">
            <p className="font-[family-name:var(--font-display)] text-sm sm:text-base font-extrabold leading-[1.12] tracking-[-0.02em] text-white line-clamp-3">
              {title}
            </p>
            {subtitle ? (
              <p className="mt-1 truncate text-[10px] font-medium text-white/70">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
