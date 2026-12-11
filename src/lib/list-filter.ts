import { fuzzyScore } from "./file-fuzzy";

/**
 * Fuzzy match for the project and session list filters: every word of the
 * query must match on its own, so "order cash" finds "lodgify-order-to-cash".
 * An empty query keeps everything.
 */
export function matchesListFilter(query: string, text: string): boolean {
  const words = query.trim().split(/\s+/).filter(Boolean);
  return words.every((word) => fuzzyScore(word, text) > 0);
}

type KeyLike = { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean };

/**
 * A key that starts filtering when pressed on a list row: one printable
 * character with no command modifier. Space stays the row's click and "/"
 * only opens the filter box.
 */
export function isTypeToFilterKey(e: KeyLike): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  return e.key.length === 1 && e.key !== " " && e.key !== "/";
}
