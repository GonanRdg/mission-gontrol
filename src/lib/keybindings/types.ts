export const HOTKEY_ACTIONS = [
  "command.palette",
  "agent.new",
  "project.add",
  "project.edit",
  "project.picker",
  "project.pinnedSlot",
  "nav.toggle",
  "nav.arrowMode",
  "nav.focusProjects",
  "nav.focusSessions",
  "nav.focusTerminal",
  "nav.focusBack",
  "search.focus",
  "terminal.toggle",
  "terminal.close",
  "terminal.expandToggle",
  "terminal.newTab",
  "terminal.cycleNext",
  "terminal.cyclePrev",
  "session.closeWindow",
  "session.clone",
  "session.newRow",
  "session.cycleNext",
  "session.cyclePrev",
  "session.gridNavigate",
  "session.gridLayout",
  "session.gridView",
  "session.focusMode",
  "dialog.submit",
  "file.finder",
  "file.save",
  "git.diff",
  "git.history",
  "git.fetch",
  "git.pull",
  "git.pullRebase",
  "git.pullMerge",
  "git.push",
  "git.createPullRequest",
  "project.ship",
  "project.runToggle",
  "project.openBrowser",
  "prompt.search",
  "scratch.toggle",
  "group.next",
  "group.prev",
  "notifications.open",
] as const;

export type HotkeyAction = (typeof HOTKEY_ACTIONS)[number];

export type Binding = {
  mod: boolean;
  shift: boolean;
  alt: boolean;
  /** The other platform modifier, held with `mod`: Control on macOS (with
   *  Cmd), the Windows/Super key elsewhere (with Ctrl). Absent = not held. */
  ctrl?: boolean;
  key: string;
};

export type BindingMap = Record<HotkeyAction, Binding>;

