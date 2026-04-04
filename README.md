<div align="center">
  <img src="assets/logo.svg" alt="RB Notes" width="80" height="80" />
  <h1>RB Notes</h1>
  <p><strong>v0.1.1-alpha</strong> — A floating desktop notes widget for Windows 11</p>
  <p><a href="https://www.ryanbudianto.com/projects/hobby/rb-notes">Read why I built this →</a></p>
</div>

---

A minimal, always-available notepad that lives on your desktop. Frameless, transparent, and stays out of your way until you need it.

## Features

- **Two window modes** — pin on top of everything, or send behind all windows as an ambient desktop layer
- **System tray** — lives in the notification area; click to show/hide, right-click to quit. Keeps running when windows are closed
- **Dark & light themes** — toggle with one click; customize colors per theme in Settings
- **Rich text editing** — headings, bold, italic, strikethrough, todo checkboxes, links
- **Markdown shortcuts** — `**bold**`, `*italic*`, ` ``` ` → code block, `- ` → bullet
- **Multiple notes** — create, rename (with emoji icon), switch, and delete from the dropdown
- **Multiple windows** — open as many note windows as you like
- **Import from .txt** — import any text file as a new note
- **Fully customizable** — background color, text color, accent, font family, font size, window opacity
- **Auto-saves as you type** — never lose a note
- **Hides from taskbar and Alt+Tab** in all modes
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

Output: `dist/squirrel-windows/RB Notes Setup 0.1.1-alpha.exe`

> **Note:** Run the built `.exe` rather than `npm run dev` due to a Windows/Electron module resolution quirk in dev mode.

## Data Location

Notes are saved to `%AppData%\RB Notes\notes-data.json`.

## Stack

- [Electron](https://www.electronjs.org/) + [electron-vite](https://electron-vite.org/)
- [React 18](https://react.dev/) + TypeScript
- [Tailwind CSS 3](https://tailwindcss.com/)
- electron-builder (Squirrel installer)
