import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRating(value: number | null | undefined): string {
  if (value == null) return "—";
  return Number.isInteger(value) ? `${value}.0` : value.toFixed(1);
}

export function clampHalfStar(value: number): number {
  const clamped = Math.max(0.5, Math.min(5, value));
  return Math.round(clamped * 2) / 2;
}
