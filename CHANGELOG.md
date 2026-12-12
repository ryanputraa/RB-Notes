# Changelog


## [Unreleased]

### Security
- **Links only open in the browser** — links used to be passed straight to the system, so a `file:`, `smb:`, `ms-msdt:` or `search-ms:` link in a note could open files or run programs. Now only `http`, `https` and `mailto` links open, checked in the main process, and a link can no longer navigate the app window or open a new one.
- **Pasted HTML is cleaned properly** — paste used to strip only `style` attributes and `<font>` tags, so event handlers, `<script>`, `<iframe>` and `javascript:` links got through. Pasted HTML and saved notes now go through an allowlist sanitizer that keeps plain formatting (bold, italic, headings, lists, quotes, code, tables, checkboxes) and safe links only.
## v0.2.0-alpha — 2026-04-05

### New Features

**Editor**
- **Auto checklist on Enter**: pressing Enter on a checklist line creates a new `☐` line. Press Enter on an empty checklist line to break out back to a paragraph.
- **Checkbox copy as plain text**: copying a selection that includes `☐`/`☑` outputs the Unicode symbols in plain-text clipboard. Copy only intercepts when checkboxes are in the selection — all other content uses the browser's native copy (newlines and rich formatting preserved).
- **Checkboxes fully selectable and deletable**: `contentEditable=false` removed from checkbox spans — they behave like regular text. Selection highlight covers them, backspace deletes them, copy/paste works naturally. Old notes are migrated on load.

**Window**
- **Lock position**: padlock icon in the titlebar freezes/unfreezes window movement. Active state lights up in accent color.
- **Maximize / Restore**: button in the titlebar toggles `win.maximize()` / `win.unmaximize()`.
- **Native Aero Snap**: removed `transparent: true` from BrowserWindow — transparent/layered windows bypass Windows snap. Window now uses a solid `backgroundColor` so Aero Snap (drag to screen edge, Win+Arrow keys, Snap Layouts) works natively.
- **Show in Alt+Tab** (Settings → System, default on): makes the window appear in Alt+Tab and the taskbar switcher.
- **Multi-window session restore**: all open windows are remembered on quit and restored on next launch, each at its exact position and size. Closing a window mid-session removes only that window's entry.
- **Color picker**: Chromium's `<input type="color">` picker is a separate OS-level popup — it floats freely outside the app window now that `transparent: false` is set. Eyedropper included.

**Notes**
- **Save as…**: note dropdown → "Save as…" opens a native save dialog defaulting to `.txt`; also supports `.md` and all files.

### Fixes
- **System tray overflow icon invisible**: two root causes fixed. (1) Stable GUID passed to `new Tray(icon, guid)` — Squirrel's versioned install paths changed the GUID on every update, causing Windows to hide the icon as "new" each time. (2) Tray icon now loads `assets/logo.ico` (multi-size ICO bundled in asar) directly — the overflow popup requests a different embedded size than the pinned tray slot, which a single-size resized PNG can't provide.
- **Squirrel installer naming**: added `"productName": "RB Notes"` to `package.json` top-level. Without it, electron-builder falls back to the `name` field (`rb-notes`).
- **Launch at startup on Squirrel**: startup registry entry now points to `Update.exe --processStart` instead of the versioned app exe (which changes path after every update).
- **Paste color bleed**: strips ALL inline `style` attributes and `<font>` tags on paste.
- **Rounded corners removed**: main window is now square-edged.

---

## v0.1.0-alpha — 2026-04-04

Initial alpha release.

### Features

**Editor**
- Contenteditable rich text editor with headings (H1, H2), bold, italic, strikethrough, todo checkboxes, links
- Markdown shortcuts as you type: `**bold**`, `*italic*`, ` ``` ` → code block, `- ` → bullet point
- Paste strips inline font-size/font-family styles so pasted content respects your settings

**Notes**
- Multiple notes with emoji icons — create, rename, switch, delete from the titlebar dropdown
- Emoji picker in rename dialog with 60+ emojis and a "none" option
- Import note from `.txt` or `.md` file via the dropdown
- Auto-saves on a 700ms debounce as you type

**Window**
- Frameless window for Windows 11
- Two modes: pin on top (always-on-top) or send behind all windows (ambient desktop)
- Hides from taskbar and Alt+Tab by default
- Multiple windows — open as many as you want
- Window position and size saved and restored between sessions

**System Tray**
- Lives in the Windows notification area
- Click to show/hide; double-click to open
- Right-click menu: Show/Hide Notes, New Window, Quit RB Notes
- App keeps running when all windows are closed

**Settings** (⚙ in titlebar)
- Per-theme background and text color (dark and light)
- Accent color (checkboxes, links, active states)
- Font family: System, Mono, Serif
- Font size 12–18px — inline buttons or Ctrl+Scroll
- Window opacity slider (30–100%)
- Launch at startup toggle
- Delete notes on uninstall option

**Installer**
- Squirrel installer: silent install, Start Menu + desktop shortcut, Add/Remove Programs entry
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
