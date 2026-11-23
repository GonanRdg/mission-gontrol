import { useEffect } from "react";
import { createBooleanPreferenceCache } from "./boolean-preference-cache";
import { isCommandPaletteOpen } from "./command-palette";
import { createDoubleTapDetector } from "./double-tap";
import { toggleArrowMode } from "./focus-zones";
import { isSettingsOverlayOpen } from "./settings-navigation";
import { useHotkey } from "./use-hotkey";

export const doubleControlPreference = createBooleanPreferenceCache("mc:arrowModeDoubleControl");
export function doubleControlEnabled() {
  return !doubleControlPreference.has() || doubleControlPreference.read();
}

function arrowModeBlocked(): boolean {
  return (
    isCommandPaletteOpen() ||
    isSettingsOverlayOpen() ||
    document.querySelector('[data-modal-open], [role="dialog"][aria-modal="true"]') !== null
  );
}

/**
 * Wires arrow mode (`toggleArrowMode`) to the `nav.arrowMode` binding and to a
 * double tap of Control. Both listen on window capture so a focused xterm never
 * sees them: the binding is swallowed there, and a bare Control press writes
 * nothing to the PTY. Does nothing over the palette, settings, or a modal.
 */
export function useArrowModeShortcuts() {
  useHotkey(
    "nav.arrowMode",
    (e) => {
      if (!e.repeat && !arrowModeBlocked()) toggleArrowMode();
    },
    { capture: true },
  );

  useEffect(() => {
    const detector = createDoubleTapDetector("Control");
    const keydown = (e: KeyboardEvent) => detector.keydown(e, e.timeStamp);
    const keyup = (e: KeyboardEvent) => {
      if (!detector.keyup(e, e.timeStamp)) return;
      if (doubleControlEnabled() && !arrowModeBlocked()) toggleArrowMode();
    };
    window.addEventListener("keydown", keydown, true);
    window.addEventListener("keyup", keyup, true);
    window.addEventListener("blur", detector.reset);
    window.addEventListener("pointerdown", detector.reset, true);
    return () => {
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener("keyup", keyup, true);
      window.removeEventListener("blur", detector.reset);
      window.removeEventListener("pointerdown", detector.reset, true);
    };
  }, []);
}
