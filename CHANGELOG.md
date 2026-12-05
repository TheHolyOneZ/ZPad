# Changelog

## 0.1.1

Fixes from the first round of issues, and a reworked look for the whole app.

- Opening a file with ZPad (double-click, Open with, or a path on the command line) now opens it when ZPad was not running too. Before, only a second launch passed the file on, so a fresh start ignored it and showed the old session instead. (#3)
- A file from the last session that was deleted or moved no longer shows a "Couldn't open file" error with an os error code. ZPad skips it and names it in a short note. (#3)
- Files over 50 MB opened with ZPad were ignored without a word. They now open in large-file mode like any other big file. (#3)
- Click a line number to select the whole line, drag over the numbers to select several, Shift+click to extend. The pointer turns into the right-pointing arrow Windows Notepad uses. With line numbers hidden, the strip left of the text does the same. (#2)
- All eight themes are easier to read. Tab names, toolbar buttons, line numbers, the hints in an empty tab and the status bar were as faint as 1.8 to 1 in some themes and now reach at least 4.5 to 1. (#1)
- New fonts: Atkinson Hyperlegible in menus and dialogs, Atkinson Hyperlegible Mono in the editor. Appearance, Editor font switches the editor to your system's mono font or a sans font. Both ship with ZPad.
- Dark Glass has a marigold accent and Light a ballpoint blue. The Light theme no longer has invisible hover states, white scrollbars, dark native controls or unreadable code colours in the Markdown preview.
- The Z button opens a menu with Save, Save as and everything else, each with its shortcut. There was no Save button anywhere before.
- Right-click the text for Undo, Redo, Cut, Copy, Paste, Delete, Select line and Select all. Right-click used to do nothing.
- Saving no longer pops up a toast. The unsaved dot on the tab shrinks away and Saved shows for a moment in the status bar.
- Closing a tab with unsaved edits now offers Don't save instead of Keep unsaved, which wrongly suggested the edits were kept. Quitting offers Quit without saving and keeps the edits for next time, as before.
- Small animations where they show what changed: the line under the active tab slides along, menus and dialogs ease in, toasts slide in and the others move up when one goes, and the tour spotlight glides between steps. They are off when your system asks for reduced motion.
- Status bar: plain labels (Wrap, Numbers, Preview, Autosave) instead of MD, Ln# and Auto. The indent width can be changed there now, and the Plain Text label that did nothing is gone.
- Menus and dialogs work from the keyboard: arrow keys, Home, End and Escape in every menu, and the main button has focus when a dialog opens. Menus opened near the edge of the window stay on screen.
- The tour named a shortcut that does not exist (Ctrl+T) and now has a Back button. About reads the version from the app instead of showing a fixed number.
- The cursor position in the status bar stopped updating for tabs opened in the background, the word count re-read the whole file on every key press, and the right-click menu of a split pane showed empty separators. All fixed.
- The floating note window has readable labels and buttons, and the button that sends a note back to a tab no longer uses a lock icon.
- Split panes: the shortcut hints of an empty tab used to be drawn at full size in every pane, spilling over the tab strip and the first line and getting cut off at the bottom. They now show only in the active pane and only as many as fit below the first line, down to a one-line note or nothing in a very small pane.
- Small windows: the title bar pushed the close button off the edge and squeezed the tabs to nothing, and the status bar text ran into itself. Less used toolbar buttons and status items now step aside as the window gets narrower, and everything they did is in the Z menu.
- Resizing the window on Windows and Linux no longer needs a pixel-perfect aim. Every edge has a 7 pixel grab band and every corner 14 by 14, the floating notes too. It is off while the window is maximized, and scrollbars moved in a little so the edge never takes them.
- macOS: the window had no close, minimize or zoom buttons. It now has the standard ones at the top left. ⌘W closes the current tab instead of doing nothing, Quit ZPad (⌘Q) asks about unsaved files first, Option+Z toggles word wrap, and shortcuts are shown with Mac symbols.
- Floating notes: new Keep text solid switch under the opacity slider. It fades only the note's background, so the text stays at full strength. New notes use your last choice. The opacity controls are hidden where the desktop can't show see-through windows.
- Floating notes stay on top on Linux under Wayland now. The on-top button did nothing there, because Wayland has no standard way to ask for it. On KDE Plasma ZPad asks KWin directly, and on GNOME, Pantheon and Cinnamon it runs through XWayland, which keeps notes on top. X11, Windows and macOS already worked. A note set to not stay on top also no longer flips back on for a moment when it opens.
- Windows: the Maximize button turns into Restore while the window is maximized.
- Linux: on a desktop without a compositor the main window now really gets a solid background (the setting could arrive too late before), and the Window opacity slider is hidden there. The .deb and .rpm open every file you pass them and list ZPad under Utilities.
- Version 0.1.1.
