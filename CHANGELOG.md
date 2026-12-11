# Changelog

All notable changes to this project, newest first.

- ✨ panel keys: ⌃⌘↑ project list, ⌃⌘↓ session list, ⌃⌘→ session terminal, ⌃⌘← back to the last list (work from inside a terminal; rebindable). Plain ←/→ no longer jump between panels
- ✨ filter boxes above the project and session lists: type on a row (or press /) to fuzzy-filter, Esc or ✕ clears, ↓ enters the matches, Enter opens the first
- ✨ expand (⌘⇧K) is now a momentary full screen that hides both lists and resets on project switch, so opening a project always shows its session list
- 🐛 session list: only the rows scroll, the header stays put, and the list keeps the project rail's width
- ✨ stack the session list under the project rail on project pages so the terminal gets the rest of the width; drag the divider between them to trade project rows for session rows. The list is compact: one-row header, titles wrap to two lines, row actions sit on the time line (the cards layout is gone)
- ✨ compact session sidebar: icon-only New session button; in narrow lists the status dot leads the name and the time sits under it
- ✨ remove screenshot capture and push-to-talk voice control (no microphone or screen-recording permissions, no bundled whisper.cpp)
- ✨ make native question popups, sandboxes, and push-to-talk standard always-on features
- ✨ add opt-in "multiplayer pets": see teammates' Mission Pets along the bottom when you're both working on the same git repo (off by default; only a one-way hashed repo id + your pet's name/species are ever sent — no repo URL, path, or identity)
- 🐛 fix packaged macOS app startup when the bundled server lives inside app.asar
