import { createDoubleTapDetector, type DoubleTapKey } from "./double-tap";

/** Actions that can be triggered by double-tapping a modifier. */
export type DoubleTapAction = "arrowMode" | "commandPalette";
/** The modifier assigned to an action, or `"off"`. */
export type DoubleTapChoice = DoubleTapKey | "off";
export type DoubleTapAssignments = Record<DoubleTapAction, DoubleTapChoice>;

export const DOUBLE_TAP_CHOICES: readonly DoubleTapChoice[] = ["Control", "Alt", "Meta", "Shift", "off"];
export const DEFAULT_DOUBLE_TAP: DoubleTapAssignments = { arrowMode: "Control", commandPalette: "Shift" };

const STORAGE_KEY: Record<DoubleTapAction, string> = {
  arrowMode: "mc:arrowModeDoubleTap",
  commandPalette: "mc:commandPaletteDoubleTap",
};
/** Pre-picker on/off flags: only an explicit "0" carries over, as `"off"`. */
const LEGACY_KEY: Record<DoubleTapAction, string> = {
  arrowMode: "mc:arrowModeDoubleControl",
  commandPalette: "mc:commandPaletteDoubleShift",
};

function isChoice(value: string | null): value is DoubleTapChoice {
  return value !== null && (DOUBLE_TAP_CHOICES as readonly string[]).includes(value);
}

/**
 * Resolves both assignments from storage. A key can drive only one action, so
 * if storage ever holds the same key twice the command palette keeps it.
 */
export function resolveDoubleTapAssignments(get: (key: string) => string | null): DoubleTapAssignments {
  const resolve = (action: DoubleTapAction): DoubleTapChoice => {
    const stored = get(STORAGE_KEY[action]);
    if (isChoice(stored)) return stored;
    return get(LEGACY_KEY[action]) === "0" ? "off" : DEFAULT_DOUBLE_TAP[action];
  };
  const commandPalette = resolve("commandPalette");
  const arrowMode = resolve("arrowMode");
  return { commandPalette, arrowMode: arrowMode !== "off" && arrowMode === commandPalette ? "off" : arrowMode };
}

function storageGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

let cached: DoubleTapAssignments | null = null;

/** Current assignments, read once from localStorage and cached for the keyboard listeners. */
export function doubleTapAssignments(): DoubleTapAssignments {
  return (cached ??= resolveDoubleTapAssignments(storageGet));
}

/** The key assigned to `action`, or null when its double tap is off. */
export function doubleTapKeyFor(action: DoubleTapAction): DoubleTapKey | null {
  const choice = doubleTapAssignments()[action];
  return choice === "off" ? null : choice;
}

export function setDoubleTapChoice(action: DoubleTapAction, choice: DoubleTapChoice) {
  cached = { ...doubleTapAssignments(), [action]: choice };
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY[action], choice);
  } catch {
    // ignore quota / privacy-mode errors
  }
}

/**
 * A double-tap detector bound to whichever key `action` is currently assigned;
 * it follows settings changes without remounting listeners and never fires
 * while the action is off.
 */
export function createActionDoubleTapDetector(action: DoubleTapAction) {
  let key: DoubleTapKey | null = null;
  let detector: ReturnType<typeof createDoubleTapDetector> | null = null;
  const current = () => {
    const next = doubleTapKeyFor(action);
    if (next !== key) {
      key = next;
      detector = next ? createDoubleTapDetector(next) : null;
    }
    return detector;
  };
  type Down = Parameters<ReturnType<typeof createDoubleTapDetector>["keydown"]>[0];
  type Up = Parameters<ReturnType<typeof createDoubleTapDetector>["keyup"]>[0];
  return {
    reset: () => detector?.reset(),
    keydown: (event: Down, now: number) => current()?.keydown(event, now),
    keyup: (event: Up, now: number): boolean => current()?.keyup(event, now) ?? false,
  };
}
