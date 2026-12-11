/**
 * Keyboard focus zones: the project rail and the project's session list. Each
 * zone marks its root with `data-focus-zone`; entry points below move focus
 * into a zone without the caller knowing its markup.
 *
 * - Rail (`ProjectBar`): one tab stop, roving tabindex over `[data-rail-tile]`.
 * - Session list (`projects.$id`): one tab stop, roving tabindex over the
 *   `[data-session-open]` buttons (table rows and cards; only the tab-stop
 *   session's row actions stay in the tab order), `data-selected="true"` on the
 *   open session; the zone carries `data-project-id` and `data-ready` once the
 *   task list has loaded.
 * - Each list's filter box carries `data-list-filter="<zone>"`; it counts as
 *   part of its zone even where it sits outside the zone root.
 */
export type FocusZone = "rail" | "sessions";

const zoneSelector = (zone: FocusZone) => `[data-focus-zone="${zone}"]`;

/** Keys that move focus inside a vertical roving list. */
export type RovingKey = "ArrowUp" | "ArrowDown" | "Home" | "End";

export function isRovingKey(key: string): key is RovingKey {
  return key === "ArrowUp" || key === "ArrowDown" || key === "Home" || key === "End";
}

/**
 * Next index for a vertical list that stops at its ends (no wrap). Returns
 * null when focus should not move: empty list or already at that end.
 * An out-of-range `current` (the focused item vanished) treats Up/Down as
 * entering from the nearest end.
 */
export function nextRovingIndex(current: number, count: number, key: RovingKey): number | null {
  if (count <= 0) return null;
  let next: number;
  if (key === "Home") next = 0;
  else if (key === "End") next = count - 1;
  else if (current < 0 || current >= count) next = key === "ArrowUp" ? count - 1 : 0;
  else next = Math.max(0, Math.min(count - 1, current + (key === "ArrowUp" ? -1 : 1)));
  return next === current ? null : next;
}

/**
 * The one item of a roving list that sits in the tab order: the item focus
 * last rested on, else the selected one, else the first. Ids that left the
 * list (archived, filtered out) fall through to the next choice.
 */
export function rovingTabStopId(
  ids: readonly string[],
  lastFocusedId: string | null,
  selectedId: string | null,
): string | null {
  if (lastFocusedId != null && ids.includes(lastFocusedId)) return lastFocusedId;
  if (selectedId != null && ids.includes(selectedId)) return selectedId;
  return ids[0] ?? null;
}

let claimed: Element | null = null;
let claimListenersArmed = false;

/**
 * Marks `el` as holding focus the user deliberately put in a zone (a rail
 * click, Enter into the session list). Code that grabs focus on its own —
 * the project board's autofocus, a freshly built terminal — checks
 * `isKeyboardFocusClaimed()` and backs off. The claim ends with the user's next
 * key or pointer press, or as soon as focus is elsewhere.
 */
export function claimKeyboardFocus(el: Element): void {
  claimed = el;
  if (claimListenersArmed) return;
  claimListenersArmed = true;
  const release = () => {
    claimed = null;
  };
  // Capture on window runs before React's root listeners, so a handler that
  // claims during the same key/pointer event keeps its claim.
  window.addEventListener("keydown", release, true);
  window.addEventListener("pointerdown", release, true);
}

export function isKeyboardFocusClaimed(): boolean {
  return claimed != null && claimed.isConnected && document.activeElement === claimed;
}

function focusAndClaim(el: HTMLElement): void {
  el.focus();
  claimKeyboardFocus(el);
}

/** Focuses the rail's current tab stop (the roving tile). False when no rail renders. */
export function focusRail(): boolean {
  const zone = document.querySelector<HTMLElement>(zoneSelector("rail"));
  const target =
    zone?.querySelector<HTMLElement>('[data-rail-tile][tabindex="0"]') ??
    zone?.querySelector<HTMLElement>("[data-rail-tile]");
  if (!target) return false;
  focusAndClaim(target);
  return true;
}

/**
 * The element keyboard focus lands on in the session list: the open session,
 * else the first one, else the zone's New session button (empty state), else
 * its first button (archived/pinned empty states). Null while the zone is
 * missing, belongs to another project, or is still loading.
 */
export function sessionListFocusTarget(projectId?: string): HTMLElement | null {
  const zone = document.querySelector<HTMLElement>(zoneSelector("sessions"));
  if (!zone || zone.dataset.ready !== "true") return null;
  if (projectId && zone.dataset.projectId !== projectId) return null;
  return (
    zone.querySelector<HTMLElement>('[data-session-open][data-selected="true"]') ??
    zone.querySelector<HTMLElement>("[data-session-open]") ??
    zone.querySelector<HTMLElement>(".mc-btn-new-session:not(:disabled)") ??
    zone.querySelector<HTMLElement>("button:not(:disabled)")
  );
}

/** Focuses the session list now. False when it has nothing focusable yet. */
export function focusSessionList(projectId?: string): boolean {
  const target = sessionListFocusTarget(projectId);
  if (!target) return false;
  focusAndClaim(target);
  return true;
}

export type ArrowModeMove = "sessions" | "rail" | "terminal";

/**
 * Arrow mode, the way out of a terminal or text field (double-tap Control or
 * `nav.arrowMode`). Plain Escape cannot be it: the agent in the terminal owns
 * that key.
 * - Focus inside the session list: back into the open session's terminal (the
 *   same click Enter performs on its row); nothing when no session is open.
 * - Anywhere else: the session list's focus target when the list is on screen,
 *   else the rail.
 * Returns where focus went, or null when it stayed put.
 */
