import { differenceInSeconds, formatDistance } from "date-fns";

/**
 * Relative time like "3 minutes ago". Pass `baseDate` when labels must stay
 * stable across re-renders (e.g. search result timestamps).
 */
export function formatRelativeTime(
  timestampMs: number,
  baseDate: number | Date = Date.now(),
): string {
  const date = new Date(timestampMs);
  const base = typeof baseDate === "number" ? new Date(baseDate) : baseDate;

  if (differenceInSeconds(base, date) < 60) return "just now";

  const text = formatDistance(date, base, { addSuffix: true });
  if (text === "less than a minute ago") return "just now";

  return text;
}

const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;
const DAY_S = 24 * HOUR_S;
const MONTH_S = 30 * DAY_S;
const YEAR_S = 365 * DAY_S;

/**
 * Compact relative time like "5m ago" / "3h ago" / "2mo ago", for dense table
 * cells where "about 20 hours ago" would not fit. Same `baseDate` contract as
 * {@link formatRelativeTime}.
 */
export function formatRelativeTimeShort(
  timestampMs: number,
  baseDate: number | Date = Date.now(),
): string {
  const base = typeof baseDate === "number" ? new Date(baseDate) : baseDate;
  const seconds = differenceInSeconds(base, new Date(timestampMs));

  if (seconds < MINUTE_S) return "just now";
  if (seconds < HOUR_S) return `${Math.floor(seconds / MINUTE_S)}m ago`;
  if (seconds < DAY_S) return `${Math.floor(seconds / HOUR_S)}h ago`;
  if (seconds < MONTH_S) return `${Math.floor(seconds / DAY_S)}d ago`;
  if (seconds < YEAR_S) return `${Math.floor(seconds / MONTH_S)}mo ago`;
  return `${Math.floor(seconds / YEAR_S)}y ago`;
}
