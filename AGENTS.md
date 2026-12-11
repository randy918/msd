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

## 6. Passive Versioning Rollover Protocol (`-` Instead of `.`) & Version Citation
- Same-day builds increment `1a` → `1b` → … → `1z`. When rolling past `z` on the same calendar day, use a **hyphen (`-`)** instead of a period (`1z` → `2-a` → `2-b`) so generated files like `Version_2-a.txt` never contain multiple periods.
- A new calendar day resets to the next number without a hyphen (`1k` → `2a`, or `2-c` → `3a`).
- **Smart Source-Hash Guard (`vite.config.js`)**: `incrementVersionNumber()` hashes normalized project source inputs (ignoring self-mutating version fields in `js/msd.js` and `index.html`) into `node_modules/.cache/msd-version-source-hash` so back-to-back verification builds and `npm run build` GoDaddy uploads keep the exact same version number until source files actually change.
- **Lead with Version Number (EVERY reply that touches code)**: Begin every reply that edits code or offers/discusses a build with the version it corresponds to, as the very first line (e.g., `**Version 14f**`). Read the current `VERSION_NUMBER` in `js/msd.js` (and `VERSION_DATE`). **Always announce the version the user WILL upload, never the one it was**: if edits were made but no build was run yet, lead with the NEXT version (e.g., current `14f` → `**Version 14g**`), computed per the rollover rules above; if the build already ran, lead with the built version. Never lead with the stale pre-edit number. Never omit it, so the user can always line replies up with the VERSION cell.

## 7. Human-Friendly English & Clean Number Formatting Rule
- Always present user-facing copy, labels, and metrics in natural, friendly, plain English—never robotic or over-teched.
- Always enforce proper singular/plural grammar based on the **final displayed number** (`1 DAY AGO` / `2 DAYS AGO`, `1 MONTH AGO` / `1.2 MONTHS AGO`, `1 YEAR AGO` / `1.5 YEARS AGO`)—never broken English like `1 DAYS AGO` or `1 MONTHS AGO`.
- Never display pointless trailing `.0` decimals (`1.0` → `1`, `2.0` → `2`) or raw floating-point noise (`.047778`); round sensibly and strip trailing zeros.

## 8. Companion Hosted Apps & Abbreviations (Important Reference)
- **Abbreviation `W` / `w`**: Always refers to the user's **Amazfit Active Max watch** (`zepp-1a`).
- **Abbreviation `dir` / `DIR`**: Always refers to **wind direction** (not directory).
- **Abbreviation `mag` / `MAG`**: Always refers to **Magnification** (e.g., Sun or World Video zoom level).
- **Abbreviation `ie` / `IE` / `i.e.`**: Signals a **representative example for a general rule** — apply the rule broadly across all matching cases, never hardcoding to just the single example cited.
- **Errant `1` / `3` & Wrong-Pane CLI Paste Awareness**: The user's mouse/screengrab macro and IDE pane focus occasionally insert stray `1`/`3` characters or accidental CLI commands (e.g. `cd ... && npm run build`, `zeus ...`) into chat or open code/JSON files. Ignore standalone stray `1`/`3` chat messages when no choice was pending, and proactively watch for & flag/remove accidental stray `1`/`3` typos or pasted CLI commands in edited code or JSON files.
- **Movies App**: `https://randymillerportfolio.com/movies/`
- **Weather App**: `https://randymillerportfolio.com/weather/`
- **Shared API Proxies**: `https://randymillerportfolio.com/api/onecall-proxy.php`, `https://randymillerportfolio.com/api/comic-cover-proxy.php`, `https://randymillerportfolio.com/api/watch-status.php`, `https://randymillerportfolio.com/api/view-prefs.php`

