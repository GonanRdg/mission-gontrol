import { useEffect, useRef } from "react";
import { isCommandPaletteOpen } from "./command-palette";
import { createActionDoubleTapDetector } from "./double-tap-preferences";
import { focusPanel, toggleArrowMode, trackListZoneFocus, type PanelMove } from "./focus-zones";
import { isSettingsOverlayOpen } from "./settings-navigation";
import { useHotkey } from "./use-hotkey";

function arrowModeBlocked(): boolean {
  return (
    isCommandPaletteOpen() ||
    isSettingsOverlayOpen() ||
    document.querySelector('[data-modal-open], [role="dialog"][aria-modal="true"]') !== null
  );
}

/**
 * Wires arrow mode (`toggleArrowMode`) to the `nav.arrowMode` binding and to a
 * double tap of its assigned modifier (Settings > Keybindings). Both listen on
 * window capture so a focused xterm never sees them: the binding is swallowed
 * there, and a bare modifier press writes
 * nothing to the PTY. Does nothing over the palette, settings, or a modal.
 */
export function useArrowModeShortcuts(revealLists: () => boolean = () => false) {
  const revealRef = useRef(revealLists);
  revealRef.current = revealLists;
  // A full-screen session hides both lists: show them, then move.
  const run = () => {
    if (revealRef.current()) requestAnimationFrame(() => toggleArrowMode());
    else toggleArrowMode();
  };
  useHotkey(
    "nav.arrowMode",
    (e) => {
      if (!e.repeat && !arrowModeBlocked()) run();
    },
    { capture: true },
  );

  useEffect(() => {
    const detector = createActionDoubleTapDetector("arrowMode");
    const keydown = (e: KeyboardEvent) => detector.keydown(e, e.timeStamp);
    const keyup = (e: KeyboardEvent) => {
      if (!detector.keyup(e, e.timeStamp)) return;
      if (!arrowModeBlocked()) run();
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

/**
 * Wires the panel chords (`nav.focusProjects` / `nav.focusSessions` /
 * `nav.focusTerminal` / `nav.focusBack`). Window capture, like arrow mode, so
 * they work from inside a terminal. `revealLists` shows the left column when a
 * full-screen session hides it and returns true when it had to, in which case
 * focus moves on the next frame, once the lists are back on screen.
 */
export function usePanelFocusShortcuts(revealLists: () => boolean) {
  const revealRef = useRef(revealLists);
  revealRef.current = revealLists;
  useEffect(() => trackListZoneFocus(), []);
  const run = (move: PanelMove) => (e: KeyboardEvent) => {
    if (e.repeat || arrowModeBlocked()) return;
    if (move !== "terminal" && revealRef.current()) {
      requestAnimationFrame(() => focusPanel(move));
      return;
    }
    focusPanel(move);
  };
  useHotkey("nav.focusProjects", run("projects"), { capture: true });
  useHotkey("nav.focusSessions", run("sessions"), { capture: true });
  useHotkey("nav.focusTerminal", run("terminal"), { capture: true });
  useHotkey("nav.focusBack", run("back"), { capture: true });
}
