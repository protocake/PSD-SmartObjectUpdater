/**
 * Layer Log + Linked Smart Object Paths + Finder/Relinker
 * - Lists every layer & type (recurses groups)
 * - Shows linked Smart Object last-known path and "(missing)"
 * - NEW: "Find Missing Links…" button to select a folder and recursively search
 *        for files that match missing linked SOs by filename, then relink.
 */

(function () {
    if (!app.documents.length) {
        alert("Open a document first.");
        return;
    }

    var doc = app.activeDocument;

    // ---------- Utilities ----------
    function s2t(s) { return stringIDToTypeID(s); }
    function c2t(s) { return charIDToTypeID(s); }

    function getLayerDescriptorById(layerId) {
        var ref = new ActionReference();
        ref.putIdentifier(c2t('Lyr '), layerId);
        return executeActionGet(ref);
    }

    function selectLayerById(id) {
        var ref = new ActionReference();
        ref.putIdentifier(c2t('Lyr '), id);
        var desc = new ActionDescriptor();
        desc.putReference(c2t('null'), ref);
        executeAction(c2t('slct'), desc, DialogModes.NO);
    }

    function getSmartObjectInfoById(layerId) {
        var info = {
            isSO: false,
            isLinked: false,
            linkPath: "",
            linkMissing: false,
            fileName: "" // expected filename (if known)
        };
        try {
            var desc = getLayerDescriptorById(layerId);
            if (desc.hasKey(s2t('smartObject'))) {
                info.isSO = true;
                var so = desc.getObjectValue(s2t('smartObject'));

                // Try get stored path
                if (so.hasKey(s2t('link'))) {
                    try {
                        var p = so.getPath(s2t('link'));
                        if (p) {
                            info.linkPath = File(p).fsName;
                            info.isLinked = true;
                        }
                    } catch (e1) {}
                }
                if (!info.linkPath && so.hasKey(s2t('fileReference'))) {
                    try {
                        var fp = so.getString(s2t('fileReference'));
                        if (fp) {
                            info.linkPath = fp;
                            info.isLinked = true;
                        }
                    } catch (e2) {}
                }
                if (so.hasKey(s2t('linkMissing'))) {
                    try { info.linkMissing = so.getBoolean(s2t('linkMissing')); } catch (e3) {}
                }

                // Derive filename when possible
                if (info.linkPath) {
                    try { info.fileName = File(info.linkPath).name || ""; } catch (e4) {}
                }
            }
        } catch (e) {}
        return info;
    }

    function getSmartObjectInfo(layer) {
        try { return getSmartObjectInfoById(layer.id); } catch (e) { return {isSO:false,isLinked:false,linkPath:"",linkMissing:false,fileName:""}; }
    }

    function isLayerSet(l) { return l.typename === "LayerSet"; }

    function layerKindName(artLayer) {
        try {
            if (artLayer.kind === LayerKind.SMARTOBJECT) return "Smart Object";
            if (artLayer.kind === LayerKind.TEXT) return "Text";
            if (artLayer.kind === LayerKind.SOLIDFILL) return "Solid Fill";
            if (artLayer.kind === LayerKind.GRADIENTFILL) return "Gradient Fill";
            if (artLayer.kind === LayerKind.PATTERNFILL) return "Pattern Fill";
            if (artLayer.kind === LayerKind.HUESATURATION) return "Hue/Saturation";
            if (artLayer.kind === LayerKind.BRIGHTNESSCONTRAST) return "Brightness/Contrast";
            if (artLayer.kind === LayerKind.LEVELS) return "Levels";
            if (artLayer.kind === LayerKind.CURVES) return "Curves";
            if (artLayer.kind === LayerKind.EXPOSURE) return "Exposure";
            if (artLayer.kind === LayerKind.PHOTOFILTER) return "Photo Filter";
            if (artLayer.kind === LayerKind.CHANNELMIXER) return "Channel Mixer";
            if (artLayer.kind === LayerKind.COLORBALANCE) return "Color Balance";
            if (artLayer.kind === LayerKind.BLACKANDWHITE) return "Black & White";
            if (artLayer.kind === LayerKind.SELECTIVECOLOR) return "Selective Color";
            if (artLayer.kind === LayerKind.THRESHOLD) return "Threshold";
            if (artLayer.kind === LayerKind.POSTERIZE) return "Posterize";
            if (artLayer.kind === LayerKind.INVERSION) return "Invert";
            if (artLayer.kind === LayerKind.GRADIENTMAP) return "Gradient Map";
            if (artLayer.kind === LayerKind.PHOTOTONING) return "Photo Toning";
            if (artLayer.kind === LayerKind.VIBRANCE) return "Vibrance";
            if (artLayer.kind === LayerKind.LAYER3D) return "3D";
            if (artLayer.kind === LayerKind.NORMAL) {
                try {
                    var d = getLayerDescriptorById(artLayer.id);
                    if (d.hasKey(s2t('vectorMask'))) return "Shape (Vector)";
                } catch (e) {}
                return "Pixel/Normal";
            }
        } catch (e) {}
        return "Layer";
    }

    function buildLayerPath(prefixArr, name) {
        return (prefixArr.length ? prefixArr.join(" ► ") + " ► " : "") + name;
    }

    // ---------- Data Model ----------
    // rows: UI table backing store
    var rows = []; // {path, type, soFlag, linkPath, linkMissing, layerId, fileName}

    function walk(container, prefix) {
        for (var i = 0; i < container.layers.length; i++) {
            var l = container.layers[i];

            if (isLayerSet(l)) {
                var groupPath = buildLayerPath(prefix, l.name);
                rows.push({
                    path: groupPath,
                    type: "Group",
                    soFlag: "",
                    linkPath: "",
                    linkMissing: false,
                    layerId: null,
                    fileName: ""
                });
                walk(l, prefix.concat([l.name]));
            } else {
                var kindName = layerKindName(l);
                var soInfo = getSmartObjectInfo(l);
                rows.push({
                    path: buildLayerPath(prefix, l.name),
                    type: kindName,
                    soFlag: soInfo.isSO ? (soInfo.isLinked ? "Linked SO" : "Embedded SO") : "",
                    linkPath: (soInfo.isSO && soInfo.isLinked) ? (soInfo.linkPath || "(unknown)") : "",
                    linkMissing: soInfo.linkMissing === true,
                    layerId: l.id,
                    fileName: soInfo.fileName || ""
                });
            }
        }
    }

    // Populates the table from `rows`, honoring the "missing only" filter.
function populateListFromRows(showMissingOnly) {
    list.removeAll();
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (showMissingOnly && !r.linkMissing) continue;

        var label = r.linkMissing ? "⚠ " + r.path : r.path;
        var it = list.add("item", label);
        it.subItems[0].text = r.type;
        it.subItems[1].text = r.soFlag + (r.linkMissing ? " (missing)" : "");
        it.subItems[2].text = r.linkPath;
    }
}

function rebuildRowsAndUIList() {
    rows = [];
    walk(doc, []);

    infoText.text = "Document: " + doc.name + "  |  Layers found: " + rows.length;

    var filterMissing = (typeof showMissingOnlyChk !== "undefined" && showMissingOnlyChk && showMissingOnlyChk.value) ? true : false;
    populateListFromRows(filterMissing);
}

    // ---------- Relink ----------
    function relinkLinkedSOById(layerId, fileObj) {
        // Select the layer and run placedLayerRelinkToFile
        selectLayerById(layerId);
        var d = new ActionDescriptor();
        d.putPath(s2t('null'), fileObj);
        executeAction(s2t('placedLayerRelinkToFile'), d, DialogModes.NO);
    }

    function chooseFromCandidates(title, msg, files) {
        // Basic chooser dialog for multiple candidates
        var d = new Window("dialog", title);
        d.orientation = "column";
        d.alignChildren = ["fill", "top"];
        d.preferredSize = [700, 360];

        d.add("statictext", undefined, msg, {multiline:true});

        var lb = d.add("listbox", undefined, [], {multiselect:false});
        lb.preferredSize = [680, 260];
        for (var i = 0; i < files.length; i++) {
            lb.add("item", files[i].fsName);
        }

        var btns = d.add("group");
        btns.alignment = ["right","bottom"];
        var ok = btns.add("button", undefined, "Relink");
        var cancel = btns.add("button", undefined, "Cancel", {name:"cancel"});

        var chosen = null;
        ok.onClick = function () {
            if (lb.selection) { chosen = files[lb.selection.index]; d.close(1); }
        };
        cancel.onClick = function () { d.close(0); };

        d.show();
        return chosen;
    }

    function indexFilesRecursive(folder, map /* name->File[] */) {
        var kids = folder.getFiles();
        for (var i = 0; i < kids.length; i++) {
            var k = kids[i];
            if (k instanceof Folder) {
                indexFilesRecursive(k, map);
            } else if (k instanceof File) {
                try {
                    var base = File(k).name.toLowerCase();
                    if (!map[base]) map[base] = [];
                    map[base].push(File(k));
                } catch (e) {}
            }
        }
    }

    // ---------- Build initial table ----------
    walk(doc, []);

    // ---------- UI ----------
    var dlg = new Window("dialog", "Layer Log (with Linked Smart Object Paths)");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "fill"];
    dlg.preferredSize = [1100, 640];

    var infoText = dlg.add("statictext", undefined,
        "Document: " + doc.name + "  |  Layers found: " + rows.length, { multiline: false });

    var list = dlg.add("listbox", undefined, [],
    { multiselect: false, numberOfColumns: 4, showHeaders: true,
      columnTitles: ["Layer (Full Path)", "Type", "Smart Object", "Link Path"],
      columnWidths: [420, 160, 140, 360] });

