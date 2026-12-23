"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpoilerTextProps {
  text: string;
  defaultHidden?: boolean;
  className?: string;
}

/**
 * Renders prose supporting Discord-style ||spoiler|| inline blocks.
 */
export function SpoilerText({
  text,
  defaultHidden = false,
  className,
}: SpoilerTextProps) {
  const hasInlineTags = /\|\|[\s\S]+?\|\|/.test(text);
  const [wholeRevealed, setWholeRevealed] = React.useState(!defaultHidden);

  if (!hasInlineTags && defaultHidden && !wholeRevealed) {
    return (
      <div className={cn("mt-1", className)}>
        <button
          type="button"
          onClick={() => setWholeRevealed(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/25 bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--text)] cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Contient des spoilers — Cliquer pour révéler</span>
        </button>
      </div>
    );
  }

  const parts = text.split(/(\|\|[\s\S]+?\|\|)/g);

  return (
    <p
      className={cn(
        "max-w-[65ch] text-[15px] leading-[1.65] text-[var(--text)]/90",
        className
      )}
    >
      {parts.map((part, index) => {
        if (part.startsWith("||") && part.endsWith("||")) {
          const inner = part.slice(2, -2);
          return <InlineSpoiler key={index} content={inner} />;
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
      {!hasInlineTags && defaultHidden && wholeRevealed && (
        <button
          type="button"
          onClick={() => setWholeRevealed(false)}
          className="ml-2 inline-flex items-center gap-1 align-baseline text-xs text-[var(--text-subtle)] hover:text-[var(--text-muted)] cursor-pointer"
        >
          <EyeOff className="h-3 w-3" />
          Masquer
        </button>
      )}
    </p>
  );
}

function InlineSpoiler({ content }: { content: string }) {
  const [revealed, setRevealed] = React.useState(false);

  return (
    <button
      type="button"
      onClick={() => setRevealed((prev) => !prev)}
      title={revealed ? "Cliquer pour masquer" : "Cliquer pour révéler le spoiler"}
      className={cn(
        "inline rounded-md px-1.5 py-0.5 text-left transition-all duration-150 cursor-pointer",
        revealed
          ? "bg-[var(--surface-2)] text-[var(--text)]"
          : "bg-[var(--surface-3)] text-transparent select-none hover:bg-[#2f2f38]"
      )}
    >
      <span className={cn(!revealed && "blur-[5px]")}>{content}</span>
    </button>
  );
}
