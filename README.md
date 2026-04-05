<div align="center">
  <img src="assets/logo.svg" alt="RB Notes" width="80" height="80" />
  <h1>RB Notes</h1>
  <p><strong>v0.2.0-alpha</strong> — A floating desktop notes widget for Windows 11</p>
  <p><a href="https://www.ryanbudianto.com/projects/hobby/rb-notes">Read why I built this →</a></p>
</div>

---

A minimal, always-available notepad that lives on your desktop. Frameless, stays out of your way until you need it.

## Features

- **Two window modes** — pin on top of everything, or send behind all windows as an ambient desktop layer
- **System tray** — lives in the notification area; click to show/hide, right-click to quit. Keeps running when windows are closed
- **Dark & light themes** — toggle with one click; customize colors per theme in Settings
- **Native color picker** — Settings color swatches open the Windows OS color dialog, which floats freely outside the app window
- **Rich text editing** — headings, bold, italic, strikethrough, todo checkboxes, links
- **Markdown shortcuts** — `**bold**`, `*italic*`, ` ``` ` → code block, `- ` → bullet
- **Todo checkboxes** — `☐`/`☑` inline; Enter on a todo line creates a new one; selectable, deletable, and copyable as Unicode text
- **Multiple notes** — create, rename (with emoji icon), switch, and delete from the dropdown
- **Multiple windows** — open as many note windows as you like; all windows restored on next launch
- **Import / Export** — import `.txt` or `.md` files; save any note as `.txt`, `.md`, or any format
- **Fully customizable** — background, text, accent color, font family, font size, window opacity
- **Lock position** — freeze the window in place so it can't be accidentally moved
- **Maximize / Restore** — titlebar button to maximize or restore the window
- **Aero Snap** — drag to screen edges or use Win+Arrow keys for native Windows snap
- **Show in Alt+Tab** — configurable; on by default
- **Auto-saves as you type** — 700ms debounce
- **Launch at startup** — optional
- **Squirrel installer** — Start Menu shortcut, Add/Remove Programs, silent install

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+U` | Strikethrough |
| `Ctrl+Scroll` | Increase / decrease font size |
| `Enter` in a todo | New todo item |
| `Backspace` on empty todo | Convert to paragraph |

## Markdown Shortcuts

| Type | Result |
|---|---|
| `**text**` | **Bold** |
| `*text*` | *Italic* |
| ` ``` ` at start of line | Code block |
| `- ` at start of line | Bullet point |

## Building

```bash
npm install
npm run dist:win
```

Output: `dist/squirrel-windows/RB Notes Setup 0.2.0-alpha.exe`

> **Note:** Run the built `.exe` rather than `npm run dev` due to a Windows/Electron 41 module resolution quirk in dev mode.

## Data Location

Notes are saved to `%AppData%\RB Notes\notes-data.json`.  
Window states saved to `%AppData%\RB Notes\winstates.json`.

## Stack

- [Electron](https://www.electronjs.org/) + [electron-vite](https://electron-vite.org/)
- [React 18](https://react.dev/) + TypeScript
- [Tailwind CSS 3](https://tailwindcss.com/)
- electron-builder (Squirrel installer)
