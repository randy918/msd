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

## 5. Gradual Opacity (`o`) Fade-In / Fade-Out Rule
- In general, UI elements, startup screens, cells, overlays, and state reveals should **fade gradually** using CSS **`opacity` (`o`)** transitions when appearing and disappearing—never popping or snapping abruptly in/out.
- Drive fade durations via JCV (`--msd-fade-duration`, `--msd-startup-fade-in`, `--msd-dashboard-fade-in`, etc.) with smooth `ease-in-out` timing.

## 6. Passive Versioning Rollover Protocol (`-` Instead of `.`)
- Same-day builds increment `1a` → `1b` → … → `1z`. When rolling past `z` on the same calendar day, use a **hyphen (`-`)** instead of a period (`1z` → `2-a` → `2-b`) so generated files like `Version_2-a.txt` never contain multiple periods.
- A new calendar day resets to the next number without a hyphen (`1k` → `2a`, or `2-c` → `3a`).

## 7. Human-Friendly English & Clean Number Formatting Rule
- Always present user-facing copy, labels, and metrics in natural, friendly, plain English—never robotic or over-teched.
- Always enforce proper singular/plural grammar based on the **final displayed number** (`1 DAY AGO` / `2 DAYS AGO`, `1 MONTH AGO` / `1.2 MONTHS AGO`, `1 YEAR AGO` / `1.5 YEARS AGO`)—never broken English like `1 DAYS AGO` or `1 MONTHS AGO`.
- Never display pointless trailing `.0` decimals (`1.0` → `1`, `2.0` → `2`) or raw floating-point noise (`.047778`); round sensibly and strip trailing zeros.

## 8. Companion Hosted Apps & Abbreviations (Important Reference)
- **Abbreviation `W` / `w`**: Always refers to the user's **Amazfit Active Max watch** (`zepp-1a`).
- **Abbreviation `dir` / `DIR`**: Always refers to **wind direction** (not directory).
- **Movies App**: `https://randymillerportfolio.com/movies/`
- **Weather App**: `https://randymillerportfolio.com/weather/`
- **Shared API Proxies**: `https://randymillerportfolio.com/api/onecall-proxy.php`, `https://randymillerportfolio.com/api/comic-cover-proxy.php`, `https://randymillerportfolio.com/api/watch-status.php`

## 9. Preserved Cell Placement Rulings
- **VERSION cell (`#msdCellVersion`)**: Permanently preserved in the **upper-left cell (Slot 1)** — spontaneous popups never displace it.
- **Wind cells adjacency**: `#msdCellWind` (25+ mph + wind `dir` stem) and any active Wind weather alert banner (`WIND ADVISORY`, `HIGH WIND WARNING`, etc.) always sit **immediately adjacent** to each other right after the VERSION cell.
- **Comic Cover (`#msdCellComic`)**: Permanently centered on desktop (`>= 1024px`) at **Columns 2–3, Row 2** (`grid-column: 2 / span 2; grid-row: 2 / span ...`).
- **SkyCam pair (`#msdPairSkycams`)**: `DOWNTOWN A` (`#msdCellSkycamA`) and `DOWNTOWN B` (`#msdCellSkycamB`) are locked together inside an indivisible `.msd-cell-pair` (`grid-column: span 2`) so they always sit horizontally adjacent side-by-side and never split across a row wrap.
- **Movies + AMC 20 pair (`#msdStackMovies`)**: `#msdCellMovie` (`span 2` rows) and `#msdCellAmc20` (`span 1` row) are locked together inside an indivisible `.msd-cell-stack` (`grid-row: span 3; grid-template-rows: subgrid`) so they always sit vertically adjacent in the same column, align cleanly to grid row baselines, and fit neatly alongside the centered Comic Cover.