export function toggleArrowMode(): ArrowModeMove | null {
  const zone = document.querySelector<HTMLElement>(zoneSelector("sessions"));
  if (zone?.contains(document.activeElement)) {
    const open = zone.querySelector<HTMLElement>('[data-session-open][data-selected="true"]');
    if (!open) return null;
    open.click();
    return "terminal";
  }
  // An expanded session panel keeps the list mounted but hidden.
  const target = sessionListFocusTarget();
  if (target && target.getClientRects().length > 0) {
    focusAndClaim(target);
    return "sessions";
  }
  return focusRail() ? "rail" : null;
}

type ZoneKeyEvent = {
  key: string;
  target: EventTarget | null;
  currentTarget: EventTarget | null;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  preventDefault(): void;
};

/**
 * Key handler for the session list zone root. Acts only while a session's open
 * button has focus: Up/Down/Home/End move focus across every section in visual
 * order (nothing opens). Enter and Space stay the
 * button's native click, which opens the session and focuses its terminal.
 */
export function handleSessionListKeyDown(e: ZoneKeyEvent): void {
  // Left/Right stay inside the list: panels change with the nav.focus* chords.
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const zone = e.currentTarget;
  const from = e.target;
  if (!(zone instanceof HTMLElement) || !(from instanceof HTMLElement)) return;
  if (!from.hasAttribute("data-session-open")) return;
  if (isRovingKey(e.key)) {
    e.preventDefault();
    const items = Array.from(zone.querySelectorAll<HTMLElement>("[data-session-open]"));
    const next = nextRovingIndex(items.indexOf(from), items.length, e.key);
    if (next != null) items[next]!.focus();
  }
}

/** The zone holding `el`: its root, or a filter box tagged for it. */
export function zoneOf(el: Element | null): FocusZone | null {
  const holder = el?.closest<HTMLElement>("[data-focus-zone], [data-list-filter]");
  const zone = holder?.dataset.focusZone ?? holder?.dataset.listFilter;
  return zone === "rail" || zone === "sessions" ? zone : null;
}

export type PanelMove = "projects" | "sessions" | "terminal" | "back";

/**
 * Where a panel chord sends focus. "back" returns from anywhere outside the
 * lists (the terminal, mostly) to the list focus last rested in; inside a
 * list it stays put, since that list is already where it would land.
 */
export function panelTarget(
  move: PanelMove,
  currentZone: FocusZone | null,
  lastZone: FocusZone,
): "rail" | "sessions" | "terminal" | null {
  if (move === "projects") return "rail";
  if (move === "sessions") return "sessions";
  if (move === "terminal") return "terminal";
  return currentZone ? null : lastZone;
}

let lastListZone: FocusZone = "sessions";

/** Remembers the last list keyboard focus was in, for the "back" chord. */
export function trackListZoneFocus(): () => void {
  const onFocusIn = (e: FocusEvent) => {
    const zone = zoneOf(e.target instanceof Element ? e.target : null);
    if (zone) lastListZone = zone;
  };
  document.addEventListener("focusin", onFocusIn, true);
  return () => document.removeEventListener("focusin", onFocusIn, true);
}

/** Focuses the docked session terminal. False when no session is open. */
export function focusSessionTerminal(): boolean {
  const textarea = document.querySelector<HTMLTextAreaElement>(
    "[data-session-terminal-panel] .xterm-helper-textarea",
  );
  if (!textarea) return false;
  textarea.focus();
  return document.activeElement === textarea;
}

/**
 * Runs a panel chord: moves focus to the rail, the session list or the open
 * session's terminal. Returns where focus went, or null when it stayed put.
 */
export function focusPanel(move: PanelMove): "rail" | "sessions" | "terminal" | null {
  const target = panelTarget(move, zoneOf(document.activeElement), lastListZone);
  if (target === "rail") return focusRail() ? "rail" : null;
  if (target === "sessions") return focusSessionList() ? "sessions" : null;
  if (target === "terminal") return focusSessionTerminal() ? "terminal" : null;
  return null;
}

/**
 * Puts focus back on the session list's tab stop when the element that held
 * it was removed by a re-render (pinning moves the row to another section,
 * archiving drops it) and focus fell to the body. No-op in every other case,
 * so a deliberate move elsewhere is never undone.
 */
export function restoreSessionListFocus(lost: Element | null): boolean {
  if (!lost || lost.isConnected) return false;
  const current = document.activeElement;
  if (current && current !== document.body) return false;
  const target = document.querySelector<HTMLElement>(
    `${zoneSelector("sessions")} [data-session-open][tabindex="0"]`,
  );
  if (!target) return false;
  target.focus();
  return true;
}

const SESSION_LIST_WAIT_MS = 5000;

/**
 * Focuses the session list once it has mounted for `projectId` — the route
 * renders it after navigation and its tasks load asynchronously. Gives up on
 * timeout or as soon as the user presses a key or a pointer button, so a slow
 * render never steals focus the user already moved. Returns a cancel function.
 */
export function focusSessionListWhenReady(projectId: string): () => void {
  if (focusSessionList(projectId)) return () => {};
  let done = false;
  const observer = new MutationObserver(() => {
    if (focusSessionList(projectId)) cancel();
  });
  const cancel = () => {
    if (done) return;
    done = true;
    observer.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener("keydown", cancel, true);
    window.removeEventListener("pointerdown", cancel, true);
  };
  const timer = window.setTimeout(cancel, SESSION_LIST_WAIT_MS);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-ready", "data-project-id", "data-selected"],
  });
  window.addEventListener("keydown", cancel, true);
  window.addEventListener("pointerdown", cancel, true);
  return cancel;
}