export const ACTION_META: Record<HotkeyAction, { label: string; description: string }> = {
  "command.palette": { label: "Open command palette", description: "Search actions, projects, and sessions." },
  "agent.new": { label: "New agent / project", description: "Create a new agent on a project page, or a new project on the home page." },
  "project.add": { label: "Add project", description: "Open the Add Project dialog from anywhere in the app." },
  "project.edit": { label: "Edit project", description: "Open the edit dialog for the current project." },
  "project.picker": { label: "Open project picker", description: "Open the cross-project quick switcher." },
  "project.pinnedSlot": {
    label: "Switch pinned project",
    description: "Jump to pinned project slots 1–4 from the project bar (uses the same modifiers with keys 1–4).",
  },
  "nav.toggle": { label: "Toggle nav menu", description: "Show or hide the navigation menu." },
  "nav.arrowMode": {
    label: "Arrow mode",
    description:
      "Leave the terminal or a text field for the session list (or the project rail when there is none) so arrow keys move around the app; press again in the session list to return to the open session's terminal. Double-tapping its modifier (Control by default, set above) does the same.",
  },
  "nav.focusProjects": {
    label: "Focus project list",
    description: "Move keyboard focus to the project list, from anywhere including a terminal.",
  },
  "nav.focusSessions": {
    label: "Focus session list",
    description: "Move keyboard focus to the session list, from anywhere including a terminal.",
  },
  "nav.focusTerminal": {
    label: "Focus session terminal",
    description: "Move keyboard focus into the open session's terminal.",
  },
  "nav.focusBack": {
    label: "Focus last list",
    description: "Move keyboard focus back to the project or session list it last left.",
  },
  "search.focus": { label: "Focus search", description: "Focus the project search field on the home page." },
  "terminal.toggle": { label: "Toggle terminal panel", description: "Show or hide the bottom terminal panel." },
  "terminal.close": { label: "Toggle session panel", description: "Hide the active session panel, or show the last hidden session for the current project." },
  "terminal.expandToggle": { label: "Expand / shrink session panel", description: "Show the open session full screen, hiding the project and session lists; press again (or move to a list) to bring them back." },
  "terminal.newTab": { label: "New terminal", description: "Open a new shell tab in the terminal panel." },
  "terminal.cycleNext": { label: "Next terminal tab", description: "Switch to the next terminal tab." },
  "terminal.cyclePrev": { label: "Previous terminal tab", description: "Switch to the previous terminal tab." },
  "session.closeWindow": {
    label: "Archive session",
    description:
      "Archive the open session (no confirmation). If it is already archived, permanently delete it instead.",
  },
  "session.clone": { label: "Clone session", description: "Duplicate the active agent session with the same settings." },
  "session.newRow": {
    label: "New session in new row",
    description:
      "In grid view, start a new session in a fresh row at the bottom of the grid instead of beside the active session.",
  },
  "session.cycleNext": { label: "Next session", description: "Cycle to the next open session in the panel." },
  "session.cyclePrev": { label: "Previous session", description: "Cycle to the previous open session in the panel." },
  "session.gridNavigate": {
    label: "Navigate session grid",
    description:
      "In the full-width grid view, start keyboard navigation — arrow keys move the selection between open sessions and Enter opens the highlighted one (Esc cancels).",
  },
  "session.gridLayout": {
    label: "Grid layout quick picker",
    description:
      "In grid view, open a quick popup to set how many sessions each row holds (←/→ step the width live, 1–6 or A jump directly) and sort the grid by agent (↑/↓ + Enter).",
  },
  "session.gridView": {
    label: "Toggle grid view",
    description:
      "Show or hide the full-width grid of every open session across all projects.",
  },
  "session.focusMode": {
    label: "Focus session (floating)",
    description:
      "Pop the active session out into a small always-on-top floating window; press again to restore the full app.",
  },
  "dialog.submit": { label: "Submit dialog", description: "Submit a dialog form (New agent, edit project, etc.)." },
  "file.finder": { label: "Open file finder", description: "Open the fuzzy file finder for the current project." },
  "file.save": { label: "Save file", description: "Save the file currently open in the editor." },
  "git.diff": { label: "Toggle Review Changes", description: "Open or close the change review view for the current project." },
  "git.history": { label: "Toggle commit history", description: "Open or close commit history for the current project." },
  "git.fetch": { label: "Fetch", description: "Fetch remote refs for the current branch." },
  "git.pull": { label: "Pull (fast-forward)", description: "Fast-forward the current branch; fail instead of creating a merge commit." },
  "git.pullRebase": { label: "Pull with rebase", description: "Replay local commits on top of the remote branch." },
  "git.pullMerge": { label: "Pull with merge", description: "Merge the remote branch into the current branch." },
  "git.push": { label: "Push", description: "Push the current branch, setting its upstream when needed." },
  "git.createPullRequest": { label: "Create pull request", description: "Create or open the pull request for the current branch." },
  "project.ship": {
    label: "Commit & Push",
    description: "Stage all changes, create a commit with the configured commit CLI, then push it.",
  },
  "project.runToggle": { label: "Run / Stop project", description: "Run the project's launch commands, or stop them if already running." },
  "project.openBrowser": {
    label: "Open in browser",
    description: "Open the running project's launch URL in your default browser.",
  },
  "prompt.search": {
    label: "Search prompt history",
    description:
      "Open a searchable popup of every prompt you've sent to a session; pick one to jump to that session.",
  },
  "scratch.toggle": {
    label: "Toggle scratch pad",
    description:
      "Open or close the current project's scratch pad — a temporary place to paste text.",
  },
  "group.next": {
    label: "Next group",
    description: "Cycle the active project group forward (All → each group → Ungrouped).",
  },
  "group.prev": {
    label: "Previous group",
    description: "Cycle the active project group backward (Ungrouped → each group → All).",
  },
  "notifications.open": {
    label: "Notifications",
    description:
      "Open or close the notifications panel with focus on the newest entry; ↑/↓ move, Enter opens that session, Esc closes and returns focus.",
  },
};