// Filter UI
var filterRow = dlg.add("group");
filterRow.alignment = ["fill","top"];
var showMissingOnlyChk = filterRow.add("checkbox", undefined, "Show only missing links");
showMissingOnlyChk.onClick = function () {
    populateListFromRows(showMissingOnlyChk.value === true);
};

    populateListFromRows(false);

    // Buttons row
    var btnRow = dlg.add("group");
    btnRow.alignment = ["fill", "bottom"];
    btnRow.spacing = 8;

    var findBtn = btnRow.add("button", undefined, "Find Missing Links…");
    findBtn.helpTip = "Pick a folder to recursively search and relink missing linked Smart Objects.";

    var saveBtn = btnRow.add("button", undefined, "Save CSV…");
    var refreshBtn = btnRow.add("button", undefined, "Refresh");
    var closeBtn = btnRow.add("button", undefined, "Close", { name: "ok" });

    // ---------- Button handlers ----------
    saveBtn.onClick = function () {
        var f = File.saveDialog("Save Layer Log as CSV", "CSV:*.csv");
        if (!f) return;
        if (!/\.csv$/i.test(f.name)) f = new File(f.fsName + ".csv");

        var csv = [];
        csv.push(["Layer Full Path","Layer Type","Smart Object","Link Missing","Linked File Path"].join(","));

        function esc(s) {
            if (s == null) s = "";
            s = String(s);
            if (/[\",\n]/.test(s)) {
                s = '"' + s.replace(/"/g, '""') + '"';
            }
            return s;
        }

        for (var i = 0; i < rows.length; i++) {
            var rr = rows[i];
            csv.push([
                esc(rr.path),
                esc(rr.type),
                esc(rr.soFlag || ""),
                esc(rr.linkMissing ? "true" : "false"),
                esc(rr.linkPath || "")
            ].join(","));
        }

        try {
            f.encoding = "UTF8";
            f.open("w"); f.write(csv.join("\n")); f.close();
            alert("Saved:\n" + f.fsName);
        } catch (e) { alert("Failed to save CSV:\n" + e); }
    };

    refreshBtn.onClick = function () {
        rebuildRowsAndUIList();
    };

    findBtn.onClick = function () {
        var folder = Folder.selectDialog("Choose a folder to search for missing linked Smart Objects");
        if (!folder) return;

        // Build filename -> File[] index
        var index = {};
        app.displayDialogs = DialogModes.NO; // keep quiet during batch relinks
        try {
            indexFilesRecursive(folder, index);

            var fixedCount = 0, multiCount = 0, notFoundCount = 0, errorCount = 0;

            // Pass 1: attempt automatic relinks for unique matches
            for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                if (!row.layerId || row.soFlag !== "Linked SO" || !row.linkMissing) continue;

                var expected = row.fileName ? row.fileName.toLowerCase() : "";
                if (!expected && row.linkPath) {
                    try { expected = File(row.linkPath).name.toLowerCase(); } catch (e) {}
                }
                if (!expected) { notFoundCount++; continue; }

                var candidates = index[expected] || [];
                if (candidates.length === 1) {
                    try {
                        relinkLinkedSOById(row.layerId, candidates[0]);
                        fixedCount++;
                    } catch (e1) {
                        errorCount++;
                    }
                } else if (candidates.length > 1) {
                    // Let user choose
                    var chosen = chooseFromCandidates(
                        "Multiple Matches",
                        "Layer:\n" + row.path + "\n\nPick a file to relink \"" + expected + "\"",
                        candidates
                    );
                    if (chosen) {
                        try {
                            relinkLinkedSOById(row.layerId, chosen);
                            fixedCount++;
                        } catch (e2) {
                            errorCount++;
                        }
                    } else {
                        multiCount++; // user skipped
                    }
                } else {
                    notFoundCount++;
                }
            }

            // Refresh UI state after relinks
            rebuildRowsAndUIList();

            alert(
                "Relink results:\n" +
                "  Fixed: " + fixedCount + "\n" +
                "  Skipped (multiple/no choice): " + multiCount + "\n" +
                "  Not found: " + notFoundCount + "\n" +
                "  Errors: " + errorCount
            );

        } catch (err) {
            alert("Search/Relink failed:\n" + err);
        } finally {
            app.displayDialogs = DialogModes.ALL;
        }
    };

    // Resizable UI
    dlg.onResizing = dlg.onResize = function () { dlg.layout.resize(); };

    dlg.show();
})();
