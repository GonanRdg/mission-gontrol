import { useCallback, useEffect, useRef, useState } from "react";

type Axis = "x" | "y";

/** Clamp to [minSize, maxSize]; the floor wins when the bounds cross. */
export function clampPanelSize(value: number, minSize: number, maxSize: number): number {
  return Math.max(minSize, Math.min(maxSize, value));
}

/**
 * Size after dragging the handle from `start` to `coord`. A "start" edge is the
 * panel's left/top edge (panel anchored right/bottom), so moving the pointer
 * toward lower coordinates grows it; an "end" edge grows toward higher ones.
 */
export function dragPanelSize(
  startSize: number,
  start: number,
  coord: number,
  resizeEdge: "start" | "end",
): number {
  return startSize + (resizeEdge === "start" ? start - coord : coord - start);
}

export function useResizablePanel(opts: {
  storageKey: string;
  axis: Axis;
  defaultSize: number;
  minSize: number;
  maxSize?: (viewport: number) => number;
  resizeEdge?: "start" | "end";
  storedSize?: number | null;
  onSizeChange?: (size: number) => void;
}) {
  const {
    storageKey,
    axis,
    defaultSize,
    minSize,
    maxSize,
    resizeEdge = "start",
    storedSize,
    onSizeChange,
  } = opts;

  const clampSize = useCallback(
    (value: number) => {
      if (typeof window === "undefined") return Math.max(minSize, value);
      const viewport = axis === "x" ? window.innerWidth : window.innerHeight;
      const upperBound = maxSize ? maxSize(viewport) : viewport - minSize;
      return clampPanelSize(value, minSize, upperBound);
    },
    [axis, maxSize, minSize],
  );

  const [size, setSize] = useState<number>(() => {
    const preferred = (() => {
      if (storedSize !== undefined && storedSize !== null) return storedSize;
      if (typeof window === "undefined") return defaultSize;
      const raw = window.localStorage.getItem(storageKey);
      const n = raw ? Number(raw) : NaN;
      return Number.isFinite(n) && n >= minSize ? n : defaultSize;
    })();
    // Clamp the initial value to the current max, not just the min. A width
    // persisted under a looser cap (e.g. a wider maxSize before a layout
    // change) would otherwise render past the viewport edge until the first
    // drag re-clamps it.
    if (typeof window === "undefined") return Math.max(minSize, preferred);
    const viewport = axis === "x" ? window.innerWidth : window.innerHeight;
    const upperBound = maxSize ? maxSize(viewport) : viewport - minSize;
    return clampPanelSize(preferred, minSize, upperBound);
  });

  const sizeRef = useRef(size);
  sizeRef.current = size;

  const isDraggingRef = useRef(false);
  const onSizeChangeRef = useRef(onSizeChange);
  onSizeChangeRef.current = onSizeChange;

  useEffect(() => {
    if (storedSize === undefined || storedSize === null) return;
    if (isDraggingRef.current) return;
    setSize((current) => {
      const next = clampSize(storedSize);
      return current === next ? current : next;
    });
  }, [clampSize, storedSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, String(size));
    } catch {
      /* localStorage unavailable */
    }
  }, [storageKey, size]);

  // Re-clamp when the window resizes so a panel sized against a larger viewport
  // can't spill past the edge after the window shrinks.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => {
      if (isDraggingRef.current) return;
      setSize((current) => clampSize(current));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [clampSize]);

  const dragRef = useRef<{ start: number; startSize: number } | null>(null);

  const finishDrag = useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    dragRef.current = null;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    onSizeChangeRef.current?.(sizeRef.current);
  }, []);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startCoord = axis === "x" ? e.clientX : e.clientY;
      isDraggingRef.current = true;
      // Start from the clamped size: a stored size the layout no longer fits
      // (window shrank, a neighbour grew) would otherwise leave a dead zone
      // where the pointer moves and nothing resizes.
      dragRef.current = { start: startCoord, startSize: clampSize(sizeRef.current) };
      const onMove = (ev: MouseEvent) => {
        if (!dragRef.current || !isDraggingRef.current) return;
        const cur = axis === "x" ? ev.clientX : ev.clientY;
        const next = clampSize(
          dragPanelSize(dragRef.current.startSize, dragRef.current.start, cur, resizeEdge),
        );
        setSize(next);
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        finishDrag();
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      document.body.style.cursor = axis === "x" ? "col-resize" : "row-resize";
      document.body.style.userSelect = "none";
    },
    [axis, resizeEdge, clampSize, finishDrag],
  );

  /** Set the size directly (keyboard steps, double-click reset), clamped like a drag. */
  const resizeTo = useCallback(
    (value: number) => {
      const next = clampSize(value);
      setSize(next);
      onSizeChangeRef.current?.(next);
    },
    [clampSize],
  );

  return { size, onMouseDown, resizeTo };
}
