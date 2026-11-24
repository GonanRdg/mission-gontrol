/** Modifier keys that can be double-tapped on their own as a shortcut. */
export type DoubleTapKey = "Control" | "Alt" | "Meta" | "Shift";

type TapKeyDown = Pick<
  KeyboardEvent,
  "key" | "repeat" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing"
>;
type TapKeyUp = Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;

/** A press held longer than this is a hold, not a tap. */
const MAX_TAP_MS = 250;
/** The second release must follow the first within this window. */
const MAX_GAP_MS = 400;

const MODIFIER_FLAG = {
  Control: "ctrlKey",
  Alt: "altKey",
  Meta: "metaKey",
  Shift: "shiftKey",
} as const satisfies Record<DoubleTapKey, keyof TapKeyUp>;

/** Any modifier other than the tapped key itself (which reports its own flag). */
function otherModifierHeld(event: TapKeyUp, tapKey: DoubleTapKey): boolean {
  return (Object.keys(MODIFIER_FLAG) as DoubleTapKey[]).some(
    (key) => key !== tapKey && event[MODIFIER_FLAG[key]],
  );
}

/**
 * Detects `tapKey` pressed and released twice in a row with nothing else in
 * between. Any other key (Ctrl+C, Shift+A), a second modifier, a held or
 * auto-repeating press, or a slow second tap resets it, so chords typed quickly
 * never count. Feed it every window keydown/keyup; `keyup` returns true on the
 * release that completes a double tap.
 */
export function createDoubleTapDetector(tapKey: DoubleTapKey) {
  let downAt: number | null = null;
  let lastTap: number | null = null;
  const reset = () => { downAt = null; lastTap = null; };
  return {
    reset,
    keydown(event: TapKeyDown, now: number) {
      if (event.key !== tapKey || event.repeat || event.isComposing || otherModifierHeld(event, tapKey)) reset();
      else if (downAt === null) downAt = now;
      else reset();
    },
    keyup(event: TapKeyUp, now: number) {
      if (event.key !== tapKey || otherModifierHeld(event, tapKey) || downAt === null || now - downAt > MAX_TAP_MS) {
        reset();
        return false;
      }
      downAt = null;
      if (lastTap !== null && now - lastTap < MAX_GAP_MS) { reset(); return true; }
      lastTap = now;
      return false;
    },
  };
}
