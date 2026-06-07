# relinkPSDSmartObjects



A Photoshop (ExtendScript/JSX) panel-style script to:

- List all layers (including groups), with type and full path in the document
- Show Linked Smart Object paths and whether they're missing
- Filter to only show missing links
- Save the report as CSV
- Recursively search a chosen folder for missing linked Smart Objects by filename and relink them

Tested on recent Photoshop versions that still support ExtendScript/JSX. Behaviour can differ slightly between versions.

## File

- `relinkPSDSmartObjects.jsx` – the script file

## Install

Option A (run ad‑hoc):

1. Open Photoshop
2. File > Scripts > Browse…
3. Select `relinkPSDSmartObjects.jsx`

Option B (install in Scripts folder):

1. Copy the JSX into your Photoshop Scripts directory:
	- macOS: `/Applications/Adobe Photoshop [version]/Presets/Scripts/`
	- Windows: `C:\Program Files\Adobe\Adobe Photoshop [version]\Presets\Scripts\`
2. Restart Photoshop
3. Run from File > Scripts > relinkPSDSmartObjects

## Use

1. Open a PSD
2. Run the script
3. The window shows a table with columns:
	- Layer (Full Path)
	- Type
	- Smart Object
	- Link Path
4. Use “Show only missing links” to filter rows
5. Click “Find Missing Links…” to choose a folder to search recursively:
	- The script indexes files by filename
	- For each missing Linked SO, it tries to match by the expected filename
	- If only one match is found, it relinks automatically
	- If multiple matches are found, you’ll be asked to choose
6. Click “Save CSV…” to export the table
7. Click “Refresh” after relinking to re-scan and update the table

## Notes

- Only Linked Smart Objects are relinked. Embedded Smart Objects are listed but cannot be relinked.
- Matching is filename-based. If your missing link used `image.png`, the script looks for any `image.png` in the chosen folder tree.
- The script suppresses Photoshop dialogs during batch relink to avoid interruptions.

## Troubleshooting

- Error: `Error 25: Expected: )` – Fixed in this repo by removing a stray line near the relink function. Make sure you’re using the latest `relinkPSDSmartObjects.jsx` from this repository.
- If relinking seems to do nothing, ensure the layer is a Linked Smart Object and is actually missing (shows “(missing)” in the Smart Object column).
- If no matches are found, verify the expected filename. You can see it in the “Link Path” column or hover the layer in Photoshop’s Layers panel for more info.
- If multiple files share the same name, you’ll be prompted to choose. If you skip, it will be counted as “Skipped (multiple/no choice)”.

## License

MIT

## Credits
Written by Ben Sutherland (and VS Code using Github Copilot and ChatCGPT5)