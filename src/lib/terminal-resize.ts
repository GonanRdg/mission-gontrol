import { normalizePtySize } from "~/shared/pty-size";

type TerminalSizeSource = {
  cols: number;
  rows: number;
};

export function resizePtyToTerminal<T>(
  term: TerminalSizeSource,
  resize: (cols: number, rows: number) => T,
): T {
  const ptySize = normalizePtySize({ cols: term.cols, rows: term.rows });
  return resize(ptySize.cols, ptySize.rows);
}

/**
 * Bring a just-spawned PTY to the terminal's current size. The spawn request
 * carries the size read before an async spawn that can take seconds (spawn
 * slot, env resolution, main-side setup); a refit landing in that window
 * fires `term.onResize` before the pane listens for it, so the PTY keeps the
 * stale size and the agent draws rows or columns the pane doesn't have.
 * Resizes only on drift: an unchanged size needs no round trip.
 */
export function resyncPtyAfterSpawn<T>(
  spawned: TerminalSizeSource,
  term: TerminalSizeSource,
  resize: (cols: number, rows: number) => T,
): T | null {
  const from = normalizePtySize({ cols: spawned.cols, rows: spawned.rows });
  const to = normalizePtySize({ cols: term.cols, rows: term.rows });
  if (from.cols === to.cols && from.rows === to.rows) return null;
  return resize(to.cols, to.rows);
}

/**
 * How long an interactive resize (grid drag, window resize, wheel zoom) must
 * be quiet before the PTY is told about the new size.
 */
export const PTY_RESIZE_SETTLE_MS = 200;

/** How long a container resize must be quiet before the xterm surface refits. */
export const SURFACE_FIT_SETTLE_MS = 150;

export interface SettledFit {
  /** Debounced: (re)arms the settle timer; the fit runs once the resize is quiet. */
  schedule(): void;
  /** Drop any pending fit without firing — call when the pane unbinds. */
  cancel(): void;
}

/**
 * Trailing-debounced surface refit. Refitting xterm live during a drag resizes
 * the renderer's canvas on every cell-boundary crossing, and a WebGL canvas is
 * cleared the moment it resizes — one blank frame per crossing, which strobes
 * across every cell in the session grid. Deferring the fit until the drag
 * settles keeps the existing frame on screen throughout and reflows once.
 */
export function createSettledFit(
  fit: () => void,
  settleMs: number = SURFACE_FIT_SETTLE_MS,
): SettledFit {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const clear = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return {
    schedule() {
      clear();
      timer = setTimeout(() => {
        timer = null;
        fit();
      }, settleMs);
    },
    cancel: clear,
  };
}

export interface SettledPtyResize {
  /** Debounced: (re)arms the settle timer with the latest size. */
  schedule(size: TerminalSizeSource): void;
  /** Drop any pending resize without firing — call from surface teardown. */
  cancel(): void;
}

/**
 * Trailing-debounced PTY resize. xterm emits a resize event for every
 * cell-boundary crossing while a pane is being dragged, and forwarding each
 * one SIGWINCHes the agent — full-screen TUIs (claude, opencode) clear and
 * repaint per signal, which reads as flicker across every session in the
 * grid. The local xterm still refits live; only the agent notification waits
 * for the drag to settle, so the TUI repaints once, at the final size.
 */
export function createSettledPtyResize(
  resize: (cols: number, rows: number) => unknown,
  settleMs: number = PTY_RESIZE_SETTLE_MS,
): SettledPtyResize {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const clear = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return {
    schedule(size) {
      const ptySize = normalizePtySize({ cols: size.cols, rows: size.rows });
      clear();
      timer = setTimeout(() => {
        timer = null;
        resize(ptySize.cols, ptySize.rows);
      }, settleMs);
    },
    cancel: clear,
  };
}

/** Agent output must be quiet this long before a deferred shrink refit runs. */
export const SHRINK_REDRAW_QUIET_MS = 50;
/** Upper bound on the deferred shrink refit, for agents that never redraw. */
export const SHRINK_REDRAW_MAX_MS = 400;

export interface ShrinkFirstFitDeps {
  /** The surface's current grid (xterm's cols/rows). */
  current: () => TerminalSizeSource;
  /** The grid the container now fits, or null when it can't be measured. */
  propose: () => TerminalSizeSource | null;
  /** Whether a PTY is attached to receive a resize. */
  hasPty: () => boolean;
  /** Resize the PTY now (no debounce). */
  resizePty: (cols: number, rows: number) => void;
  /** Refit the xterm surface to the container, synchronously. */
  refit: () => void;
  /**
   * Run `fn` once output already handed to xterm is parsed (`term.write("", fn)`),
   * so the deferred refit lands after the agent's redraw. Defaults to calling it now.
   */
  afterOutput?: (fn: () => void) => void;
  quietMs?: number;
  maxMs?: number;
}

export interface ShrinkFirstFit {
  /** Fit the surface to its container; called once a container resize settles. */
  fit(): void;
  /** Report PTY output, so a deferred refit waits for the agent's redraw. */
  noteOutput(): void;
  /** Drop a deferred refit without running it — call from surface teardown. */
  cancel(): void;
}

/**
 * Surface fit that orders the PTY and xterm resizes by direction. Narrowing
 * xterm reflows (re-wraps) every full-width row the agent last drew — box
 * borders, right-aligned status lines — into two rows, and inline TUIs (Claude
 * Code, opencode) repaint by moving the cursor up as many rows as their last
 * frame had, so the extra wrapped rows survive as garbage around the prompt.
 * On a width shrink the agent is resized first and repaints its frame at the
 * new width while xterm is still wide (nothing wraps); xterm refits once that
 * output goes quiet, and the already-narrow rows reflow unchanged. Growing
 * keeps the xterm-first order: an agent drawing wide rows into the still-narrow
 * xterm would wrap them instead.
 */
export function createShrinkFirstFit(deps: ShrinkFirstFitDeps): ShrinkFirstFit {
  const quietMs = deps.quietMs ?? SHRINK_REDRAW_QUIET_MS;
  const maxMs = deps.maxMs ?? SHRINK_REDRAW_MAX_MS;
  let quietTimer: ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  let pending = false;
  const cancel = () => {
    if (quietTimer) clearTimeout(quietTimer);
    if (maxTimer) clearTimeout(maxTimer);
    quietTimer = null;
    maxTimer = null;
    pending = false;
  };
  const flush = () => {
    cancel();
    if (deps.afterOutput) deps.afterOutput(deps.refit);
    else deps.refit();
  };
  return {
    fit() {
      // A deferred shrink already resized the PTY; whatever happens next must
      // bring the PTY back in line with the surface.
      const hadPending = pending;
      cancel();
      const current = deps.current();
      const target = deps.propose();
      if (target && deps.hasPty() && target.cols < current.cols) {
        const size = normalizePtySize({ cols: target.cols, rows: target.rows });
        deps.resizePty(size.cols, size.rows);
        pending = true;
        maxTimer = setTimeout(flush, maxMs);
        return;
      }
      deps.refit();
      if (hadPending && deps.hasPty()) {
        const size = normalizePtySize(deps.current());
        deps.resizePty(size.cols, size.rows);
      }
    },
    noteOutput() {
      if (!pending) return;
      if (quietTimer) clearTimeout(quietTimer);
      quietTimer = setTimeout(flush, quietMs);
    },
    cancel,
  };
}
