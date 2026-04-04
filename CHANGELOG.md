# Changelog

## v0.1.1-alpha — 2026-04-05

### Fixes
- **Checkboxes rebuilt from scratch**: ☐/☑ is now a purely inline symbol — no wrapper divs, no special line structure. Click the toolbar button to insert ☐ at the cursor (or selection start). Clicking ☐ toggles to ☑ and strikes through everything after it on the same line. Works anywhere in the note, delete/backspace works like any character.
- **Paste color bleed**: strip ALL inline `style` attributes and `<font>` tags on paste. Pasted black text no longer overrides dark mode text color.

---

## v0.1.0-alpha — 2026-04-05

### Fixes
- Rename/new note overlay no longer clips or overflows the window
- System tray icon renders correctly (ICO converted to PNG in memory before passing to Tray)
- Notes data path (`%AppData%\RB Notes\`) is now stable across installs and updates

---

## v0.1.0-alpha — 2026-04-04

Initial alpha release.

### Features

**Editor**
- Contenteditable rich text editor with headings (H1, H2), bold, italic, strikethrough, todo checkboxes, links
- Markdown shortcuts as you type: `**bold**`, `*italic*`, ` ``` ` → code block, `- ` → bullet point
- Paste strips inline font-size/font-family styles so pasted content respects your settings
- Clicking anywhere on a todo row (right of the checkbox) focuses the text correctly

**Notes**
- Multiple notes with emoji icons — create, rename, switch, delete from the titlebar dropdown
- Emoji picker in rename dialog with 60+ emojis and a "none" option
- Import note from `.txt` or `.md` file via the dropdown
- Auto-saves on a 700ms debounce as you type

**Window**
- Frameless, transparent, borderless window for Windows 11
- Two modes: pin on top (always-on-top) or send behind all windows (ambient desktop)
- Hides from taskbar and Alt+Tab in all modes by default
- Multiple windows — open as many as you want
- Window position and size saved and restored between sessions
- Default window width: 440px

**System Tray**
- Lives in the Windows notification area
- Click to show/hide all windows; double-click to open
- Right-click menu: Show/Hide Notes, New Window, Quit RB Notes
- App keeps running when all windows are closed

**Settings panel** (⚙ in titlebar)
- Per-theme background and text color (dark and light configured separately)
- Accent color (checkboxes, links, active states)
- Font family: System (Inter/Segoe UI), Monospace (Consolas), Serif (Georgia) — shown in their actual fonts
- Font size 12–18px with inline buttons; also Ctrl+Scroll anywhere
- Inline font size control (−/+ buttons) in the toolbar next to word count
- Window opacity slider (30–100%)
- Launch at startup toggle
- Delete notes on uninstall option (wipes `%AppData%\RB Notes\` on Squirrel uninstall)

**Installer**
- Squirrel installer: silent install, Start Menu + desktop shortcut, Add/Remove Programs entry
- Installer: `RB Notes Setup 0.1.0-alpha.exe`
- Data stored at `%AppData%\RB Notes\`

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+U` | Strikethrough |
| `Ctrl+Scroll` | Increase / decrease font size |
| `Enter` in a todo | New todo item |
| `Backspace` on empty todo | Convert to paragraph |
