<div align="center">

<h1>ZPad</h1>

<p><strong>A fast, native, distraction-free text editor for Windows, macOS, and Linux.</strong></p>

<p>
  <img src="https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square" alt="License: GPL-3.0" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/built%20with-Tauri%20v2-24C8DB?style=flat-square" alt="Built with Tauri" />
  <img src="https://img.shields.io/badge/version-0.1.1-success?style=flat-square" alt="Version" />
</p>

</div>

---

ZPad is a lightweight yet feature-rich native desktop text editor built on Tauri (Rust) and CodeMirror 6. It opens in under a second, handles files of any size, renders Markdown live with math and diagrams, and stays out of your way until you need it. A glass-morphism UI, eight built-in themes, pinnable floating notes, and a robust crash-recovery system make it comfortable on every kind of desktop.

---

<div align="center">
  <img src="preview.png" alt="ZPad — Markdown Showcase with split editor" width="860" />
</div>

---

## Get ZPad

### Download pre-built installers

Pre-built binaries are available exclusively on the **[ZPad website](https://zsync.eu/zpad/)**. The GitHub Releases page contains changelogs and source archives only — no binary downloads.

| Platform | File |
|----------|------|
| Windows | `ZPad_0.1.1_x64-setup.exe` · `ZPad_0.1.1_x64_en-US.msi` |
| macOS Apple Silicon | `ZPad_0.1.1_aarch64.dmg` |
| macOS Intel x64 | `ZPad_0.1.1_x64.dmg` |
| Linux | `ZPad_0.1.1_amd64.AppImage` · `.deb` · `.rpm` |

### Build from source

**Prerequisites:** [Rust](https://rustup.rs) (stable), [Node.js 20+](https://nodejs.org), [pnpm](https://pnpm.io)

```sh
git clone https://github.com/TheHolyOneZ/ZPad.git
cd zpad
pnpm install
pnpm tauri build
```

For a live dev session with hot-reload:

```sh
pnpm tauri dev
```

The release binary ends up in `src-tauri/target/release/`.

---

## Table of Contents

1. [Get ZPad](#get-zpad)
2. [What is ZPad?](#what-is-zpad)
3. [Why ZPad?](#why-zpad)
4. [Feature Highlights](#feature-highlights)
5. [Installation](#installation)
6. [First Launch & Onboarding Tour](#first-launch--onboarding-tour)
7. [The Interface at a Glance](#the-interface-at-a-glance)
8. [Tab Bar](#tab-bar)
9. [The Editor](#the-editor)
10. [File Management](#file-management)
11. [Tabs & Split Panes](#tabs--split-panes)
12. [Markdown Preview](#markdown-preview)
13. [Floating Pins](#floating-pins)
14. [Mention Links — File References](#mention-links--file-references)
15. [Distraction-Free Mode](#distraction-free-mode)
16. [Find & Search](#find--search)
17. [File Comparison (Diff View)](#file-comparison-diff-view)
18. [Appearance & Themes](#appearance--themes)
19. [Status Bar Reference](#status-bar-reference)
20. [Keyboard Shortcuts](#keyboard-shortcuts)
21. [Encoding & Line Endings](#encoding--line-endings)
22. [Auto-Save & Crash Recovery](#auto-save--crash-recovery)
23. [Large File Support](#large-file-support)
24. [System Integration](#system-integration)
25. [Platform Notes](#platform-notes)
26. [Settings Overview](#settings-overview)
27. [How ZPad Compares](#how-zpad-compares)
28. [FAQ & Troubleshooting](#faq--troubleshooting)
29. [Tech Stack](#tech-stack)
30. [Licence](#licence)

---

## What is ZPad?

ZPad is a native desktop text editor focused on speed, clarity, and power. Unlike web-based editors wrapped in Electron, ZPad is built with Tauri — a Rust-powered native desktop framework — giving you a binary that is roughly a tenth the size of comparable Electron apps and opens in under a second on any modern machine.

**Who is ZPad for?**

- **Writers** who want a distraction-free Markdown editor with a live, fully-featured rendered preview
- **Developers** who need a fast scratchpad, config editor, log viewer, or note-taker
- **Power users** who juggle many files and want multi-tab, multi-pane layouts with real split views
- **Anyone** who wants a modern-looking editor that doesn't feel bloated, slow, or resource-hungry

ZPad is **not** a code editor with language servers, linting, or a plugin ecosystem. It is deliberately scoped: open files, edit text, write Markdown, take notes, pin sticky notes to your desktop. It does those things exceptionally well.

---

## Why ZPad?

| Problem | ZPad's answer |
|---------|--------------|
| System notepad is too basic | Full editor: tabs, splits, cross-tab search, go-to-line |
| Notepad++ doesn't run on macOS or Linux | Native app on all three platforms |
| Cross-platform editors (Obsidian, VS Code) are Electron — heavy and slow | Tauri/Rust: ~5–7 MB installer, sub-second cold start, ~150–200 MB RAM footprint |
| Notes live in the cloud — you lose control | Everything is a plain text file on your disk. No accounts, no sync, no telemetry. |
| You lose work when the app crashes | Shadow-save writes your text every 150 ms and restores it automatically on restart |
| Session restore means re-opening all your files manually | ZPad reopens your last set of named files automatically on every launch |
| Transparent editors on your desktop look unprofessional | Eight polished themes with adjustable glass-morphism opacity |

---

## Feature Highlights

- **Multi-tab editing** — open as many files as you want, each in its own tab, with full unsaved-change tracking
- **Split panes** — up to 4 side-by-side or stacked editor panes, each with independent tabs and scroll positions
- **Live Markdown preview** — CommonMark + GitHub Flavored Markdown + math (KaTeX) + Mermaid diagrams + callouts + footnotes + definition lists + emoji + YAML frontmatter
- **Floating pins** — detachable always-on-top sticky note windows that stay visible while you work in other apps
- **Mention links** — embed `[file:path]` references directly in text; click to open, hover to preview, right-click for full options
- **Distraction-free mode** — hide the tab bar and status bar with `F11` for full-screen immersion
- **Cross-tab search** — search every open file simultaneously with instant, navigable results
- **File comparison** — built-in diff view with highlighted changes and keyboard change navigation
- **40+ character encodings** — reads and writes UTF-8, UTF-16, Windows-1252, ISO-8859 variants, Shift_JIS, GBK, and many more
- **Auto line-ending detection** — LF, CRLF, and CR detected automatically and convertible per-file
- **Auto-save** — saves named files automatically 2 seconds after you stop typing
- **Shadow-file crash recovery** — edits are written to a shadow copy every 150 ms and restored after any unexpected close
- **Large file support** — opens files up to 512 MB with chunked loading and virtual scrolling
- **8 built-in themes** — including frosted-glass dark mode, pure-black Midnight, and six more
- **Window opacity control** — reveal your desktop wallpaper through the editor panels
- **System tray** — quick access to recent files and a global hotkey to bring ZPad to the front from any app
- **Single instance** — opening a second copy passes the file to the running app rather than spawning a duplicate
- **Session restore** — named open files are remembered and reopened on every launch
- **Interactive onboarding tour** — a 30-second spotlight walkthrough on first launch, replayable any time

---

## Installation

Pre-built installers for Windows, macOS, and Linux are available exclusively on the **[ZPad website](https://zsync.eu/zpad/)**. The GitHub repository is used for source code and changelogs only — there are no binary downloads on the GitHub Releases page.

| Platform | Installer |
|----------|-----------|
| Windows | `ZPad_x64-setup.exe` (NSIS installer) or `.msi` |
| macOS Apple Silicon | `ZPad_aarch64.dmg` |
| macOS Intel x64 | `ZPad_x64.dmg` |
| Linux (Debian / Ubuntu) | `ZPad_amd64.deb` |
| Linux (Fedora / RHEL) | `ZPad-x86_64.rpm` |
| Linux (universal) | `ZPad_amd64.AppImage` |

No runtime, virtual machine, or language installation is required. ZPad is fully self-contained.

---

## First Launch & Onboarding Tour

When you open ZPad for the first time, a short interactive tour walks you through the main features. Each step spotlights a real UI element and shows a tooltip explaining what it does — the rest of the screen dims so the highlighted element stands out clearly.

### Tour Steps

| # | Step | What it covers |
|---|------|---------------|
| 1 | Welcome | Introduction to ZPad |
| 2 | Tabs and the menu | Opening, closing and reopening tabs, and the Z menu |
| 3 | Editing | Find, multi-cursor, go to line, selecting whole lines |
| 4 | Status Bar | The toggles and pickers along the bottom edge |
| 5 | Markdown Preview | The Preview toggle and the live preview pane |
| 6 | Floating Pins | Pinning a buffer as an always-on-top sticky note |
| 7 | Finish | Opens the built-in Markdown Showcase |

### Tour Controls

| Key | Action |
|-----|--------|
| **→ Arrow** or **Enter** | Advance to the next step |
| **← Arrow** or **Back** | Go back one step |
| **Escape** | Skip the tour immediately |

Each card shows where you are ("2 of 5") and a short progress bar. The spotlight glides from one part of the window to the next.

After completing or skipping, the tour does not appear again on startup. **Replay it at any time** by clicking the **?** button at the far right of the tab bar, or pressing **F1**.

### The Markdown Showcase

The final tour step opens a **Markdown Showcase** tab — a pre-built document demonstrating every formatting feature ZPad's preview engine can render: headings, tables, math, Mermaid diagrams, callouts, footnotes, code blocks, and more. It doubles as a live syntax reference. Close the tab whenever you are done with it.

---

## The Interface at a Glance

ZPad's window has three main horizontal zones:

```
┌──────────────────────────────────────────────────────────────────┐
│  Tab Bar  (Z menu, tabs, toolbar buttons, window controls)       │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Editor Area  (one or more panes, each with its own tab strip)   │
│                                                                  │
├──────────────────────────────────────────────────────────────────┤
│  Status Bar  (cursor position, counts, toggles, encoding)        │
└──────────────────────────────────────────────────────────────────┘
```

All three zones use a **glass-morphism** aesthetic by default — frosted translucent panels that can reveal your desktop wallpaper at adjustable opacity. Eight built-in themes let you switch the full colour palette in one click.

---

## Tab Bar

The tab bar runs across the top of the window. It displays your open files as tabs on the left and a row of toolbar buttons on the right.

### Tabs

Each open file appears as a tab showing its file name, or **Untitled 1**, **Untitled 2**, etc. for new unsaved files.

| Indicator | Meaning |
|-----------|---------|
| Dot in the accent colour where the close button sits | The file has unsaved changes. Hover it to get the close button. |
| Link icon before the name | This tab is linked to a floating pin window. Click it to bring the pin forward. |
| No indicator | The file is saved and up to date |

A thin accent line under the tabs slides to whichever tab is active.

**Interacting with tabs:**

| Action | What it does |
|--------|-------------|
| Left-click a tab | Switch to that file |
| Middle-click a tab | Close it |
| Right-click a tab | Open the context menu (see below) |
| Drag a tab | Reorder within the same pane, or move it to another pane |

**Tab right-click context menu:**

- Close
- Close others
- Close tabs to the left
- Close tabs to the right
- Close all
- Split right
- Split down
- Copy file path

### Toolbar Buttons

The **Z** button at the far left opens the ZPad menu: New tab, Open file, Recent files, Save, Save as, Search all tabs, Go to line, Compare with file, Appearance, Focus mode, Take the tour, About ZPad and Quit, each with its shortcut.

The **+** button sits right after the last tab. The other toolbar buttons sit between the tabs and the window controls:

| Button | What it does | Keyboard shortcut |
|--------|-------------|-------------------|
| **+** | Open a new untitled tab | `Ctrl+N` |
| **Open** | Browse and open a file from disk | `Ctrl+O` |
| **Recent** | Open the recent files panel | `Ctrl+Shift+O` |
| **Pin Tab** | Pin the active tab as a floating note | `Ctrl+Shift+P` |
| **New Pin** | Create a blank floating pin (not linked to any tab) | — |
| **Compare** | Open a side-by-side file comparison view | — |
| **Appearance** | Open the theme and opacity settings | — |
| **Split ∥** | Split the current pane vertically (side by side) | `Ctrl+\` |
| **Split ═** | Split the current pane horizontally (stacked) | `Ctrl+Shift+\` |
| **× Pane** | Close the active pane (visible when 2+ panes are open) | `Ctrl+Shift+W` |
| **?** | Replay the onboarding tour | `F1` |

On **Windows** and **Linux**, the Minimize, Maximize, and Close window controls appear on the right edge of the tab bar. On **macOS**, they appear in the standard top-left position as a traffic-light cluster.

---

## The Editor

ZPad's editing surface is powered by CodeMirror 6 — the same engine used by many professional developer tools. It is fast, reliable, and handles everything from small notes to log files with millions of lines.

### Basic Editing

Standard editing conventions apply throughout:

- **Undo** with `Ctrl+Z`
- **Copy** `Ctrl+C`, **Cut** `Ctrl+X`, **Paste** `Ctrl+V`
- **Select all** with `Ctrl+A`
- **Home** / **End** to jump to the start or end of the current line
- **Ctrl+Home** / **Ctrl+End** to jump to the very start or end of the file
- **Right-click** the text for Undo, Redo, Cut, Copy, Paste, Delete, Select line and Select all

### Selecting Whole Lines

Click a line number to select that whole line, including its line break, ready to copy, cut or delete. Drag down or up the line numbers to select several lines, and Shift+click to extend the selection to another line. The pointer turns into a right-pointing arrow over that area, as in Windows Notepad.

When line numbers are hidden, the narrow strip just left of the text does the same.

### Multi-Cursor Editing

ZPad supports multiple simultaneous cursors. When more than one cursor is active, every edit — typing, deleting, pasting — applies to all of them at once.

To place an additional cursor at any position, **Alt+Click** at that location. Combine multiple Alt+Clicks to build up as many cursors as you need — useful for editing parallel lines or adding the same text to many places at once.

### Go to Line

Press **Ctrl+G** to open the Go to Line dialog. Type a line number and press **Enter** to jump there instantly. The cursor lands at the beginning of that line. Works on files of any size, including large files in virtual-scroll mode.

You can also click the **Ln X, Col Y** pill in the status bar to open the same dialog.

### Word Wrap

Click **Wrap** in the status bar to toggle word wrap. When word wrap is off, long lines extend horizontally and require horizontal scrolling. When it is on, they wrap to the next visual line automatically.

Word wrap is a global setting — it applies to all tabs the same way.

### Line Numbers

Click **Numbers** in the status bar to toggle line numbers. Three display styles are available from the Appearance panel:

| Style | Description |
|-------|-------------|
| **Hidden** | No line numbers are shown |
| **Numbered** | Absolute numbers — 1, 2, 3 … going from top to bottom |
| **Relative to cursor** | Distance from the cursor line — helpful for keyboard-driven navigation |

### Font Size

| Action | Shortcut |
|--------|----------|
| Increase font size | `Ctrl+=` |
| Decrease font size | `Ctrl+-` |
| Reset to default (14 px) | `Ctrl+0` |
| Decrease via status bar | **A−** button |
| Increase via status bar | **A+** button |

The current size is displayed as a label between the A− and A+ buttons in the status bar (e.g. **"14px"**). Changes apply immediately to all panes.

### Line Operations

| Action | Shortcut |
|--------|----------|
| Move current line up | `Alt+Up` |
| Move current line down | `Alt+Down` |
| Duplicate line below | `Shift+Alt+Down` |
| Delete entire line | `Ctrl+Shift+K` |
| Select entire line | `Ctrl+L` |

These work on the line the cursor is currently on. When multiple cursors are active, the operation applies to each cursor's line simultaneously.

### Bracket Matching & Auto-Close

ZPad's editor automatically highlights the matching bracket, parenthesis, or square bracket whenever the cursor sits next to one. The matching pair is highlighted in the accent colour so you can see the scope at a glance.

Brackets, parentheses, square brackets, and quotes are also **auto-closed** — type an opening `(` and the matching `)` is inserted automatically with the cursor placed inside. Press `Backspace` immediately to remove both if you didn't want them.

### Active Line Highlight

The line the cursor is currently on receives a subtle background highlight so you never lose track of your position in a wall of text.

### Rectangular / Column Selection

Hold **Alt** and click to place an additional cursor at any point in the document. Combine this with vertical movement to select a column of text across multiple lines and edit them all at once — for example, to add a prefix to every line in a list.

---

## File Management

### Opening Files

| Method | How |
|--------|-----|
| File dialog | `Ctrl+O` — native OS open dialog |
| Recent files panel | `Ctrl+Shift+O` — filterable list of recently opened files |
| Drag and drop | Drag one or more files from your OS file manager into the ZPad window |
| Open with | Double-click a file, or right-click it and choose Open with, ZPad. This works whether ZPad is running or not. |
| Command line | Launch ZPad with one or more paths: `zpad notes.txt todo.md` |

The open dialog suggests plain-text types by default — `.txt`, `.md`, `.log`, `.conf`, `.ini`, `.csv`, `.json`, `.yaml`, `.yml`, `.toml`, `.sh`, `.env` — but an **All Files** filter is always available. ZPad will open any plain-text file regardless of extension.

Files larger than **1 MB** automatically open in large-file mode (see [Large File Support](#large-file-support)).

### Recent Files Panel

Press `Ctrl+Shift+O` to open the recent files panel. It shows up to 20 recently opened files with human-friendly relative timestamps — "3 min ago", "2 hours ago", "Yesterday".

- **Type** to filter the list in real time
- **↑ / ↓ arrows** to navigate the filtered list
- **Enter** or **click** to open a file
- **Delete** to remove a file from the recents list

The 10 most recent files also appear in the **system tray menu**, so you can reopen a file without bringing ZPad to the foreground first.

### Saving Files

| Action | Shortcut |
|--------|----------|
| Save | `Ctrl+S` |
| Save As | `Ctrl+Shift+S` |

Both are also in the **Z** menu. For a file that has never been saved (still named Untitled), `Ctrl+S` acts as **Save As** and opens a file dialog to choose a name and location.

The unsaved-changes dot on the tab shrinks away when the file is saved, and **Saved** shows briefly in the status bar.

### Closing a Tab with Unsaved Changes

If you close a tab (or quit ZPad) while a file has unsaved changes, a prompt appears with three choices:

| Choice | What happens |
|--------|-------------|
| **Save** | The file is written to disk, then the tab closes |
| **Don't save** (closing a tab) | The tab closes and its unsaved edits are dropped |
| **Quit without saving** (quitting) | ZPad closes without writing to disk and brings the edits back the next time it opens |
| **Cancel** | Nothing happens; you return to editing |

When you quit with multiple dirty files, the prompt appears for each one in sequence.

### Auto-Save

When **Autosave** is on in the status bar, ZPad automatically saves named files **2 seconds after you stop typing**. Untitled files (those without a path on disk) are not auto-saved but are fully protected by crash recovery.

Click **Autosave** in the status bar to toggle it. The small square before the label fills in when it is on. The setting persists across restarts.

### External File Changes

ZPad watches every open file for changes made by other applications. If a file is modified externally while ZPad has it open, a notification appears within 250 milliseconds. You can:

- **Reload** — replace the editor content with the on-disk version
- **Keep** — keep your local version and ignore the external change
- **Cancel** — dismiss the notification without taking action

If you also have unsaved local edits, ZPad warns you that reloading will discard those edits before you confirm.

### Copying the File Path

Right-click any tab and choose **Copy File Path** to put the full absolute path of that file on the clipboard.

---

## Tabs & Split Panes

### Tab Management

| Action | Shortcut |
|--------|----------|
| New tab | `Ctrl+N` |
| Close active tab | `Ctrl+W` |
| Jump to tab 1 – 9 | `Ctrl+1` through `Ctrl+9` |
| Next tab | `Ctrl+Tab` |

### Split Panes

ZPad supports up to **4 independent editor panes** arranged side-by-side or stacked. Each pane has its own tab strip and maintains its own independent scroll position, cursor, and active tab.

| Action | Shortcut |
|--------|----------|
| Split vertically (side by side) | `Ctrl+\` |
| Split horizontally (top / bottom) | `Ctrl+Shift+\` |
| Close active pane | `Ctrl+Shift+W` |
| Focus pane to the left | `Ctrl+Alt+Left` |
| Focus pane to the right | `Ctrl+Alt+Right` |
| Focus pane above | `Ctrl+Alt+Up` |
| Focus pane below | `Ctrl+Alt+Down` |

The **Split ∥** and **Split ═** buttons in the tab bar do the same thing. Right-clicking any tab also offers **Split Right** and **Split Down** options directly.

**Resizing panes:** Click and drag the divider bar between any two panes to change the split ratio.

**Moving tabs between panes:** Drag a tab from one pane's tab strip to another pane to move that file there.

**Pane tab right-click menu:**

- Close Tab
- Close Other Tabs
- Close Pane
- Split Right / Split Down
- Move to New Pane (Right or Down)
- Copy File Path

At least one pane always exists. The split buttons disable themselves when 4 panes are already open.

---

## Markdown Preview

Click **Preview** in the status bar to open a live side-by-side Markdown preview. The editor stays on the left; the rendered preview appears on the right and updates in real time as you type. The square before **Preview** fills in while it is open. Click it again to close the preview and return to full-width editing.

Markdown preview is **per-buffer** — it is linked to the tab it was opened on, and follows that tab when you switch panes.

### Supported Markdown Syntax

ZPad's Markdown renderer goes well beyond basic CommonMark. Here is the complete list of everything it supports.

---

#### Headings

Six heading levels (H1 through H6). H1 and H2 render with a bottom border rule for visual distinction. Every heading automatically receives an anchor ID that internal links can target.

---

#### Text Formatting

| What you write | What you see |
|----------------|-------------|
| `*italic*` or `_italic_` | *Italic text* |
| `**bold**` or `__bold__` | **Bold text** |
| `***bold italic***` | ***Bold and italic*** |
| `~~strikethrough~~` | ~~Strikethrough~~ |
| `==highlight==` | Highlighted text (mark background) |
| `` `inline code` `` | Monospace code span |
| `H~2~O` | Subscript — H₂O |
| `X^2^` | Superscript — X² |
| `<kbd>Ctrl</kbd>` | Keyboard key badge |

---

#### Lists

- **Unordered lists** — use `-`, `*`, or `+` as the bullet character
- **Ordered lists** — use `1.`, `2.`, `3.` etc.
- **Nested lists** — indent two or four spaces to create a child level under any list item
- **Mixed lists** — unordered items nested inside ordered, and vice versa, with any level of depth

---

#### Task Lists

Write `- [x]` for a completed task and `- [ ]` for a pending task. Nested task items are fully supported. Checkboxes render visually in the preview.

```
- [x] Completed task
- [ ] Pending task
  - [x] Nested completed subtask
  - [ ] Nested pending subtask
```

---

#### Tables

Standard Markdown pipe tables with optional column alignment:

| Alignment | Syntax |
|-----------|--------|
| Left (default) | `:---` |
| Centre | `:---:` |
| Right | `---:` |

Tables render with alternating-row hover highlights for readability.

---

#### Code Blocks

Fenced code blocks with a language tag receive full syntax highlighting. Over **200 languages** are supported, including JavaScript, TypeScript, Python, Bash, JSON, YAML, XML, SQL, Rust, Go, C, C++, Diff, and many more.

Each code block displays:
- A **language label** in the top-right corner
- A **Copy** button — click it to copy the entire block to the clipboard

---

#### Blockquotes

Standard `>` blockquotes work at multiple levels of nesting. A blockquote can contain headings, lists, code blocks, and any other Markdown inside it.

---

#### Math Equations (KaTeX)

Inline and display math are rendered via KaTeX:

| Syntax | Rendered as |
|--------|-------------|
| `$E = mc^2$` | Inline equation within the text flow |
| `$$\int_0^\infty f(x)\,dx$$` | Full-width centred display block |

The full KaTeX library is available: matrices, integrals, summations, fractions, Greek letters, and essentially all standard LaTeX math commands.

---

#### Mermaid Diagrams

Code blocks tagged with the language identifier `mermaid` are rendered as live vector diagrams. Supported diagram types include:

- Flowcharts
- Sequence diagrams
- Class diagrams
- State diagrams
- Gantt charts
- Entity relationship diagrams
- And all other Mermaid diagram types

---

#### Callouts / Alerts

GitHub-flavored alert syntax renders as styled callout boxes, each with a distinct icon and colour:

| Syntax | Callout style |
|--------|--------------|
| `> [!NOTE]` | Blue — informational note |
| `> [!TIP]` | Green — helpful tip |
| `> [!WARNING]` | Yellow — caution |
| `> [!IMPORTANT]` | Purple — critical information |
| `> [!CAUTION]` | Red — danger / destructive warning |

---

#### Footnotes

Write `[^1]` as a reference in the text, and define `[^1]: Your footnote text` anywhere in the document. References render as superscript numbered links; all definitions collect in a "Footnotes" section at the bottom of the preview. Multi-paragraph footnotes are supported.

---

#### Definition Lists

```
Term
:   The definition of the term goes here.
```

Renders as a styled glossary-style definition list with the term emphasised and the definition indented below.

---

#### Emoji

Both native emoji characters and GitHub shortcodes work:

- Native: 😀 🚀 ✅ ❌ 💡 📝
- Shortcodes: `:smile:` `:rocket:` `:white_check_mark:` `:x:` `:bulb:`

---

#### HTML

The preview renders a sanitised subset of HTML embedded in your Markdown:

| HTML element | What it does |
|-------------|-------------|
| `<details>` / `<summary>` | Collapsible sections — click to expand or collapse |
| `<mark>` | Highlighted text |
| `<sub>` / `<sup>` | Subscript and superscript |
| `<kbd>` | Keyboard key badges |
| HTML tables | Alternative to Markdown pipe tables |
| Inline styles on `<div>` and `<span>` | Custom colours, spacing, etc. |

All HTML is sanitised with DOMPurify before rendering — malicious scripts, dangerous attributes, and unsafe elements are stripped automatically.

---

#### YAML Frontmatter

Documents that begin with a YAML block delimited by `---` have their metadata parsed and displayed as a styled header at the top of the preview (not as raw YAML text). Common fields — `title`, `author`, `date`, `tags` — are recognised and laid out cleanly.

---

#### Horizontal Rules

Three or more `---`, `***`, or `___` on a line by themselves render as a full-width horizontal divider.

---

#### Links

| Link type | Syntax |
|-----------|--------|
| Inline link | `[text](https://example.com)` |
| Reference-style link | `[text][ref]` + `[ref]: https://example.com` defined elsewhere |
| Auto-detected URL | Bare `https://` or `http://` addresses become clickable automatically |
| Email link | `<email@example.com>` renders as a `mailto:` link |
| Anchor link | `[Section](#section-id)` scrolls to the heading with that ID |

External links open in your default browser. Internal anchor links scroll the preview smoothly.

---

#### Images

`![alt text](image-url)` renders the image inline. Images are lazy-loaded for performance and scale automatically to fit the preview column width.

---

### Table of Contents

While the preview is open, a **TOC** button appears in the preview header bar. Click it to toggle a collapsible table of contents sidebar built from all the document's headings. Click any entry to scroll the preview to that heading.

### Synchronized Scrolling

The editor and preview scroll positions are linked. Scrolling the editor moves the preview to the corresponding section, and vice versa. This makes navigation easy in long documents — you never lose your place in either pane.

---

## Floating Pins

Pins are **always-on-top floating note windows** that stay visible in front of every other application on your desktop. Keep a checklist visible while you work in your browser, or pin a reference document above your terminal — pins never go behind other windows.

### Creating Pins

| Method | Result |
|--------|--------|
| `Ctrl+Shift+P` | Pin the active editor tab as a floating note. The pin is **linked** to that tab — edits sync both ways. |
| **New Pin** button in the tab bar | Create a blank standalone pin. It is not linked to any editor tab. |

### Linked Pins vs. Standalone Pins

**Linked pins** stay in sync with the editor tab they were created from:
- Editing in the pin updates the editor tab
- Editing in the tab updates the pin
- The tab shows a **lock icon 🔒** instead of the blue unsaved dot
- Clicking the lock icon in the tab bar brings the pin window into focus
- Closing a linked pin returns its buffer to the main editor as a normal tab

**Standalone pins** are independent scratchpads with no connection to any editor tab. They do not affect the main window.

### Pin Behaviour

- Pins float **above all other windows**, including windows from other applications. The on-top button in the note's title bar turns that off and on again. On Linux this works on X11 and on KDE Plasma, GNOME, Pantheon and Cinnamon under Wayland (see Platform Notes).
- Pins are **freely resizable** — drag any edge or corner.
- Pins **remember their position and size** during the current session.
- **Markdown preview** is available inside pins, with a compact layout suited to smaller windows.
- Pins are **session-only** — they close when ZPad closes and do not reopen on the next launch.
- Closing ZPad closes all pin windows.

### Pin Window Appearance

Pin windows use the same glass-morphism appearance as the main window, in the app's theme or one of their own. Each note has its own **Opacity** slider under the settings button in its title bar.

By default the opacity applies to the whole note, text included. Turn on **Keep text solid** below the slider to fade only the background, so the text stays at full strength while you see through the note. New notes use your last choice.

On Linux systems without a compositor, pin windows fall back to a solid background and the opacity controls are hidden.

---

## Mention Links — File References

ZPad lets you embed clickable file references directly in any text document using a simple syntax:

```
[file:/absolute/path/to/file.txt]
[file:~/notes/ideas.md]
[file:../relative/path.txt]
[file:/path/to/file.txt|custom label]
```

Mention links render as interactive **pills** — a small chip showing the filename (or your custom label) and its parent directory. They are visible and clickable right in the editor, without needing to switch to a preview.

### How to Interact with a Mention Link

| Action | What happens |
|--------|-------------|
| **Click** | Open the file in a new tab (or switch to it if already open) |
| **Shift+Click** | Open the file in a horizontal split pane |
| **Alt+Click** | Pin the file as a floating window |
| **Ctrl+Click** | Reveal the file in your OS file manager |
| **Middle-click** | Open in a background tab without switching focus |
| **Right-click** | Open a context menu with all the above options plus "Copy path" |
| **Hover (400 ms)** | Show a preview popover with the first 12 lines of the file, its size, encoding, and last-modified time |

### Broken Links

If the referenced file does not exist, the pill renders with a dashed border and a warning icon. Clicking a broken link shows a **Create file** option — confirm and ZPad creates an empty file at that path and opens it.

### Autocomplete

When you type `[file:` inside a document, an autocomplete dropdown appears immediately. It shows:
- Your recently opened files, ranked by recency
- Directory contents as you type a path (type `/` after a directory name to browse into it)

Keep typing to filter by file name or full path. Press **Enter** or click a suggestion to insert the complete reference. Press **Escape** to dismiss without inserting.

### Path Resolution

- Paths starting with `~/` expand to your home directory
- Relative paths (e.g. `../notes/ideas.md`) resolve from the directory of the file that contains the mention link
- Absolute paths work exactly as written

### Existence Cache

ZPad checks file existence for each mention link with a 30-second cache. Broken-link styling updates automatically when a referenced file is created or deleted — you don't need to reload the document.

---

## Distraction-Free Mode

Press **F11** to enter distraction-free mode. When active:

- The **tab bar** is hidden
- The **status bar** is hidden
- Only the editor panes fill the window

All keyboard shortcuts still work in distraction-free mode — you can open files, save, switch tabs, and use every feature without the UI visible.

Press **F11** again to restore the tab bar and status bar.

---

## Find & Search

### Cross-Tab Search

Press **Ctrl+Shift+F** to open a search panel that searches **every open file simultaneously**.

As you type, results appear instantly. Each match shows:
- The file name (the tab's title)
- The line number where the match was found
- A text preview of the matching line with the match highlighted

| Action | How |
|--------|-----|
| Navigate results | **↑ / ↓** arrow keys |
| Jump to a match | **Enter** or click — ZPad switches to the correct tab and places the cursor on that line |
| Close the search panel | **Escape** |

The panel shows up to **500 total matches** (200 per file) to keep the UI responsive when many files are open.

### In-Editor Find & Replace

Press **Ctrl+F** to open the find & replace panel inside the active editor. The panel shows both the search field and the replace field together — it is a combined find-and-replace, not find-only.

The panel includes three toggle chips:
- **Aa** — case-sensitive search
- **.\*** — regular expression mode
- **ab|** — whole-word matching

Use the **↑ / ↓** buttons to step through matches. **Replace** replaces the current match; **Replace All** replaces every occurrence at once. Close the panel with **Escape**.

### Go to Line

Press **Ctrl+G** (or click the **Ln X, Col Y** pill in the status bar) to open the Go to Line dialog. Type a line number and press **Enter** to jump there.

---

## File Comparison (Diff View)

Click the **Compare** button in the tab bar to open a side-by-side file comparison view.

A dialog asks you to choose a file to compare against the currently active tab. The active tab appears on the **left**; the chosen comparison file appears on the **right**.

**What the colours mean:**
- Lines highlighted in **blue** — added or changed
- Lines highlighted in **red** — removed

### Diff Toolbar Controls

| Control | What it does | Shortcut |
|---------|-------------|---------|
| **← Prev** | Jump to the previous changed block | `Alt+Up` ¹ |
| **Next →** | Jump to the next changed block | `Alt+Down` ¹ |
| **Sync scroll** | Keep both panes scrolled together | — |
| **Only changes** | Collapse unchanged sections so only differences are visible | — |
| **Wrap** | Toggle word wrap in both panes | — |
| **A− / A+** | Decrease / increase font size in the diff view | — |
| **⇄ Swap** | Swap which file is on the left and which is on the right | — |
| **↺ Reload** | Re-read the right-hand file from disk (only available when it is a disk file) | — |

Press **Escape** to close the diff view and return to normal editing.

> ¹ `Alt+Up` and `Alt+Down` may conflict with OS window-snapping shortcuts on Windows and some Linux desktop environments. Use the **← Prev** / **Next →** toolbar buttons as an alternative.

---

## Appearance & Themes

Click the **Appearance** button in the tab bar to open the appearance settings panel. All changes apply instantly — there is no save button and no restart needed.

### Themes

Eight built-in themes change the complete colour palette of the entire app — the tab bar, editor, status bar, preview, dropdowns, and all overlays.

| Theme | Character |
|-------|-----------|
| **Dark Glass** | The default. Graphite background with frosted-glass translucency and a marigold accent, like a highlighter. |
| **Light** | Clean bright background with a ballpoint-blue accent for daytime or well-lit environments. |
| **Midnight** | Pure solid black. No transparency effects whatsoever — maximum contrast, minimal distraction. |
| **Warm** | Amber and brown tones for a cosy, warm-light feel during long writing sessions. |
| **Ocean** | Deep teal and blue palette reminiscent of deep water. |
| **Forest** | Muted greens with an earthy, natural character. |
| **Nord** | The classic Arctic blue Nord colour scheme. |
| **Rose** | Dusty rose and mauve tones for a softer dark theme. |

Every theme keeps its secondary text (tab names, toolbar buttons, line numbers, hints, the status bar) at a contrast of at least 4.5:1 against its background, and its main text at 10:1 or more.

### Background Opacity

A slider controls the transparency of editor panels, from **15% to 100%**:

- At **100%** the panels are fully opaque and nothing shows through
- At lower values the glass effect strengthens and your wallpaper becomes partially visible behind the UI
- The **Midnight** theme disables this slider — it is always fully opaque by design

### Editor Font

| Choice | Description |
|--------|-------------|
| **Hyperlegible Mono** | The default. Atkinson Hyperlegible Mono, designed so that 0 and O, 1, l and I look clearly different. |
| **System mono** | Your system's monospace font (Cascadia Mono or Consolas on Windows, SF Mono on macOS, your distribution's mono font on Linux). |
| **Sans** | Atkinson Hyperlegible Next, a proportional font for prose. |

The menus and dialogs use Atkinson Hyperlegible Next. Both fonts ship with ZPad, so nothing is downloaded.

### Line Number Style

Three display styles for line numbers are available:

| Style | Description |
|-------|-------------|
| **Hidden** | No line numbers are shown |
| **Numbered** | Absolute numbers — 1, 2, 3 … counted from the top of the file |
| **Relative to cursor** | Distance from the cursor's current line — useful for keyboard-driven editing styles |

### Accessibility

ZPad honours your operating system's accessibility settings automatically:

- **Reduce Transparency** — when active, all backdrop-blur effects are disabled and panels use near-opaque solid backgrounds
- **Prefer Reduced Motion** — when active, the menu and dialog entrances, the sliding tab indicator, the tour spotlight and the other UI motion are skipped entirely
- **Focus indicators** — keyboard-navigation outlines use the theme's accent colour at 2 px for clear visibility

---

## Status Bar Reference

The status bar runs along the bottom edge of the window. It always displays information about the active buffer and provides quick-access toggles. The bar scrolls horizontally if the window is too narrow to show everything at once.

### Left Section — File Information

| Pill | What it shows | Clickable? |
|------|--------------|-----------|
| **Ln X, Col Y** | Current cursor line and column | Yes — opens the Go to Line dialog |
| **X lines** | Total number of lines in the file | No |
| **X words** | Word count | No |
| **X chars** | Character count | No |
| **Saved** | Shows for a moment after you save | No |

### Right Section — Controls & Toggles

| Pill / Control | What it does |
|----------------|-------------|
| **A−** | Decrease font size |
| **XXpx** | Current font size (e.g. "14px") — informational |
| **A+** | Increase font size |
| **Spaces: X** *(picker)* | Indent width: 2, 4 or 8 spaces |
| **Wrap** | Toggles word wrap |
| **Numbers** | Toggles line number visibility |
| **Preview** | Toggles the Markdown preview for this tab |
| **Autosave** | Toggles auto-save |
| **LF / CRLF / CR** *(picker)* | Change the line ending format for this file |
| **UTF-8** *(or other, picker)* | Change the character encoding for this file |

A filled square before a toggle's label means it is on.

---

## Keyboard Shortcuts

### File & Tab Management

| Action | Shortcut |
|--------|----------|
| New tab | `Ctrl+N` |
| Close active tab | `Ctrl+W` |
| Open file | `Ctrl+O` |
| Recent files panel | `Ctrl+Shift+O` |
| Save | `Ctrl+S` |
| Save As | `Ctrl+Shift+S` |
| Quit | `Ctrl+Q` |
| Switch to tab 1 – 9 | `Ctrl+1` through `Ctrl+9` |
| Next tab | `Ctrl+Tab` |

### Editor

| Action | Shortcut |
|--------|----------|
| Go to line | `Ctrl+G` |
| Toggle distraction-free mode | `F11` |
| Increase font size | `Ctrl+=` |
| Decrease font size | `Ctrl+-` |
| Reset font size to default | `Ctrl+0` |
| Find & Replace (combined panel) | `Ctrl+F` |
| Move line up | `Alt+Up` |
| Move line down | `Alt+Down` |
| Duplicate line below | `Shift+Alt+Down` |
| Delete entire line | `Ctrl+Shift+K` |
| Select entire line | `Ctrl+L` |
| Undo | `Ctrl+Z` |
| Select all | `Ctrl+A` |

### Search & Compare

| Action | Shortcut |
|--------|----------|
| Cross-tab search (all open files) | `Ctrl+Shift+F` |
| Prev / Next change in diff view | toolbar **← Prev** / **Next →** buttons ² |
| Close diff view / close modal | `Escape` |

### Split Panes

| Action | Shortcut |
|--------|----------|
| Split vertically (side by side) | `Ctrl+\` |
| Split horizontally (top / bottom) | `Ctrl+Shift+\` |
| Close active pane | `Ctrl+Shift+W` |
| Focus pane to the left | `Ctrl+Alt+Left` |
| Focus pane to the right | `Ctrl+Alt+Right` |
| Focus pane above | `Ctrl+Alt+Up` |
| Focus pane below | `Ctrl+Alt+Down` |

### Pins & Tour

| Action | Shortcut |
|--------|----------|
| Pin the active tab as a floating note | `Ctrl+Shift+P` |
| Replay the onboarding tour | `F1` |

> ² `Alt+Up` / `Alt+Down` in the diff view may be captured by OS window-snapping on Windows and some Linux environments. Use the toolbar buttons instead.

### System (Global Hotkeys — Work from Any App)

| Action | Shortcut |
|--------|----------|
| Bring ZPad to the front | `Ctrl+Shift+Space` |
| Bring ZPad to the front (fallback, CJK input methods) | `Ctrl+Shift+.` |

Global hotkeys function even when ZPad is minimised or behind other windows.

---

## Encoding & Line Endings

ZPad detects and preserves the encoding and line-ending style of every file automatically. No configuration is needed for everyday files — just open, edit, and save.

### Character Encodings

ZPad reads and writes files in **40+ character encodings**:

**Unicode**
- UTF-8 (with or without BOM)
- UTF-16 LE (with BOM)
- UTF-16 BE (with BOM)

**Western European**
- Windows-1252, ISO-8859-1, ISO-8859-15, Macintosh

**Central European**
- Windows-1250, ISO-8859-2

**Cyrillic**
- Windows-1251, ISO-8859-5, KOI8-R, KOI8-U, Mac Cyrillic

**Greek**
- Windows-1253, ISO-8859-7

**Turkish**
- Windows-1254, ISO-8859-3

**Hebrew**
- Windows-1255, ISO-8859-8

**Arabic**
- Windows-1256, ISO-8859-6

**Baltic**
- Windows-1257, ISO-8859-4, ISO-8859-13

**Vietnamese**
- Windows-1258

**Nordic / Celtic / Romanian**
- ISO-8859-10, ISO-8859-14, ISO-8859-16

**Japanese**
- Shift_JIS, EUC-JP, ISO-2022-JP

**Korean**
- EUC-KR

**Chinese**
- GBK, GB18030, Big5

The current encoding is shown as a clickable pill in the status bar. Click it to open a dropdown and select a different encoding. The re-encoding is applied when you next save the file with `Ctrl+S`.

### Byte Order Mark (BOM)

ZPad detects BOM automatically when opening a file. When a BOM is present, the status bar pill shows it alongside the encoding name — for example **"UTF-8 BOM"**. The BOM is preserved on save unless you explicitly change the encoding to one that does not use one.

### Line Endings

Three line-ending styles are supported:

| Style | Common on | Description |
|-------|-----------|-------------|
| **LF** | Linux, macOS, modern Git | `\n` — one character per line break |
| **CRLF** | Windows | `\r\n` — two characters per line break |
| **CR** | Legacy Mac (pre-OS X) | `\r` — one character per line break |

ZPad detects the predominant style from the first 64 KB of the file and displays it in the status bar. Click the **LF / CRLF / CR** dropdown to change the format — the conversion is applied on the next save.

---

## Auto-Save & Crash Recovery

ZPad uses two independent layers to protect your work: explicit auto-save for named files, and a silent shadow-file system that runs continuously for everything.

### Auto-Save

When **Autosave** is on in the status bar, ZPad saves named files to disk automatically **2 seconds after you stop typing**. Untitled (never-saved) files are not written to disk by auto-save — they are protected by crash recovery instead.

Toggle auto-save by clicking the **Auto** pill. A blue **●** dot appears next to "Auto" when it is enabled. The setting persists across restarts.

### Shadow Files — Crash Recovery

Regardless of the auto-save setting, ZPad writes a **shadow copy** of every open buffer to disk every **150 milliseconds**. Shadow files are stored in a private directory managed by ZPad:

| Platform | Shadow file location |
|----------|---------------------|
| Linux / macOS | `~/.local/share/zpad/shadows/` |
| Windows | `%APPDATA%\Local\zpad\shadows\` |

If ZPad closes unexpectedly — a crash, a force-kill, a power cut, or closing a terminal session that launched ZPad — the next time you open the app it scans this directory and offers to restore any unsaved content.

Recovered buffers appear as **"Recovered: filename"** tabs, clearly labelled so you know their origin. After reviewing, you can:
- **Save** the tab to a permanent location on disk
- **Discard** the shadow to remove the recovery file and close the tab

**What crash recovery covers:**
- All unsaved edits to named files (changes not yet written to disk, or written since the last save)
- All content in Untitled buffers (files that were never saved)
- Content from tabs that were linked to floating pins

**What crash recovery does not cover:**
- Files larger than 5 MB are excluded from shadow-writing to prevent performance issues
- Content that was already saved to disk is already safe — recovery is only for the delta between the last save and the crash

### Session Restore

ZPad also saves a list of your open named files on exit and reopens them automatically at the next launch. The last active tab is re-selected. Untitled buffers are not part of session restore but are covered by crash recovery.

If a file from last time was moved, renamed or deleted, ZPad skips it and says which one in a short note, instead of showing an error. A file you opened ZPad with (double-click or Open with) opens after the session and becomes the active tab.

---

## Large File Support

ZPad is designed to open very large text files without freezing or consuming excessive memory.

| File size | Behaviour |
|-----------|-----------|
| Under 1 MB | Normal editing — the full file is loaded into memory |
| 1 MB – 512 MB | Large-file mode — content loaded in chunks with virtual scrolling |
| Over 512 MB | Rejected at open time with an error message |

### What Large-File Mode Means

- Content is divided into **chunks** and loaded on demand. Only the visible portion of the file is held in memory at any time.
- The editor uses **virtual scrolling** — only the lines currently on screen are rendered. Scrolling through a file with millions of lines stays smooth.
- A **sparse line index** is built when the file first opens, enabling instant jumps to any line number via `Ctrl+G`, regardless of how large the file is.
- Lines longer than **10,000 characters** are truncated in the display. A **"Load more"** button appears at the end of the truncated line to fetch the next portion on demand.
- Large files open in **read-only** mode. Editing a file with hundreds of millions of characters is not practical in a single-editor workflow.

---

## System Integration

### System Tray

ZPad keeps a tray icon running so you can access it quickly from the taskbar or menu bar, even when the main window is hidden.

| Action | What happens |
|--------|-------------|
| **Left-click the icon** | Show and focus the main window (Windows and macOS). On Linux, tray icons don't report clicks, so the icon opens the menu instead. |
| **Open ZPad** (menu item) | Show and focus the main window |
| **New Tab** (menu item) | Show the window and open a new untitled tab |
| **Recent Files** (submenu) | Up to 10 recently opened files — click any to open it |
| **Quit ZPad** (menu item) | Close the application entirely |

> **Linux note:** On GNOME Wayland without the AppIndicator extension, tray icons are not natively supported and the ZPad icon will be invisible. ZPad shows a one-time notification on first run if this is detected. Install `gnome-shell-extension-appindicator` and enable it in GNOME Extensions to restore the tray icon.

### Global Hotkey

A global hotkey brings ZPad to the front from any application, even when it is minimised or hidden behind other windows:

| Platform | Primary hotkey | Fallback |
|----------|---------------|---------|
| Windows | `Ctrl+Shift+Space` | `Ctrl+Shift+.` |
| macOS | `Cmd+Shift+Space` | — |
| Linux | `Ctrl+Shift+Space` | `Ctrl+Shift+.` (use this if your input method captures the primary) |

On Wayland, where applications cannot forcibly steal focus, ZPad instead flashes its taskbar entry to signal that it needs attention.

### Single Instance

ZPad enforces a **single running instance**. Opening a second copy while ZPad is already running causes:
- The existing window to come to the front and gain focus
- If the second launch included file paths, those files open in the existing window and the last one becomes the active tab. Relative paths are resolved against the folder the second launch started in.
- The second process exits immediately without opening a new window

This prevents accidentally having two separate ZPad sessions with duplicate copies of the same files.

### Window State Persistence

ZPad remembers the main window's position and size across restarts. If the saved position would place the window off-screen after a monitor configuration change (a monitor unplugged, DPI changed, screen resolution reduced), ZPad automatically re-centres the window at startup instead.

### Command-Line Usage

ZPad accepts one or more file paths as command-line arguments:

```
zpad /path/to/file.txt notes.md
```

If ZPad is already running, the files open in the existing window. If not, ZPad starts, restores your last session and opens these files on top of it. `file://` URLs work too, and on macOS files opened from Finder go the same way. Directories and paths that don't exist are skipped. Files over 1 MB open in large-file mode, and files over 512 MB are refused with a message.

---

## Platform Notes

### Linux

- **Wayland:** Full support. Transparent pin windows always work. System tray requires AppIndicator support (see above). The global hotkey falls back to `Ctrl+Shift+.` if `Ctrl+Shift+Space` is captured by an IME.
- **Notes that stay on top under Wayland:** Wayland gives apps no standard way to keep a window on top, so ZPad handles it per desktop. On KDE Plasma it asks KWin directly and ZPad stays a native Wayland app. On GNOME, Pantheon and Cinnamon ZPad runs through XWayland, which these desktops keep on top, and falls back to native Wayland if XWayland is missing. Set `ZPAD_NATIVE_WAYLAND=1` to always run natively there. Notes then can't stay on top by themselves, but GNOME's window menu (Alt+Space, Always on Top) still works. A `GDK_BACKEND` you set yourself is always respected. On tiling compositors such as Hyprland or sway, use the compositor's own float or pin rules.
- **X11 with a compositor:** Full support. Transparent windows work correctly on GNOME, KDE Plasma, Cinnamon, XFWM4, and any X11 setup running Compton or Picom.
- **X11 without a compositor:** The main window and pin windows use solid backgrounds, because transparent rendering without a compositor produces visual garbage on raw X11. The Window opacity setting is hidden there. Set the environment variable `ZPAD_FORCE_TRANSPARENT=1` to override compositor detection if you know your system supports transparency.
- **Resizing:** Grab any edge or corner of the window. The grab area is 7 pixels wide on the edges and 14 by 14 on the corners, inside the window. It is turned off while the window is maximized.
- **Opening files:** The .deb and .rpm desktop entries pass the files you open (`Exec=zpad %F`), so Open with and double-click work, also for several files at once.

### macOS

Full feature support on Apple Silicon and Intel. Native transparency, the global hotkey, and the menu-bar tray icon all work as expected.

- **Window controls:** the standard close, minimize and zoom buttons sit at the top left of the tab bar, and the window resizes from its edges like any Mac window.
- **Menu bar:** ZPad, Edit, View and Window menus. Quit ZPad (⌘Q) asks about unsaved files first, like the close button. There is no Close Window item, so ⌘W closes the current tab.
- **Shortcuts:** shown with Mac symbols (⌘, ⌥, ⇧). Option+Z toggles word wrap.
- **Opening files:** files opened from Finder (double-click or Open With) open in ZPad, whether it was running or not.

### Windows

Full feature support. Window controls (Minimize, Maximize, Close) are rendered by ZPad inside the tab bar area and match the active theme, rather than using the native Windows title bar. Maximize turns into Restore while the window is maximized, and the window resizes from a 7 pixel band along every edge.

---

## Settings Overview

All ZPad preferences are stored in a SQLite database in your user data directory. You never need to edit this file directly — everything is accessible through the UI. For reference:

| Setting | Where to change it | Options |
|---------|-------------------|---------|
| **Theme** | Appearance panel | Dark Glass, Light, Midnight, Warm, Ocean, Forest, Nord, Rose |
| **Background opacity** | Appearance panel | 15% – 100% (disabled for Midnight) |
| **Line number style** | Appearance panel | Hidden, Classic, Relative |
| **Word wrap** | Status bar "Wrap" pill | On / Off |
| **Line numbers visible** | Status bar "Ln#" pill | On / Off |
| **Font size** | Status bar A+ / A− or `Ctrl+=` / `Ctrl+-` | 8 px – 32 px |
| **Auto-save** | Status bar "Auto" pill | On / Off |
| **Tab / indent size** | Displayed in status bar (informational, default 4) | Read-only display |
| **File encoding** | Status bar encoding dropdown | UTF-8, UTF-16, Windows-1252, and 37+ more |
| **Line ending format** | Status bar LF / CRLF / CR dropdown | LF, CRLF, CR |

All settings take effect immediately. There is no save button and no restart required.

**Database file location:**

| Platform | Path |
|----------|------|
| Linux / macOS | `~/.local/share/zpad/zpad.db` |
| Windows | `%APPDATA%\Local\zpad\zpad.db` |

---

## How ZPad Compares

| | ZPad | Notepad++ | Obsidian | VS Code | Windows Notepad |
|---|:---:|:---:|:---:|:---:|:---:|
| Windows | ✓ | ✓ | ✓ | ✓ | ✓ |
| macOS | ✓ | ✗ | ✓ | ✓ | ✗ |
| Linux | ✓ | ✗ | ✓ | ✓ | ✗ |
| Native (not Electron) | ✓ | ✓ | ✗ | ✗ | ✓ |
| Installer size | ~5–7 MB | ~5 MB | ~95 MB | ~100 MB | Inbox |
| Auto-save + crash recovery | ✓ | Partial | Partial | Partial | ✗ |
| Session restore | ✓ | ✓ | ✓ | ✓ | ✗ |
| Split-screen panes | ✓ | ✓ | ✓ | ✓ | ✗ |
| Live Markdown preview | ✓ | ✗ | ✓ | Extension | ✗ |
| Math (KaTeX) in preview | ✓ | ✗ | ✓ | Extension | ✗ |
| Mermaid diagrams in preview | ✓ | ✗ | ✓ | Extension | ✗ |
| System tray + global hotkey | ✓ | ✗ | ✗ | ✗ | ✗ |
| Floating overlay notes | ✓ | ✗ | ✗ | ✗ | ✗ |
| Clickable file mention links | ✓ | ✗ | ✓ (wikilinks) | ✗ | ✗ |
| Distraction-free mode | ✓ | ✓ | ✓ | ✓ | ✗ |
| 40+ file encodings | ✓ | ✓ | ✗ | Partial | ✗ |
| Large file support (512 MB) | ✓ | ✓ | ✗ | Partial | ✗ |
| No account required | ✓ | ✓ | ✓ | ✓ | ✓ |
| No telemetry | ✓ | ✓ | ✗ | ✗ | ✗ |
| Open source (GPL) | ✓ | ✓ | ✗ | Partial | ✗ |

---

## FAQ & Troubleshooting

### The tray icon doesn't appear on Linux

On GNOME Wayland without the AppIndicator extension, system tray icons are not supported at the OS level. Install `gnome-shell-extension-appindicator` from GNOME Extensions, enable it, and log out and back in. The ZPad tray icon will appear on the next launch.

### Pin windows appear solid / not transparent on Linux

ZPad detected that your system does not have an active compositor. Start a compositor such as Picom or Compton, or switch to a desktop environment that includes compositing (GNOME, KDE Plasma, Cinnamon). Alternatively, launch ZPad with the environment variable `ZPAD_FORCE_TRANSPARENT=1` to force transparent rendering regardless of detection.

### The global hotkey doesn't respond

On Linux with CJK input methods such as IBus or Fcitx, `Ctrl+Shift+Space` is often intercepted by the input method before ZPad can receive it. Switch to the fallback hotkey `Ctrl+Shift+.` — both are registered at the same time, so the fallback is always available.

### A file from a previous session didn't reopen

Session restore only reopens **named files** — those with a known path on disk. Untitled (never-saved) buffers are covered by crash recovery and appear as "Recovered" tabs instead. If a file was moved, renamed, or deleted between sessions, ZPad silently skips it.

### How do I recover unsaved work after a crash?

The next time you open ZPad after an unexpected close, a recovery prompt appears for each buffer that had unsaved changes. Review the recovered content, then use `Ctrl+S` to save it somewhere permanent.

If you missed the recovery prompt, the raw shadow files still exist on disk:
- **Linux / macOS:** `~/.local/share/zpad/shadows/`
- **Windows:** `%APPDATA%\Local\zpad\shadows\`

Each `.zpad` file in that folder contains your buffer's content after a short metadata header. Open the file in any text editor and look past the first `---ZPAD_SHADOW---` separator line — everything after that separator is your text.

### The Markdown preview doesn't show anything

Markdown preview renders whatever is in the active buffer. If the buffer is empty or contains only plain text with no Markdown formatting, the preview will reflect that accurately (usually just blank or plain paragraphs). Open the **Markdown Showcase** tab (via **?** → tour → finish step, or **F1**) to see a fully rendered example.

### Word count seems off

The word count counts whitespace-separated tokens. For writing systems that do not use spaces between words — Chinese, Japanese, Thai — the count will reflect token or character count rather than linguistic word count.

### How do I change the encoding of a file I'm editing?

Click the encoding pill in the status bar (e.g. **UTF-8**) to open a dropdown showing all 40+ supported encodings. Select the target encoding. The conversion is applied the next time you save the file with `Ctrl+S`.

### Can I have a different theme per window?

No — the theme is a global setting that applies uniformly to the main window, all panes, and all floating pin windows.

### Can I open files larger than 512 MB?

ZPad's hard upper limit is 512 MB. Files above this size are rejected at open time. For very large binary logs or data files, a dedicated log viewer or hex editor is a better fit.

### Does ZPad have syntax highlighting for code?

ZPad does not have language-aware syntax highlighting in the editor itself — it is a plain-text and Markdown editor, not an IDE. The Markdown **preview** does render fenced code blocks with syntax highlighting for 200+ languages, but the raw text-editing view is always plain.

### How do I replay the onboarding tour?

Click the **?** button at the far right of the tab bar, or press **F1** at any time. The tour starts from the beginning immediately and does not affect your open files.

### I skipped the onboarding tour on first launch — will it reappear?

No. Skipping or completing the tour sets a persistent flag so it never interrupts you again on startup. Use the **?** button or **F1** to replay it whenever you want — there is no limit on replays.

### Does ZPad send any data anywhere?

No. ZPad has no telemetry, no analytics, no update-check pings, and no cloud connectivity of any kind. Your files and settings never leave your machine.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | [Tauri v2](https://tauri.app) (Rust) |
| Frontend | React 19 + TypeScript 5 |
| Editor engine | [CodeMirror 6](https://codemirror.net) |
| UI styling | Tailwind CSS v4 + custom glass design system |
| Motion | [GSAP 3](https://gsap.com) |
| Fonts | [Atkinson Hyperlegible Next and Mono](https://www.brailleinstitute.org/freefont/) (SIL Open Font License), bundled |
| State management | [Zustand 5](https://zustand-demo.pmnd.rs) |
| Local database | SQLite — settings, recents, shadow state |
| Markdown parser | marked 18 + marked-alert, marked-footnote, marked-katex-extension, marked-emoji |
| Math rendering | [KaTeX 0.17](https://katex.org) |
| Diagram rendering | [Mermaid 11](https://mermaid.js.org) |
| Code highlighting | [highlight.js 11](https://highlightjs.org) |
| HTML sanitisation | [DOMPurify 3](https://github.com/cure53/DOMPurify) |
| File watching | `notify` v8 (Rust) with 250 ms debouncer |
| Build tool | [Vite 7](https://vite.dev) |

No cloud. No telemetry. No accounts. Your data stays on your disk.

---

## Licence

ZPad is free and open-source software released under the **GNU General Public License v3.0 (GPL-3.0)**.

You are free to use, study, modify, and distribute ZPad under the terms of that licence. See the [`LICENSE`](LICENSE) file for the full text.

---

*Built with [Tauri](https://tauri.app) · [CodeMirror 6](https://codemirror.net) · [React 19](https://react.dev)*

---

## Credits

| | |
|---|---|
| **[TheHolyOneZ](https://github.com/TheHolyOneZ)** | Built the entire application — architecture, Rust backend, UI, design system, and everything in between |
| **[Claude](https://claude.ai)** (Anthropic) | Authored this README |
