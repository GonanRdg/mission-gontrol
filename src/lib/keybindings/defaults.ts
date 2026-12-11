import type { Binding, BindingMap } from "./types";

export function makeBinding(partial: Partial<Binding> & { key: string }): Binding {
  return { mod: false, shift: false, alt: false, ...partial };
}

export const DEFAULT_BINDINGS: BindingMap = {
  "command.palette": makeBinding({ mod: true, key: "k" }),
  "agent.new": makeBinding({ mod: true, key: "n" }),
  "project.add": makeBinding({ mod: true, key: "o" }),
  "project.edit": makeBinding({ mod: true, key: "e" }),
  "project.picker": makeBinding({ mod: true, key: "u" }),
  "project.pinnedSlot": makeBinding({ mod: true, key: "1" }),
  "nav.toggle": makeBinding({ mod: true, key: "m" }),
  // Plain Escape belongs to the agent running in the terminal (Claude Code
  // stops its prompt with it); the mod variant is swallowed before xterm.
  "nav.arrowMode": makeBinding({ mod: true, key: "Escape" }),
  // Panel focus by direction (rail above sessions, terminal to the right).
  // Ctrl+Cmd keeps them clear of the terminal's Cmd+arrow line jumps and of
  // macOS's Ctrl+arrow Spaces switching.
  "nav.focusProjects": makeBinding({ mod: true, ctrl: true, key: "ArrowUp" }),
  "nav.focusSessions": makeBinding({ mod: true, ctrl: true, key: "ArrowDown" }),
  "nav.focusTerminal": makeBinding({ mod: true, ctrl: true, key: "ArrowRight" }),
  "nav.focusBack": makeBinding({ mod: true, ctrl: true, key: "ArrowLeft" }),
  "search.focus": makeBinding({ mod: true, key: "/" }),
  "terminal.toggle": makeBinding({ mod: true, key: "`" }),
  "terminal.close": makeBinding({ mod: true, key: "l" }),
  "terminal.expandToggle": makeBinding({ mod: true, shift: true, key: "k" }),
  "terminal.newTab": makeBinding({ mod: true, key: "t" }),
  "terminal.cycleNext": makeBinding({ mod: true, key: "]" }),
  "terminal.cyclePrev": makeBinding({ mod: true, key: "[" }),
  "session.closeWindow": makeBinding({ mod: true, key: "w" }),
  "session.clone": makeBinding({ mod: true, key: "d" }),
  "session.newRow": makeBinding({ mod: true, shift: true, key: "d" }),
  "session.cycleNext": makeBinding({ mod: true, shift: true, key: "]" }),
  "session.cyclePrev": makeBinding({ mod: true, shift: true, key: "[" }),
  "session.gridNavigate": makeBinding({ mod: true, shift: true, key: "g" }),
  // Shift+L on top of terminal.close's mod+L: "L for layout", and the chord is
  // free — mod+shift+R would collide with Chromium's hard reload in dev.
  "session.gridLayout": makeBinding({ mod: true, shift: true, key: "l" }),
  "session.gridView": makeBinding({ mod: true, shift: true, key: "a" }),
  "session.focusMode": makeBinding({ mod: true, shift: true, key: "f" }),
  "dialog.submit": makeBinding({ mod: true, key: "Enter" }),
  "file.finder": makeBinding({ mod: true, key: "p" }),
  "file.save": makeBinding({ mod: true, key: "s" }),
  "git.diff": makeBinding({ mod: true, key: "g" }),
  // Letter-only git chords stay reachable on keyboard layouts where brackets
  // require AltGr. Less frequent remote mutations use the third modifier tier.
  "git.history": makeBinding({ mod: true, shift: true, key: "h" }),
  "git.fetch": makeBinding({ mod: true, shift: true, alt: true, key: "f" }),
  "git.pull": makeBinding({ mod: true, shift: true, alt: true, key: "l" }),
  "git.pullRebase": makeBinding({ mod: true, shift: true, alt: true, key: "r" }),
  "git.pullMerge": makeBinding({ mod: true, shift: true, alt: true, key: "m" }),
  "git.push": makeBinding({ mod: true, shift: true, alt: true, key: "p" }),
  "git.createPullRequest": makeBinding({ mod: true, shift: true, alt: true, key: "o" }),
  // Ship reads as the "big commit & submit": mod+Shift+Enter escalates
  // dialog.submit's mod+Enter. mod+S (the natural mnemonic) is file.save, so
  // Enter keeps it collision-free.
  "project.ship": makeBinding({ mod: true, shift: true, key: "Enter" }),
  "project.runToggle": makeBinding({ mod: true, key: "." }),
  "project.openBrowser": makeBinding({ mod: true, key: "b" }),
  "prompt.search": makeBinding({ mod: true, shift: true, key: "p" }),
  // "J for jot" — mod+J is one of the few free single-modifier chords left.
  "scratch.toggle": makeBinding({ mod: true, key: "j" }),
  // Alt variants of the terminal (mod) and session (mod+shift) cycle chords —
  // same ]/[ mnemonic, third modifier tier for the group context.
  "group.next": makeBinding({ mod: true, alt: true, key: "]" }),
  "group.prev": makeBinding({ mod: true, alt: true, key: "[" }),
  // "N for notifications". mod+N is agent.new; mod+Shift+I would be the
  // devtools toggle on Windows/Linux, so the bell takes the Shift tier of N.
  "notifications.open": makeBinding({ mod: true, shift: true, key: "n" }),
};
