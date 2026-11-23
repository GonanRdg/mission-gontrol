import { normalizePtySize } from "~/shared/pty-size";

export type PaneSize = { cols: number; rows: number };

const STORAGE_KEY = "mc:sessionPaneSize";

let remembered: PaneSize | null | undefined;

function readStored(): PaneSize | null {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PaneSize>;
    if (typeof parsed.cols !== "number" || typeof parsed.rows !== "number") return null;
    return normalizePtySize(parsed);
  } catch {
    return null;
  }
}

/**
 * The size an agent session pane last told its PTY. The session warm pool
 * pre-spawns the next agent at this size: an agent draws its first frame
 * before any pane exists, and a frame drawn for other columns wraps in the
 * pane's xterm, which full-screen TUIs never repair (Ink redraws relative to
 * its previous frame, so the wrapped rows stay as stale copies).
 */
export function rememberSessionPaneSize(size: PaneSize): void {
  const next = normalizePtySize(size);
  remembered = next;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — the in-memory value still serves this run */
  }
}

/** Last remembered session pane size, or null before any pane has sized a PTY. */
export function lastSessionPaneSize(): PaneSize | null {
  if (remembered === undefined) remembered = readStored();
  return remembered;
}

/** Test-only: forget the cached value so the next read goes to storage. */
export function resetSessionPaneSizeForTests(): void {
  remembered = undefined;
}
