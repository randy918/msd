# MSD (Misc Services Dashboard) — Project Rules

These rules establish the core architecture and JCV conventions for all cells and modules in MSD.

## 1. `+/-` Adjustable JCV Spacing Rule (Use `margin`, Not `gap`)
- Whenever practical, wire JCV spacing controls (`SP_BETWEEN`, `SP_ABOVE`, `SP_BELOW`, word spacing, etc.) to CSS **`margin`** (`margin-top`, `margin-bottom`, `margin-left`, `margin-right`) rather than flexbox/grid `gap`.
- CSS `gap` silently rejects negative values, whereas `margin` supports both `+` and `-` adjustments seamlessly while keeping centered containers balanced.
- If an existing JCV spacing control uses `gap` and blocks negative tuning, rewrite it to `margin`.

## 2. Optical Cell Centering & Baseline Ink-Trimming Rule
- The visual space above and below content inside every dashboard cell (`.msd-module`) must remain **equal**.
- Apply `text-box-trim: trim-both; text-box-edge: cap alphabetic;` (with an `@supports not` fallback) to cell typography so layout boxes snap to cap-height and the **alphabetic baseline** (ignoring descenders like `g, j, p, q, y`).
- Resizing fonts or tweaking `+/-` internal Y-gaps must expand/contract symmetrically around the vertical center of the cell as a whole—never requiring manual Y-offset compensation.

## 3. Paired Referential Cell Titles
- Each dashboard cell (`.msd-cell`) pairs its `.msd-module` card with a referential `.msd-cell-title` directly underneath.
- Cell titles are JCV-configured for `font-style`, `font-size`, `kerning`, `opacity` (`o`), `align`, and exact `+/-` `SP_ABOVE` and `SP_BELOW` (ink-trimmed so above/below spacing is exact).

## 4. 100% `vw` JCV & Strict Mobile (`m`) / Desktop (`d`) Isolation
- All sizing, spacing, kerning, radii, strokes, and colors live as editable JCV constants at the top of `js/msd.js` and are applied to `:root` via `applyMsdJcvVariables()`.
- Keep `MOBILE_*` (`< 1024px`, 2-wide) and `DESKTOP_*` (`>= 1024px`, 4-wide) variables strictly isolated with no crosstalk.
- Always keep `.scss` and `.css` pairs (`css/index.scss` & `css/index.css`, `css/universal.scss` & `css/universal.css`) in sync since `index.html` loads the `.css` files directly.
