# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Photoshop ExtendScript (`relinkPSDSmartObjects.jsx`) that lists every layer in the active document, surfaces Linked Smart Objects (including missing ones), and can recursively scan a folder to relink them by filename. Single-file script, no build, no tests.

## Run

- Ad hoc: Photoshop → File → Scripts → Browse… → pick `relinkPSDSmartObjects.jsx`.
- Installed: copy into `/Applications/Adobe Photoshop <version>/Presets/Scripts/` (macOS) or the equivalent Windows path, then File → Scripts → relinkPSDSmartObjects.

The script requires an open document; it shows an alert and exits otherwise.

## Architecture

One IIFE that:
1. Walks all layers via Photoshop's Action Manager (`executeActionGet` with `stringIDToTypeID`/`charIDToTypeID`), recursing into groups, building a flat table of `{ fullPath, type, isSO, isLinked, linkPath, linkMissing, fileName }`.
2. Renders a ScriptUI palette with a filterable table and buttons: "Show only missing links", "Find Missing Links…", "Save CSV…", "Refresh".
3. "Find Missing Links…" prompts for a folder, recursively indexes files by filename, and for each missing Linked Smart Object attempts a filename match: single match → auto-relink; multiple matches → prompts user; none → counted as skipped. Photoshop dialogs are suppressed (`DialogModes.NO`) during batch relink.

Embedded Smart Objects are listed but cannot be relinked — only `isLinked` SOs are eligible.

## ExtendScript dialect

ExtendScript is ES3-ish (no `let`/`const`, arrow fns, `Array.prototype.includes`, template literals, etc.); keep edits in the same dialect or Photoshop will throw at parse time. The README mentions an `Error 25: Expected: )` regression caused by an extra line near the relink function — be cautious when editing around that area.

## Assets

- `relinkPSDSmartObjects.jsx` — the script.
- `README.md` — user-facing install / usage docs.
- `images/` — `icon.jpeg` plus a UI screenshot, intended for README embeds.
- `relinkPSDSmartObjects.zip` — old distribution snapshot from the previous home (excluded from git via `.gitignore`).
