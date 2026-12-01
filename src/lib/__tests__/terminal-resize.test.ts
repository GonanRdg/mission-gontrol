import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSettledFit,
  createSettledPtyResize,
  createShrinkFirstFit,
  PTY_RESIZE_SETTLE_MS,
  resizePtyToTerminal,
  resyncPtyAfterSpawn,
  SHRINK_REDRAW_MAX_MS,
  SHRINK_REDRAW_QUIET_MS,
  SURFACE_FIT_SETTLE_MS,
} from "../terminal-resize";

// A refit during the async spawn fires term.onResize before the pane listens.
describe("resyncPtyAfterSpawn", () => {
  it("resizes the PTY to the terminal when it changed while spawning", () => {
    const resize = vi.fn();
    resyncPtyAfterSpawn({ cols: 54, rows: 49 }, { cols: 54, rows: 47 }, resize);
    expect(resize).toHaveBeenCalledWith(54, 47);
  });

  it("leaves the PTY alone when the size held", () => {
    const resize = vi.fn();
    resyncPtyAfterSpawn({ cols: 54, rows: 47 }, { cols: 54, rows: 47 }, resize);
    expect(resize).not.toHaveBeenCalled();
  });
});

describe("resizePtyToTerminal", () => {
  it("normalizes the visible terminal dimensions before resizing the PTY", () => {
    const resize = vi.fn();

    resizePtyToTerminal({ cols: 142.8, rows: 41.2 }, resize);

    expect(resize).toHaveBeenCalledWith(142, 41);
  });

  it("clamps unusable dimensions to PTY-safe bounds", () => {
    const resize = vi.fn();

    resizePtyToTerminal({ cols: 0, rows: 3 }, resize);

    expect(resize).toHaveBeenCalledWith(10, 10);
  });
});

describe("createSettledPtyResize", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("collapses a resize storm into one call with the final size", () => {
    const resize = vi.fn();
    const settled = createSettledPtyResize(resize);

    // A grid drag: xterm fires resize on every cell-boundary crossing.
    for (let cols = 80; cols <= 120; cols += 1) {
      settled.schedule({ cols, rows: 30 });
      vi.advanceTimersByTime(16);
    }
    expect(resize).not.toHaveBeenCalled();

    vi.advanceTimersByTime(PTY_RESIZE_SETTLE_MS);
    expect(resize).toHaveBeenCalledTimes(1);
    expect(resize).toHaveBeenCalledWith(120, 30);
  });

  it("normalizes the scheduled size to PTY-safe bounds", () => {
    const resize = vi.fn();
    const settled = createSettledPtyResize(resize);

    settled.schedule({ cols: 0, rows: 3 });
    vi.advanceTimersByTime(PTY_RESIZE_SETTLE_MS);

    expect(resize).toHaveBeenCalledWith(10, 10);
  });

  it("fires again for a later, separate resize", () => {
    const resize = vi.fn();
    const settled = createSettledPtyResize(resize);

    settled.schedule({ cols: 100, rows: 30 });
    vi.advanceTimersByTime(PTY_RESIZE_SETTLE_MS);
    settled.schedule({ cols: 90, rows: 24 });
    vi.advanceTimersByTime(PTY_RESIZE_SETTLE_MS);

    expect(resize).toHaveBeenNthCalledWith(1, 100, 30);
    expect(resize).toHaveBeenNthCalledWith(2, 90, 24);
  });

  it("cancel drops the pending resize", () => {
    const resize = vi.fn();
    const settled = createSettledPtyResize(resize);

    settled.schedule({ cols: 100, rows: 30 });
    settled.cancel();
    vi.advanceTimersByTime(PTY_RESIZE_SETTLE_MS * 2);

    expect(resize).not.toHaveBeenCalled();
  });
});

describe("createSettledFit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("holds the refit while resize events keep arriving, then fits once", () => {
    const fit = vi.fn();
    const settled = createSettledFit(fit);

    // Continuous drag: ResizeObserver fires every frame.
    for (let i = 0; i < 60; i += 1) {
      settled.schedule();
      vi.advanceTimersByTime(16);
    }
    expect(fit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(SURFACE_FIT_SETTLE_MS);
    expect(fit).toHaveBeenCalledTimes(1);
  });

  it("cancel drops the pending fit", () => {
    const fit = vi.fn();
    const settled = createSettledFit(fit);

    settled.schedule();
    settled.cancel();
    vi.advanceTimersByTime(SURFACE_FIT_SETTLE_MS * 2);

    expect(fit).not.toHaveBeenCalled();
  });
});

// Narrowing xterm before the agent repaints wraps its full-width frame rows,
// which its cursor-up repaint then misses.
describe("createShrinkFirstFit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(target: { cols: number; rows: number } | null) {
    const term = { cols: 120, rows: 40 };
    const calls: string[] = [];
    const resizePty = vi.fn((cols: number, rows: number) => {
      calls.push(`pty ${cols}x${rows}`);
    });
    const refit = vi.fn(() => {
      if (target) Object.assign(term, target);
      calls.push(`xterm ${term.cols}x${term.rows}`);
    });
    const fit = createShrinkFirstFit({
      current: () => ({ ...term }),
      propose: () => target,
      hasPty: () => true,
      resizePty,
      refit,
    });
    return { term, calls, resizePty, refit, fit, retarget: (t: typeof target) => (target = t) };
  }

  it("resizes the PTY before xterm when the width shrinks, refitting after output settles", () => {
    const { calls, fit } = setup({ cols: 80, rows: 40 });
    fit.fit();
    expect(calls).toEqual(["pty 80x40"]);
    fit.noteOutput();
    vi.advanceTimersByTime(SHRINK_REDRAW_QUIET_MS - 1);
    fit.noteOutput();
    vi.advanceTimersByTime(SHRINK_REDRAW_QUIET_MS - 1);
    expect(calls).toEqual(["pty 80x40"]);
    vi.advanceTimersByTime(1);
    expect(calls).toEqual(["pty 80x40", "xterm 80x40"]);
  });

  it("refits at the cap when the agent never redraws", () => {
    const { calls, fit } = setup({ cols: 80, rows: 40 });
    fit.fit();
    vi.advanceTimersByTime(SHRINK_REDRAW_MAX_MS);
    expect(calls).toEqual(["pty 80x40", "xterm 80x40"]);
  });

  it("refits xterm first and leaves the PTY to the settled resize when growing", () => {
    const { calls, resizePty, fit } = setup({ cols: 160, rows: 40 });
    fit.fit();
    expect(calls).toEqual(["xterm 160x40"]);
    expect(resizePty).not.toHaveBeenCalled();
  });

  it("refits xterm first for a rows-only change", () => {
    const { calls, fit } = setup({ cols: 120, rows: 30 });
    fit.fit();
    expect(calls).toEqual(["xterm 120x30"]);
  });

  it("puts the PTY back in line when a grow cancels a pending shrink", () => {
    const { calls, fit, refit, retarget } = setup({ cols: 80, rows: 40 });
    fit.fit();
    retarget({ cols: 120, rows: 40 });
    fit.fit();
    expect(calls).toEqual(["pty 80x40", "xterm 120x40", "pty 120x40"]);
    vi.advanceTimersByTime(SHRINK_REDRAW_MAX_MS);
    expect(refit).toHaveBeenCalledTimes(1);
  });

  it("drops a pending refit on cancel", () => {
    const { refit, fit } = setup({ cols: 80, rows: 40 });
    fit.fit();
    fit.cancel();
    vi.advanceTimersByTime(SHRINK_REDRAW_MAX_MS);
    expect(refit).not.toHaveBeenCalled();
  });
});