## 9. Preserved Cell Placement Rulings
- **VERSION cell (`#msdCellVersion`)**: Permanently preserved in the **upper-left cell (Slot 1)** — spontaneous popups never displace it.
- **Wind cells adjacency**: `#msdCellWind` (25+ mph + wind `dir` stem) and any active Wind weather alert banner (`WIND ADVISORY`, `HIGH WIND WARNING`, etc.) always sit **immediately adjacent** to each other right after the VERSION cell.
- **Comic Cover (`#msdCellComic`)**: Centered on desktop (`>= 1024px`) at **Columns 2–3, Row 2** (`2×4`) by default; clicking the cover image cycles through **`1×2` → `2×4` → `3×6` → `4×8` → `1×2`** on desktop (`d`) and **`1×2` ↔ `2×4`** on mobile (`m`), while clicking the paired title underneath steps to the next cover. When in `2×4` mode and any live camera expands (`2×2` / `3×3`) upward into Row 2, the Comic Cover yields cleanly by shifting 1 column right (`Cols 3–4`) or left (`Cols 1–2`) on Row 2, or dropping **centered** (`Cols 2–3`) directly below the expanded camera — snapping right back to `(Row 2, Cols 2–3)` once cameras return to `1×1`.
- **SkyCam pair (`#msdCellSkycamA` + `#msdCellSkycamB`)**: Kept adjacent (either horizontal `2×1` or vertical `1×2`) by `packMsdDesktopGrid()` in `js/msd.js`, choosing whichever orientation fills the earliest open slot with zero avoidable gaps.
- **Traverse City cluster (`#msdCellTcCam` + `#msdCellTcWeather` + `#msdCellTcFreezingRain`)**: `#msdCellTcCam` embeds a shrunken rolling `"°48°"` temperature odometer (`#msdTcCornerTemp`) in its upper-right corner (masking the stream's local ad), and any active TC snow/freezing-rain popup cell packs right alongside `#msdCellTcCam` as an immediate neighbor.
- **Movies + AMC 20 pair (`#msdCellMovie` + `#msdCellAmc20`)**: Both strict `1×1` cells kept adjacent (either horizontal `2×1` or vertical `1×2`) by `packMsdDesktopGrid()` in `js/msd.js`, choosing whichever orientation fills the earliest open slot with zero avoidable gaps.
- **Device Battery pair (`#msdCellWatch` + `#msdCellIphone`)**: Kept orthogonally adjacent (horizontal `2×1` or vertical `1×2`) via `placeAdaptivePair` + Step `5d` reunion swap so non-battery loose cells (e.g. Doppler) never split Watch from iPhone/iPad.
- **Wind & Tulsa Weather Connected Single-Cell Cluster & `0–4` Horizontal Row-2 Rain Panel (`#msdCellTemp`, `#msdCellWind`, `#msdCellDoppler`, `#msdCellTulsaRain`..`#msdCellTulsaRain4`, `#msdCellTulsaSnow`, Tulsa `.msd-cell-weather-banner`s)**: Categorically associated as one unified `tulsaWeather` set (strictly excluding `Date` and `Time`). `#msdCellWind` + any active Wind banner still claim Slot 2+ right after `VERSION`, joined directly by `#msdCellTemp`, while `Date + Time` remain paired together. Over the 8-hour Tulsa rain window, `0–4` qualifying rain-hour squares (`5+` capped at `4`, in strict chronological order) form a contiguous **horizontal mini-panel on Row 2** (`Col 4`, `Cols 3–4`, `Cols 2–4`, or `Cols 1–4` on calm days, touching Tulsa Weather on Row 1 while leaving contiguous space for `Comic Cover` whenever `<= 2` squares are active), and all other active Tulsa weather popups (`Doppler`, `Tulsa Snow`, Tulsa weather banners) grow off the cluster in connected orthogonal `1×1` polyomino patterns strictly into top-backed slots with zero trapped gaps.
- **Associated Cell Set Stroke Light-Up (Visual-Only, Focused vs. Pure-Hover `+20°` Split)**: Clicking/focusing any cell in an associated set (`Date + Time`, `Tulsa Weather [Temp + Wind + Doppler + Imminent Rain + Tulsa Snow + Tulsa weather banners]`, `Comic + COMICS`, `World Cam + WORLD`, `Watch + iPhone/iPad`, `Movies + AMC 20`, `Downtown + TIA`, `TC Cam + TC popups`, `Y-Series YouTube popups [Y1, Y2, ...]`) locks that set's borders in `--msd-highlight-color` (current Tulsa temp color), while pure hover over an unfocused set lights up its borders in `--msd-highlight-color-plus20` (current Tulsa temp `+20°` official Weather App color) so focused and hovered sets never visually merge into one.
- **Controller Adjacency Rule — X-First (`Left` / `Right`), Always Y-Up / Y-Down Fallback (`#msdCellComicCtrl`, `#msdCellNatureCtrl`) & Subject-Pointing `-10°` Timer Triangle**: On desktop (`d`), all controllers (`COMICS`, `WORLD`) prefer sitting to the **left or right** of their subject first, and **always evaluate `Y-Down` (directly below) and `Y-Up` (directly above) before ever giving up** — including locking `#msdCellNatureCtrl` (`WORLD`) adjacent to `#msdCellNature` (`1×1`..`4×4`) before loose cells pack around it. Each controller's `-10°` temp-colored countdown triangle (`js/ctrl-timer-dot.js`) points straight toward its controlled subject image centered across **whichever of its four border strokes (`top`, `bottom`, `left`, `right`) faces that subject**, gliding **top-to-bottom when vertical** (`left` / `right` border) and **right-to-left when horizontal** (`top` / `bottom` border), and re-orienting seamlessly mid-countdown if the layout shifts.
- **Temporary `1×1` Sun/Moon Gap-Filler Popups (`#msdCellFillerSunrise`, `#msdCellFillerSunset`, `#msdCellFillerMoonrise`, `#msdCellFillerMoonset`), Hug-Neighbor & Upward Camera Expansion**: Any remaining open `1×1` coordinate(s) inside `1..maxOccupiedRow` are automatically filled in strict order (`Next Sunrise` → `Next Sunset` → `Next Moonrise` → `Next Moonset`) so the dashboard always completes a solid `4×N` desktop / `2×N` mobile rectangle (`4×8`, `4×10`, `4×12`, etc.), hiding unused fillers immediately whenever live cells already form a full rectangle. When any live camera (`DOWNTOWN`, `TULSA AIRPORT`, `TRAVERSE CITY`, `WORLD CAM`) expands (`1×1` → `2×2` → `3×3` → `4×4`), it grows **upward** (`2×2` snapped to left/right halves so twins pair wall-to-wall with zero gaps).

## 10. 3-Level Line-Minimizing Cell Title Display Rule (Consistent Across All Cells)
Every `.msd-cell-title` across the dashboard (single-line and multi-line alike, including Comic Covers at `1×2`..`4×8`, Movie Hero, Weather Banners, Cameras, and Sun/Moon Fillers) evaluates these **three display levels** in order via `window.msdFitCellTitle(el, { maxLines, rawText, fullText, multiLineText })`, escalating to the next level **only when it results in fewer rendered lines**:
1. **Level 1 — Normal Default (e.g. `COMICS`)**: ALL CAPS (`--msd-cell-title-transform`) + wide default kerning (`DESKTOP_CELL_TITLE_KERNING` / `MOBILE_CELL_TITLE_KERNING`, `--msd-cell-title-kerning`). Used whenever 1 line already fits, or when tighter levels do not reduce the line count.
2. **Level 2 — Closer Kerning (e.g. `NEXT MOONRISE`)**: ALL CAPS + JCV fit kerning (`DESKTOP_CELL_TITLE_FIT_KERNING` / `MOBILE_CELL_TITLE_FIT_KERNING`, `--msd-cell-title-fit-kerning`, `.is-fit-s1`). Chosen **only if** it results in fewer lines than Level 1.
3. **Level 3 — Extreme Level: Closer Kerning + Upper/Lower Title Case (`u/lc`, e.g. `Traverse City · 6:23 PM`)**: Title Case (`text-transform: none`, `.is-fit-s1.is-fit-s2`) + closer fit kerning (never horizontally squished via `scaleX`). Chosen **only if** it results in fewer lines than Level 1 / Level 2.
4. **Full vs. Short Title Promotion & Clean Multi-Line Phrase Break**: When both `fullText` and `rawText` exist, always prefer `fullText` whenever it fits within `maxLines` at Level 1, 2, or 3 (re-evaluated automatically via cell `ResizeObserver`). On multi-line cells with a date/day suffix (`multiLineText`), try single-line `TITLE · DATE` first across Levels 1–3; only when 2+ lines are still needed, break cleanly via `TITLE\nDATE` without a dangling `·`. Emergency ellipsis (`.is-fit-ellipsis`) applies only if a single-line cell still overflows after all 3 levels.
5. **No Linebreak After Dashes/Hyphens When Line Count Is Unchanged**: Whenever a multi-line `.msd-cell-title` contains a hyphen or dash (`-`, `–`, `—`, e.g. `MIS-ADVENTURES`, `SPIDER-MAN`), keep the words on both sides of the dash together on the same line (via `.msd-title-nobr` `white-space: nowrap` so native font glyphs and `letter-spacing` kerning stay 100% intact) whenever doing so **does not increase** the rendered line count.

## 11. World Video Daytime-Only (`"dayOnly": true`) `±1 Hour` Sun Buffer Rule
Whenever a World Video channel (`public/data/world-cams.json`) has its nighttime hours turned off (`"dayOnly": true`, e.g., Channel 4 Clearwater Beach, Channel 5 Sarasota / Siesta Key):
- **Always include 1 hour before local sunrise AND 1 hour after local sunset** (`MSD_WORLD_DAY_ONLY_BUFFER_MIN = 60`, computed via NOAA solar altitude `>= -0.833°` across `[t - 60m .. t + 60m]`).
- The channel is unchoosable **only** during deep night — from **1 hour after local sunset through 1 hour before local dawn/sunrise**.

## 12. World Video Temporary `"Video unavailable"` Detection & Cooldown
- World Video automatically detects temporarily unavailable / ended YouTube live streams (`onError`, `videoData.isPlayable === false` / `"This live stream recording is not available"`, `oEmbed` `401`/`403`/`404`, and unstarted playback watchdog) before fading in, skips immediately to a live channel, and places the down stream on a temporary cooldown (`MSD_WORLD_DOWN_COOLDOWN_MIN = 30` min in `sessionStorage`) so temporary outages heal automatically once the stream returns.

## 13. Comic Cover Catalog — Permanent Exclusions ("No Archie", "No Métal Hurlant") & Genre Per-Issue Weights
- **Never include Archie Comics**: Never add *Archie* or any Archie-family/imprint titles (*Archie*, *Pep*, *Jughead*, *Betty and Veronica*, *Reggie*, *Josie*, *Sabrina*, Mighty Crusaders/Red Circle Archie titles, etc.) to `public/data/comic-covers.json`.
- **Never include *Métal Hurlant* / *Metal Hurlant***: Permanently excluded from `public/data/sf-magazines.json` and `public/data/comic-covers.json` (*Heavy Metal* remains included).
- **Per-Issue Base Ticket Weights (Unwhitelisted Covers)**:
  - **Romance & Teen-Romance (`MSD_COMIC_ROMANCE_ISSUE_WEIGHT = 0.125`)**: `0.125x` (`1/8` ticket per unwhitelisted issue).
  - **Western (`MSD_COMIC_WESTERN_ISSUE_WEIGHT = 0.125`)**: `0.125x` (`1/8` ticket per unwhitelisted issue).
  - **War (`MSD_COMIC_WAR_ISSUE_WEIGHT = 0.5`)**: `0.5x` (`1/2` ticket per unwhitelisted issue).
  - **Magazines (`MSD_COMIC_MAGAZINE_ISSUE_WEIGHT = 0.5`)**: `0.5x` (`"isMagazine": true` / `"isSfMagazine": true` — Warren, SF/Film magazines, Marvel & Atlas B&W/color magazines, pro-zines like *FOOM* & *The Amazing World of DC Comics*, and indie magazines).
  - **Standard Comics**: `1x` non-DC comics, `2x` DC comics (`MSD_COMIC_DC_ISSUE_WEIGHT = 2`), while all `!` whitelisted covers keep their full **`4x` superseding weight** intact regardless of genre or publisher.

## 14. YouTube Popup Channel Series (`Y1`, `Y2`, … in `public/data/youtube-channels.json`) — Permanent Non-Overlapping Slot Rule
- All YouTube show popup channels live in `public/data/youtube-channels.json` and use **`Y`-prefixed sequential channel numbers** (`"ch": "Y1"` = Good Mythical Morning, `"ch": "Y2"` = Flaawsome Talk, `"ch": "Y3"`, …) to distinguish them cleanly from World Video live cam channels (`1`, `2`, …, `60` in `public/data/world-cams.json`).
- **Retired / Canceled `Y#` Slots Never Shift or Overlap**: Just like World Video channels, whenever a `Y#` channel is turned off or canceled (e.g., *"cancel channel Y12"*), keep its entry permanently in `public/data/youtube-channels.json` with **`"enabled": false`** so it holds its numerical slot forever (`0` DOM, `0` polling) and future channels always append at the next unused `Y<N>` number.
- **Connected `Y`-Series Cluster & Shared Hover/Focus Highlight**: All active `Y#` popup cells carry `data-assoc-group="youtube"` (lighting up together as one set on hover/focus) and pack together in `packMsdDesktopGrid()` as one connected orthogonal cluster (both at `1×1` and hugging alongside any expanded `2×2`–`4×4` `Y#` cell).
- **Centered Heavy Bold Thumbnail Time (`"7:43"` → `"6:59 left"`), Live Resume & Hover-Only Lower-Right Controls**:
  - Initially on an unstarted `Y#` thumbnail, show the complete video length centered in the heavy `"bold"` (`FiraSans-Black`) white font (e.g., `7:43`). When an episode is unfinished (paused or returned to the dashboard mid-episode), display remaining time + `left` centered in that **same heavy `"bold"` (`FiraSans-Black`) white font** for the entire phrase (e.g., `6:59 left`) so it punches cleanly through busy thumbnails.
  - Playback bookmarks (`ytProgress`) and video lengths (`ytDurations`) persist in `localStorage` and sync via `view-prefs.js` / `godaddy/view-prefs.php`, automatically resuming from the saved spot (with `MSD_YT_RESUME_REWIND_SEC` buffer).
  - All controls sit discreetly in the lower-right and appear **only on hover**: `[1×] [▶] [×]` on thumbnails and `[1×] [⏸] [×]` while watching (`⏸` pauses back to the thumbnail saving your spot; `×` dismisses the episode).






