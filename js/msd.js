// =============================================================================
// 🛠️ MSD.JS - Misc Services Dashboard (100% vw JCV Configuration & Live Clock)
// Version: 1a
// Last Updated: 2026-11-21 01:50 pm
// =============================================================================

import { initTulsaTempHighlight, tempToColor } from './tulsa-temp.js';
import { initSunSizzleModule } from './sun-sizzle.js';
import { initComicCoverModule } from './comic-cover.js';
import { initMovieHeroModule } from './movie-hero.js';
import { initWeatherBannersModule } from './weather-banners.js';
import { initWatchVitalsModule } from './watch-vitals.js';
import { initIphoneBatteryModule } from './iphone-battery.js';
import { initTcWeatherModule, initSnowWeatherCell } from './tc-weather.js';
import { initTcFreezingRainModule } from './tc-freezing-rain.js';
import { initTulsaDopplerModule } from './tulsa-doppler.js';
import { initTulsaRainModule } from './tulsa-rain.js';
import { initSunMoonFillersModule } from './sun-moon-fillers.js';
import { initWeatherDepictionsModule } from './weather-depictions.js';
import { createSubjectFacingTimerDot, syncAllControllerTimerDots } from './ctrl-timer-dot.js';
import { initAmc20TopModule } from './amc20-top.js';
import { initMarsNowModule } from './mars-now.js';
import { initApodModule } from './apod.js';
import { initPanelsModule } from './panels.js';
import { configureKenBurns } from './ken-burns.js';
import { initYoutubeChannelsSeries } from './mythical-morning.js';
import {
  loadCloudViewPrefs,
  getWorldViewPref,
  saveWorldViewPref,
  onViewPrefsSync,
  getLayoutPrefs,
  saveLayoutPrefs,
  onLayoutPrefsSync,
  resetSavedCellSizes
} from './view-prefs.js';

//>  ████████████████████████████████████  PASSIVE VERSIONING (AUTO-INCREMENTED BY VITE)

// Passive Version Number (Incremented automatically on dist build & localhost session start; 1z -> 2-a same-day rollover)
const VERSION_NUMBER = '33e';
const VERSION_DATE   = '2026-12-16';

//>  ████████████████████████████████████  JCV CONFIGURATION (100% VW RESILIENT LAYOUT)

// 1. Page Background & Curated Random Dark Gradient (Weather App Palette) (JCV)
const MSD_BG_HUE_MIN                 = 240;                              // EDITABLE: Min hue (240 = Blue -> Violet -> Magenta -> Red -> Red-Orange)
const MSD_BG_HUE_MAX                 = 370;                              // EDITABLE: Max hue (modulo 360 -> 370 wraps to 10° Red-Orange)
const MSD_BG_SAT_TOP_MIN             = 30;                               // EDITABLE: Top stop min saturation (%)
const MSD_BG_SAT_TOP_RANGE           = 20;                               // EDITABLE: Top stop saturation random span (30-50%)
const MSD_BG_LIGHT_TOP_MIN           = 12;                               // EDITABLE: Top stop min lightness (%) (lighter of pair)
const MSD_BG_LIGHT_TOP_RANGE         = 8;                                // EDITABLE: Top stop lightness random span (12-20%)
const MSD_BG_SAT_BOTTOM_MIN          = 30;                               // EDITABLE: Bottom stop min saturation (%)
const MSD_BG_SAT_BOTTOM_RANGE        = 20;                               // EDITABLE: Bottom stop saturation random span (30-50%)
const MSD_BG_LIGHT_BOTTOM_MIN        = 3;                                // EDITABLE: Bottom stop min lightness (%) (darker of pair)
const MSD_BG_LIGHT_BOTTOM_RANGE      = 6;                                // EDITABLE: Bottom stop lightness random span (3-9%)
const MSD_BG_OVERSCROLL_COLOR        = 'black';                          // EDITABLE: iOS Safari overscroll & status-bar theme color

function getWeatherStyleRandomDarkGradient() {
  // Random hue in the red-purple-blue range (240 to 370 modulo 360)
  // Spans from Blue (240) -> Violet -> Magenta -> Red -> Red-Orange (10)
  const hue = (MSD_BG_HUE_MIN + Math.floor(Math.random() * (MSD_BG_HUE_MAX - MSD_BG_HUE_MIN + 1))) % 360;

  // Similar saturation and lightness ranges to maintain dark aesthetic
  const saturation1 = MSD_BG_SAT_TOP_MIN + Math.floor(Math.random() * MSD_BG_SAT_TOP_RANGE);       // 30-50%
  const lightness1  = MSD_BG_LIGHT_TOP_MIN + Math.floor(Math.random() * MSD_BG_LIGHT_TOP_RANGE);   // 12-20% (lighter of pair)

  const saturation2 = MSD_BG_SAT_BOTTOM_MIN + Math.floor(Math.random() * MSD_BG_SAT_BOTTOM_RANGE); // 30-50%
  const lightness2  = MSD_BG_LIGHT_BOTTOM_MIN + Math.floor(Math.random() * MSD_BG_LIGHT_BOTTOM_RANGE); // 3-9% (darker of pair)

  const color1   = `hsl(${hue}, ${saturation1}%, ${lightness1}%)`;
  const color2   = `hsl(${hue}, ${saturation2}%, ${lightness2}%)`;
  const gradient = `linear-gradient(180deg, ${color1}, ${color2})`;

  console.log(`🎨 MSD Body Gradient: Hue=${hue}° | Color1=${color1} | Color2=${color2}`);

  return { color1, color2, gradient };
}

const {
  color1: MSD_BG_COLOR_TOP,
  color2: MSD_BG_COLOR_BOTTOM,
  gradient: MSD_BG_GRADIENT
} = getWeatherStyleRandomDarkGradient();

// 1b. Pulsating Startup Screen, Gradual Opacity (o) Fades & Layered Shadows (JCV)
const MSD_FADE_DURATION              = '0.65s';                          // EDITABLE: Default gradual opacity (o) fade duration across UI
const DESKTOP_STARTUP_LOGO_SIZE      = '20vw';                           // EDITABLE (d): Startup logo box size on desktop
const MOBILE_STARTUP_LOGO_SIZE       = '38vw';                           // EDITABLE (m): Startup logo box size on mobile
const MSD_STARTUP_PULSE_DURATION     = '1.5s';                           // EDITABLE: Pulse cycle duration
const MSD_STARTUP_FADE_IN_MS         = 600;                              // EDITABLE: Startup logo gradual fade-in duration (ms)
const MSD_STARTUP_HOLD_MS            = 1200;                             // EDITABLE: Time (ms) logo stays pulsing before fade-out
const MSD_STARTUP_FADE_MS            = 900;                              // EDITABLE: Startup logo gradual fade-out duration (ms)
const MSD_DASHBOARD_FADE_IN_MS       = 800;                              // EDITABLE: Dashboard gradual fade-in duration (ms)

const SHADOW_1_OFFSET_X              = '20vw';                           // EDITABLE: Startup shadow 1 X offset (Sharp/Close)
const SHADOW_1_OFFSET_Y              = '20vw';                           // EDITABLE: Startup shadow 1 Y offset
const SHADOW_1_BLUR                  = '3vw';                            // EDITABLE: Startup shadow 1 blur
const SHADOW_1_OPACITY               = '0.6';                            // EDITABLE: Startup shadow 1 opacity
const SHADOW_1_SCALE                 = '3';                              // EDITABLE: Startup shadow 1 scale

const SHADOW_2_OFFSET_X              = '10vw';                           // EDITABLE: Startup shadow 2 X offset (Medium/Softer)
const SHADOW_2_OFFSET_Y              = '10vw';                           // EDITABLE: Startup shadow 2 Y offset
const SHADOW_2_BLUR                  = '5vw';                            // EDITABLE: Startup shadow 2 blur
const SHADOW_2_OPACITY               = '0.6';                            // EDITABLE: Startup shadow 2 opacity
const SHADOW_2_SCALE                 = '0.9';                            // EDITABLE: Startup shadow 2 scale

const SHADOW_3_OFFSET_X              = '30vw';                           // EDITABLE: Startup shadow 3 X offset (Deep/Softest)
const SHADOW_3_OFFSET_Y              = '30vw';                           // EDITABLE: Startup shadow 3 Y offset
const SHADOW_3_BLUR                  = '8vw';                            // EDITABLE: Startup shadow 3 blur
const SHADOW_3_OPACITY               = '0.6';                            // EDITABLE: Startup shadow 3 opacity
const SHADOW_3_SCALE                 = '1.1';                            // EDITABLE: Startup shadow 3 scale

// 2. Grid Columns & Page Spacing (sp) — 4 across on Desktop (d), 2 across on Mobile (m) (100% vw) (JCV)
const MSD_SAVE_LAYOUT_STATE          = true;                             // EDITABLE: Resume cell sizes, active covers/channels & controller switches across reloads & GoDaddy machines (Shift+Click VERSION resets cell sizes)
const DESKTOP_GRID_COLS              = '4';                              // EDITABLE (d): 4 modules across on desktop
const MOBILE_GRID_COLS               = '2';                              // EDITABLE (m): 2 modules wide on mobile

const DESKTOP_PAGE_PAD_TOP           = '4.0vw';                          // EDITABLE (d): sp above grid on desktop (matches side margin at default scroll)
const DESKTOP_PAGE_PAD_SIDE          = '4.0vw';                          // EDITABLE (d): Left/right outer margin sp on desktop
const DESKTOP_PAGE_PAD_BOTTOM        = '4.0vw';                          // EDITABLE (d): sp below grid on desktop
const DESKTOP_GRID_COL_GAP           = '3.0vw';                          // EDITABLE (d): Horizontal sp between modules on desktop
const DESKTOP_GRID_ROW_GAP           = '0vw';                            // EDITABLE (d): Extra vertical row gap (cell vertical sp is controlled by DESKTOP_CELL_TITLE_SP_BELOW)

const MOBILE_PAGE_PAD_TOP            = '5.0vw';                          // EDITABLE (m): sp above grid on mobile
const MOBILE_PAGE_PAD_SIDE           = '5.0vw';                          // EDITABLE (m): Left/right outer margin sp on mobile
const MOBILE_PAGE_PAD_BOTTOM         = '6.0vw';                          // EDITABLE (m): sp below grid on mobile
const MOBILE_GRID_COL_GAP            = '6.0vw';                          // EDITABLE (m): Horizontal sp between modules on mobile
const MOBILE_GRID_ROW_GAP            = '0vw';                            // EDITABLE (m): Extra vertical row gap (cell vertical sp is controlled by MOBILE_CELL_TITLE_SP_BELOW)

// 3. Module Card Frame & Geometry (100% vw) (JCV)
const DESKTOP_MODULE_ASPECT_RATIO        = '16 / 10';                        // EDITABLE (d): Module card aspect ratio on desktop
const MOBILE_MODULE_ASPECT_RATIO         = '16 / 10';                        // EDITABLE (m): Module card aspect ratio on mobile
const DESKTOP_MODULE_RADIUS              = '1.2vw';                          // EDITABLE (d): Module corner radius on desktop
const MOBILE_MODULE_RADIUS               = '2.4vw';                          // EDITABLE (m): Module corner radius on mobile
const DESKTOP_MODULE_STROKE_WIDTH        = '0.8vw';                          // EDITABLE (d): Resting border thickness (matches Cast Results shows/movies)
const MOBILE_MODULE_STROKE_WIDTH         = '1.2vw';                          // EDITABLE (m): Resting border thickness (matches Cast Results shows/movies)
const DESKTOP_MODULE_STROKE_WIDTH_ACTIVE = '0.94vw';                         // EDITABLE (d): Total outward-grown border thickness on focused / clicked cell set
const MOBILE_MODULE_STROKE_WIDTH_ACTIVE  = '1.35vw';                         // EDITABLE (m): Total outward-grown border thickness on focused / clicked cell set
const DESKTOP_MODULE_STROKE_WIDTH_HOVER  = '0.94vw';                         // EDITABLE (d): Total outward-grown border thickness on pure hover-only cell set
const MOBILE_MODULE_STROKE_WIDTH_HOVER   = '1.35vw';                         // EDITABLE (m): Total outward-grown border thickness on pure hover-only cell set
const DESKTOP_MODULE_PAD                 = '1.4vw';                          // EDITABLE (d): Inner padding sp inside each module on desktop
const MOBILE_MODULE_PAD                  = '2.5vw';                          // EDITABLE (m): Inner padding sp inside each module on mobile

const MSD_MODULE_BG                      = 'rgba(255, 255, 255, 0.04)';      // EDITABLE: Module card interior fill
const MSD_MODULE_STROKE_COLOR            = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting module border stroke color (all cells)
const MSD_HIGHLIGHT_FALLBACK_COLOR       = '#0f62fe';                        // EDITABLE: Fallback highlight before live Tulsa temp loads
const MSD_HOVER_TEMP_OFFSET_DEG          = 20;                               // EDITABLE: Pure hover-only stroke uses current Tulsa temp +20° official Weather App color
const MSD_HOVER_STROKE_COLOR             = 'var(--msd-highlight-color-plus20, #ff832b)'; // EDITABLE: Pure hover-only stroke color (unfocused sets)
const MSD_MODULE_SHADOW                  = '0 0.8vw 2.4vw rgba(0, 0, 0, 0.45)'; // EDITABLE: Module drop shadow
const MSD_MODULE_BACKDROP_FILTER         = 'blur(0.75vw)';                   // EDITABLE: Frosted glass blur (vw)

// 3a. Universal Upper-Inside 3D Shadow Tinge (Multiplied Recessed Top-Edge Darkness) (JCV)
const MSD_CELL_TOP_SHADE_ENABLED         = true;                             // EDITABLE: Master enable/disable upper-inside 3D darkness across cells
const MSD_CELL_TOP_SHADE_SEVERITY        = 0.62;                             // EDITABLE: Top-edge darkness severity (0 = off, 0.35 = subtle, 0.62 = matches 61° / Rain lip, 0.85 = heavy)
const MSD_CELL_TOP_SHADE_MID_STOP        = '46%';                            // EDITABLE: Mid-gradient shoulder (% of shade height) for velvety non-banded transition
const MSD_CELL_TOP_SHADE_BLEND           = 'normal';                         // EDITABLE: Blend mode ('normal' = multiplied black alpha over all DOM & video iframes | 'multiply')
const DESKTOP_CELL_TOP_SHADE_SIZE        = '3.20vw';                         // EDITABLE (d): Vertical reach down from upper inside edge on desktop (overlaps ON/OFF & C zone)
const MOBILE_CELL_TOP_SHADE_SIZE         = '6.40vw';                         // EDITABLE (m): Vertical reach down from upper inside edge on mobile
// Per-cell-family JCV backtrack switches (flip any to false to exempt specific cells; Temp & Rain already have native top shading):
const MSD_TOP_SHADE_ON_VERSION           = true;                             // EDITABLE: Apply upper-inside shade to VERSION cell
const MSD_TOP_SHADE_ON_DATETIME          = true;                             // EDITABLE: Apply upper-inside shade to Date + Time cells
const MSD_TOP_SHADE_ON_SUN               = true;                             // EDITABLE: Apply upper-inside shade to Sun Sizzle live solar movie cell
const MSD_TOP_SHADE_ON_COVERS            = true;                             // EDITABLE: Apply upper-inside shade to Comic cover
const MSD_TOP_SHADE_ON_CONTROLLERS       = true;                             // EDITABLE: Apply upper-inside shade to COMICS / WORLD controllers (over ON/OFF & C)
const MSD_TOP_SHADE_ON_MOVIES            = true;                             // EDITABLE: Apply upper-inside shade to Movies + AMC 20 cells
const MSD_TOP_SHADE_ON_BATTERIES         = true;                             // EDITABLE: Apply upper-inside shade to Watch + iPhone/iPad half-cards
const MSD_TOP_SHADE_ON_CAMERAS           = true;                             // EDITABLE: Apply upper-inside shade to SkyCams + TC Cam + World Cam
const MSD_TOP_SHADE_ON_WEATHER_POPUPS    = true;                             // EDITABLE: Apply upper-inside shade to Wind, Doppler, Snow & Weather Alert Banners
const MSD_TOP_SHADE_ON_SUN_MOON_FILLERS  = true;                             // EDITABLE: Apply upper-inside shade to Sun/Moon gap-filler cells
const MSD_TOP_SHADE_ON_GMM               = true;                             // EDITABLE: Apply upper-inside shade to YouTube popup thumbnails & players

// 3a-2. Final 30-Minute Imminent / Expiring Vivid Red Warning Stroke (JCV)
const MSD_IMMINENT_RED_ENABLED           = true;                             // EDITABLE: Master enable/disable vivid red border on final/incoming 30-min countdowns
const MSD_IMMINENT_RED_WINDOW_MIN        = 30;                               // EDITABLE: Countdown window in minutes (30 = final 30m of "UNTIL 6PM" or 30m before rise/set/onset)
const MSD_IMMINENT_RED_COLOR             = 'var(--msd-ctrl-loved-color, #ff3b3b)'; // EDITABLE: Signature vivid red used across apps ('#ff3b3b')
const MSD_IMMINENT_RED_ON_BANNERS        = true;                             // EDITABLE: Vivid red for final 30m before a banner expires ("UNTIL 6PM") or starts
const MSD_IMMINENT_RED_ON_SUN_MOON       = true;                             // EDITABLE: Vivid red for final 30m before Sunrise / Sunset / Moonrise / Moonset
const MSD_IMMINENT_RED_ON_RAIN           = true;                             // EDITABLE: Vivid red when an upcoming Row-2 Tulsa Rain hour starts within 30m
const MSD_IMMINENT_RED_ON_FREEZING_RAIN  = true;                             // EDITABLE: Vivid red when TC Freezing Rain starts or expires within 30m

// 4th Module Empty Slot (Leaves blank space where the 4th module will eventually show up) (JCV)
const MSD_EMPTY_SLOT_BG              = 'transparent';                    // EDITABLE: Set to 'rgba(255,255,255,0.015)' to preview faint ghost slot, or 'transparent' for pure blank space
const MSD_EMPTY_SLOT_STROKE_COLOR    = 'transparent';                    // EDITABLE: Set to 'rgba(255,255,255,0.08)' to outline blank slot, or 'transparent' for pure blank space

// 3b. Cell Referential Titles (Paired Underneath Each Dashboard Cell) (JCV)
const MSD_CELL_TITLE_FONT_STYLE      = 'wide';                           // EDITABLE: Font style ('wide', 'wide-light', 'wide-medium', 'euro', 'light')
const MSD_CELL_TITLE_COLOR           = '#ffffff';                        // EDITABLE: Cell title text color
const MSD_CELL_TITLE_OPACITY         = '0.55';                           // EDITABLE: Cell title opacity (o) (0.0 - 1.0)
const MSD_CELL_TITLE_ALIGN           = 'center';                         // EDITABLE: Text alignment ('center', 'left', 'right')
const MSD_CELL_TITLE_TRANSFORM       = 'uppercase';                      // EDITABLE: Text transform ('uppercase', 'none', 'capitalize')

const DESKTOP_CELL_TITLE_SIZE        = '1vw';                         // EDITABLE (d): Referential title font size on desktop
const DESKTOP_CELL_TITLE_KERNING     = '1vw';                         // EDITABLE (d): Referential title letter-spacing on desktop
const DESKTOP_CELL_TITLE_FIT_KERNING = '0.32vw';                      // EDITABLE (d): Loosened Stage-1 kerning for long fitted titles (never crushed to 0)
const DESKTOP_CELL_TITLE_SP_ABOVE    = '1.5vw';                         // EDITABLE (d): Exact sp above title (between cell card & title) on desktop
const DESKTOP_CELL_TITLE_SP_BELOW    = '1.80vw';                         // EDITABLE (d): Exact sp below title (before next row) on desktop

const MOBILE_CELL_TITLE_SIZE         = '1.33vw';                         // EDITABLE (m): Referential title font size on mobile
const MOBILE_CELL_TITLE_KERNING      = '.75vw';                         // EDITABLE (m): Referential title letter-spacing on mobile
const MOBILE_CELL_TITLE_FIT_KERNING  = '0.26vw';                        // EDITABLE (m): Loosened Stage-1 kerning for long fitted titles on mobile
const MOBILE_CELL_TITLE_SP_ABOVE     = '2vw';                         // EDITABLE (m): Exact sp above title (between cell card & title) on mobile
const MOBILE_CELL_TITLE_SP_BELOW     = '3.60vw';                         // EDITABLE (m): Exact sp below title (before next row) on mobile

// 4. Module #1: Version Number Module (JCV)
// CELL RULE: Text boxes are ink-trimmed (cap-to-baseline) so resizing fonts or Y-gaps stays centered in the cell as a whole
const MSD_VERSION_LABEL_TEXT         = 'MSD VERSION';                    // EDITABLE: Top label inside Version module
const MSD_VERSION_LABEL_FONT_STYLE   = 'light';                          // EDITABLE: Font style for version label ('light', 'euro-light', 'medium')
const MSD_VERSION_LABEL_COLOR        = 'rgba(255, 255, 255, 0.55)';      // EDITABLE: Color / o for version label
const MSD_VERSION_LABEL_KERNING      = '0.14vw';                         // EDITABLE: Letter-spacing for version label
const MSD_VERSION_LABEL_TRANSFORM    = 'uppercase';                      // EDITABLE: Text transform for version label
const MSD_VERSION_NUM_FONT_STYLE     = 'light';                          // EDITABLE: Font style for version number ('light', 'bold', 'euro-bold', 'medium')
const MSD_VERSION_NUM_COLOR          = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Driven by live Tulsa 10° temperature highlight color
const MSD_VERSION_NUM_LINE_HEIGHT    = '1';                              // EDITABLE: Base line-height (ink-trimmed automatically via CSS text-box-trim)
const MSD_VERSION_STROKE_COLOR       = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Module 1 resting border color (highlights in Tulsa temp color on hover/click)

const DESKTOP_VERSION_LABEL_SIZE         = '1.15vw';                         // EDITABLE (d): Version label size on desktop
const DESKTOP_VERSION_NUM_SIZE           = '8.50vw';                         // EDITABLE (d): Version number size on desktop
const DESKTOP_VERSION_NUM_KERNING        = '-.25vw';                         // EDITABLE (d): Kerning between version # characters on desktop
const DESKTOP_VERSION_NUM_KERNING_HYPHEN = '-.8vw';                        // EDITABLE (d): Kerning when version # contains '-' (e.g. 3-a) on desktop
const DESKTOP_VERSION_SP_BETWEEN         = '0vw';                            // EDITABLE (d): True ink-to-ink Y gap (0 = centered without MSD VERSION label)
const DESKTOP_VERSION_STACK_OFFSET_Y     = '0vw';                            // EDITABLE (d): Optional fine-tune Y nudge (0vw = mathematically centered)
const DESKTOP_VERSION_TRI_SIZE           = '1.35vw';                         // EDITABLE (d): N/E/S/W directional triangle width/height on desktop
const DESKTOP_VERSION_TRI_INSET          = '0.70vw';                         // EDITABLE (d): N/E/S/W triangle inset from cell edges on desktop

const MOBILE_VERSION_LABEL_SIZE          = '2.40vw';                         // EDITABLE (m): Version label size on mobile
const MOBILE_VERSION_NUM_SIZE            = '18.00vw';                        // EDITABLE (m): Version number size on mobile
const MOBILE_VERSION_NUM_KERNING         = '-.5vw';                          // EDITABLE (m): Kerning between version # characters on mobile
const MOBILE_VERSION_NUM_KERNING_HYPHEN  = '-1.88vw';                        // EDITABLE (m): Kerning when version # contains '-' (e.g. 3-a) on mobile
const MOBILE_VERSION_SP_BETWEEN          = '0vw';                            // EDITABLE (m): True ink-to-ink Y gap (0 = centered without MSD VERSION label)
const MOBILE_VERSION_STACK_OFFSET_Y      = '0vw';                            // EDITABLE (m): Optional fine-tune Y nudge (0vw = mathematically centered)
const MOBILE_VERSION_TRI_SIZE            = '2.50vw';                         // EDITABLE (m): N/E/S/W directional triangle width/height on mobile
const MOBILE_VERSION_TRI_INSET           = '1.30vw';                         // EDITABLE (m): N/E/S/W triangle inset from cell edges on mobile

// 5. Module #2: Date Module — Weather App Doppler Date Style ("Nov 21 Sat") (JCV)
const MSD_DATE_MONTH_FONT_STYLE      = 'light';                          // EDITABLE: Font style for 3-letter Month ('light')
const MSD_DATE_DAY_FONT_STYLE        = 'bold';                           // EDITABLE: Font style for numeric Day ('bold')
const MSD_DATE_WEEKDAY_FONT_STYLE    = 'light';                          // EDITABLE: Font style for 3-letter Weekday ('light')
const MSD_DATE_COLOR                 = '#ffffff';                        // EDITABLE: Date text color
const MSD_DATE_SCALE_X               = '0.90';                           // EDITABLE: Horizontal condensation scale (0.90 matches Weather Doppler date)
const MSD_DATE_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Module 2 border stroke color

const DESKTOP_DATE_FONT_SIZE         = '3.30vw';                         // EDITABLE (d): Date font size on desktop (fits 4-wide module)
const DESKTOP_DATE_KERNING           = '-0.18vw';                        // EDITABLE (d): Date letter-spacing on desktop
const DESKTOP_DATE_WORD_SP           = '0.60vw';                         // EDITABLE (d): Horizontal sp between Month, Day, and Weekday on desktop

const MOBILE_DATE_FONT_SIZE          = '6.40vw';                         // EDITABLE (m): Date font size on mobile (fits 2-wide module)
const MOBILE_DATE_KERNING            = '-0.31vw';                        // EDITABLE (m): Date letter-spacing on mobile
const MOBILE_DATE_WORD_SP            = '1.10vw';                         // EDITABLE (m): Horizontal sp between Month, Day, and Weekday on mobile

// 5b. Date Cell Moon Phase Backdrop (Circle-Framed, Lighten-Only, Centered Behind Date) (JCV)
const DESKTOP_DATE_MOON_HEIGHT       = '80%';                            // EDITABLE (d): Centered moon circle height (% of Date cell)
const MOBILE_DATE_MOON_HEIGHT        = '80%';                            // EDITABLE (m): Centered moon circle height (% of Date cell)
const MSD_DATE_MOON_OPACITY          = '0.80';                           // EDITABLE: General moon phase opacity (o) (0.0 - 1.0, starts at 80%)
const MSD_DATE_MOON_BLEND_MODE       = 'lighten';                        // EDITABLE: Blend mode ('lighten' = lighten-only)
const MSD_DATE_MOON_RING_COLOR       = 'rgba(255, 255, 255, 0.14)';      // EDITABLE: Circle frame ring color around moon phase
const DESKTOP_DATE_MOON_RING_WIDTH   = '0.10vw';                         // EDITABLE (d): Circle frame ring thickness on desktop
const MOBILE_DATE_MOON_RING_WIDTH    = '0.20vw';                         // EDITABLE (m): Circle frame ring thickness on mobile
const MSD_DATE_MOON_IMAGE_OFFSET     = 0;                                // EDITABLE: Calibration offset for 2moon01..2moon30.png (0 = exact astronomical phase)

// 6. Module #3: Time Module — Weather App Doppler Time Style ("1:48:25p") (JCV)
const MSD_TIME_HM_FONT_STYLE         = 'bold';                           // EDITABLE: Font style for Hours:Minutes ('bold')
const MSD_TIME_COLON_FONT_STYLE      = 'light';                          // EDITABLE: Font style for second colon ('light')
const MSD_TIME_SEC_FONT_STYLE        = 'mono';                           // EDITABLE: Font style for Seconds ('mono' = GT-Pressura-Mono-Light)
const MSD_TIME_AMPM_FONT_STYLE       = 'medium';                         // EDITABLE: Font style for 'a'/'p' suffix ('medium')
const MSD_TIME_COLOR                 = '#ffffff';                        // EDITABLE: Time text color
const MSD_TIME_AMPM_COLOR            = 'rgba(255, 255, 255, 0.80)';      // EDITABLE: 'a'/'p' suffix color
const MSD_TIME_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Module 3 border stroke color

const DESKTOP_TIME_HM_SIZE           = '3.50vw';                         // EDITABLE (d): Hours:Minutes font size on desktop
const DESKTOP_TIME_SEC_SIZE          = '2.21vw';                         // EDITABLE (d): Seconds font size on desktop (65% of original)
const DESKTOP_TIME_AMPM_SIZE         = '1.53vw';                         // EDITABLE (d): 'a'/'p' font size on desktop (65% of original)
const DESKTOP_TIME_HM_KERNING        = '-0.07vw';                        // EDITABLE (d): Hours:Minutes letter-spacing on desktop
const DESKTOP_TIME_SEC_KERNING       = '-0.13vw';                        // EDITABLE (d): Monospace seconds letter-spacing on desktop
const DESKTOP_TIME_AMPM_KERNING      = '-0.07vw';                        // EDITABLE (d): 'a'/'p' letter-spacing on desktop
const DESKTOP_TIME_SEC_SP_LEFT       = '0.20vw';                         // EDITABLE (d): sp before seconds ('54p') on desktop (+/-)
const DESKTOP_TIME_AMPM_SP_LEFT      = '0.04vw';                         // EDITABLE (d): sp before 'a'/'p' on desktop (+/-)

const MOBILE_TIME_HM_SIZE            = '6.80vw';                         // EDITABLE (m): Hours:Minutes font size on mobile
const MOBILE_TIME_SEC_SIZE           = '4.29vw';                         // EDITABLE (m): Seconds font size on mobile (65% of original)
const MOBILE_TIME_AMPM_SIZE          = '2.93vw';                         // EDITABLE (m): 'a'/'p' font size on mobile (65% of original)
const MOBILE_TIME_HM_KERNING         = '-0.14vw';                        // EDITABLE (m): Hours:Minutes letter-spacing on mobile
const MOBILE_TIME_SEC_KERNING        = '-0.25vw';                        // EDITABLE (m): Monospace seconds letter-spacing on mobile
const MOBILE_TIME_AMPM_KERNING       = '-0.13vw';                        // EDITABLE (m): 'a'/'p' letter-spacing on mobile
const MOBILE_TIME_SEC_SP_LEFT        = '0.40vw';                         // EDITABLE (m): sp before seconds ('54p') on mobile (+/-)
const MOBILE_TIME_AMPM_SP_LEFT       = '0.08vw';                         // EDITABLE (m): sp before 'a'/'p' on mobile (+/-)

// 6b. Time Cell Analog Circle Clock Backdrop (Centered Behind Digital Time, Clipped Inside Cell Stroke) (JCV)
const MSD_TIME_CLOCK_OPACITY         = '0.80';                           // EDITABLE: General clock opacity (o) as a unit to balance contrast behind white time text
const MSD_TIME_CLOCK_RING_OPACITY    = '0';                              // EDITABLE: Outer clock circle ring opacity (o) ('0' = completely invisible)
const MSD_TIME_CLOCK_TRACK_COLOR     = 'rgba(255, 255, 255, 0.2)';       // EDITABLE: Weather-app gray track ring & second-hand color
const MSD_TIME_CLOCK_HANDS_COLOR     = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Hour & minute hands (live Tulsa current temp color)
const MSD_TIME_CLOCK_STEM_FADE_STOP  = '20%';                            // EDITABLE: Fade from 0o at clock center to 100o over first 20% of radius
const MSD_TIME_CLOCK_SWEEP_SECONDS   = true;                             // EDITABLE: true = continuous smooth sweep second hand, false = 1-second tick

const DESKTOP_TIME_CLOCK_HEIGHT      = '80%';                            // EDITABLE (d): Base centered circle clock height (% of Time cell, matches Moon)
const DESKTOP_TIME_CLOCK_SCALE       = '2';                              // EDITABLE (d): Unit enlargement factor (e.g. '1', '1.35', '1.6' — centered, clipped by cell stroke)
const DESKTOP_TIME_CLOCK_RING_WIDTH  = '0';                              // EDITABLE (d): Outer circle ring stroke width (0 = hidden, 100x100 SVG units)
const DESKTOP_TIME_CLOCK_HAND_WIDTH  = '4.5';                            // EDITABLE (d): Hour & minute hand stem width (100x100 SVG units)
const DESKTOP_TIME_CLOCK_SEC_WIDTH   = '2';                              // EDITABLE (d): Second hand stem width (100x100 SVG units)
const DESKTOP_TIME_CLOCK_HOUR_INSET  = '1.5vw';                          // EDITABLE (d): Distance hour hand stops short of inside edge of cell stroke (all 360°)

const MOBILE_TIME_CLOCK_HEIGHT       = '80%';                            // EDITABLE (m): Base centered circle clock height (% of Time cell, matches Moon)
const MOBILE_TIME_CLOCK_SCALE        = '2';                              // EDITABLE (m): Unit enlargement factor (e.g. '1', '1.35', '1.6' — centered, clipped by cell stroke)
const MOBILE_TIME_CLOCK_RING_WIDTH   = '0';                              // EDITABLE (m): Outer circle ring stroke width (0 = hidden, 100x100 SVG units)
const MOBILE_TIME_CLOCK_HAND_WIDTH   = '4.5';                            // EDITABLE (m): Hour & minute hand stem width (100x100 SVG units)
const MOBILE_TIME_CLOCK_SEC_WIDTH    = '2';                              // EDITABLE (m): Second hand stem width (100x100 SVG units)
const MOBILE_TIME_CLOCK_HOUR_INSET   = '2.5vw';                          // EDITABLE (m): Distance hour hand stops short of inside edge of cell stroke (all 360°)

// 7. Module #4: Tulsa Temperature Odometer Cell ("°66°" Visual Centering at ~80% Height) (JCV)
const MSD_TULSA_REFRESH_MIN          = 1;                                // EDITABLE: Auto-refresh interval for live Tulsa temp, moon & weather advisories (minutes; GoDaddy proxy caches upstream so 1-min polling is free)
const MSD_TULSA_WX_LOCK_TOP_RIGHT    = true;                             // EDITABLE: true = keep Tulsa Temp at r1:c4 with Doppler/Tulsa popups tucked directly under it at r2:c4+; false = snap back to loose flow
const MSD_TEMP_FONT_STYLE            = 'bold';                           // EDITABLE: Very bold temperature font ('bold' = FiraSans-Black)
const MSD_TEMP_COLOR                 = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Driven by live Tulsa 10° temperature color
const MSD_TEMP_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_TEMP_ODOMETER_STEP_MS      = 280;                              // EDITABLE: Milliseconds per digit step (e.g. 0->5 takes 5 * 280ms = 1400ms)
const MSD_TEMP_ODOMETER_MIN_MS       = 500;                              // EDITABLE: Minimum roll duration (ms) for 1-step moves (e.g. 0->1)
const MSD_TEMP_ODOMETER_STAGGER_MS   = 140;                              // EDITABLE: Stagger between odometer digits (ms)
const MSD_TEMP_ODOMETER_EASING       = 'cubic-bezier(0.35, 0.05, 0.25, 1)'; // EDITABLE: Smooth mechanical roll easing
const MSD_TEMP_DRUM_MASK             = 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.4) 10%, black 25%, black 75%, rgba(0, 0, 0, 0.4) 90%, transparent 100%)'; // EDITABLE: Weather-app subtle top/bottom recessed odometer drum shading

const DESKTOP_TEMP_FONT_SIZE         = '10.4vw';                         // EDITABLE (d): ~80% cell height bold temperature on desktop
const DESKTOP_TEMP_KERNING           = '-0.75vw';                        // EDITABLE (d): Horizontal sp between odometer digits on desktop (+/-)
const DESKTOP_TEMP_DEG_KERNING       = '-0.55vw';                        // EDITABLE (d): Horizontal sp between ° symbols and digits on desktop (+/-)
const DESKTOP_TEMP_DEG_SIZE          = '7.2vw';                          // EDITABLE (d): Degree symbol (°) size on desktop
const DESKTOP_TEMP_DEG_OFFSET_Y      = '-0.86vw';                        // EDITABLE (d): Vertical alignment of ° symbol on desktop (vw)

const MOBILE_TEMP_FONT_SIZE          = '21.5vw';                         // EDITABLE (m): ~80% cell height bold temperature on mobile
const MOBILE_TEMP_KERNING            = '-1.50vw';                        // EDITABLE (m): Horizontal sp between odometer digits on mobile (+/-)
const MOBILE_TEMP_DEG_KERNING        = '-1.10vw';                        // EDITABLE (m): Horizontal sp between ° symbols and digits on mobile (+/-)
const MOBILE_TEMP_DEG_SIZE           = '14.5vw';                         // EDITABLE (m): Degree symbol (°) size on mobile
const MOBILE_TEMP_DEG_OFFSET_Y       = '-1.74vw';                        // EDITABLE (m): Vertical alignment of ° symbol on mobile (vw)

// 8. Spontaneous Popup Cell: High Wind (>= 25 mph) — Joins Slot #1 & Shifts Other Cells Down (JCV)
const MSD_WIND_POPUP_THRESHOLD_MPH   = 25;                               // EDITABLE: Wind mph threshold to spontaneously pop up cell
const MSD_WIND_GUST_DELTA_MPH        = 5;                                // EDITABLE: Gusts >= (wind + 5) switches title from 'mph' to 'XX mph Gusts'
const MSD_WIND_TEST_MODE             = false;                             // EDITABLE: Set true to preview Wind popup now; false for live Tulsa wind only
const MSD_WIND_TEST_SPEED            = 28;                               // EDITABLE: Simulated wind mph when MSD_WIND_TEST_MODE = true
const MSD_WIND_TEST_GUST             = 45;                               // EDITABLE: Simulated gust mph (try 45 for '45 mph Gusts', or 30 for 'mph')
const MSD_WIND_TEST_DEG              = 215;                              // EDITABLE: Simulated 360° wind stem direction (0=N, 90=E, 180=S, 270=W)

const MSD_WIND_FONT_STYLE            = 'bold';                           // EDITABLE: Matches Temperature cell very bold font
const MSD_WIND_COLOR                 = 'var(--msd-highlight-color-minus10, #0f62fe)'; // EDITABLE: Wind mph numeral (live Tulsa temp - 10° color to differentiate from main Temp)
const MSD_WIND_STEM_COLOR            = 'var(--msd-highlight-color-plus10, #0f62fe)'; // EDITABLE: 360° off-camera wind stem (live Tulsa temp + 10° color)
const MSD_WIND_STEM_OPACITY          = '1';                              // EDITABLE: Wind stem opacity (o) (1 = 100o)
const MSD_WIND_STEM_FADE_STOP        = '20%';                            // EDITABLE: Distance from center (0o) to full opacity along wind stem
const DESKTOP_WIND_FONT_SIZE         = '10.4vw';                         // EDITABLE (d): Matches Temperature cell big bold mph digits
const DESKTOP_WIND_KERNING           = '-0.55vw';                        // EDITABLE (d): Kerning between mph digits on desktop
const DESKTOP_WIND_STEM_WIDTH        = '0.55vw';                         // EDITABLE (d): Wind direction stem thickness on desktop
const MOBILE_WIND_FONT_SIZE          = '21.5vw';                         // EDITABLE (m): Matches Temperature cell big bold mph digits
const MOBILE_WIND_KERNING            = '-1.10vw';                        // EDITABLE (m): Kerning between mph digits on mobile
const MOBILE_WIND_STEM_WIDTH         = '1.10vw';                         // EDITABLE (m): Wind direction stem thickness on mobile

// 9. Module #5: Live Sun Sizzle Movie (NOAA GOES-19 SUVI Fe195 — Ever-Updated) (JCV)
const MSD_SUN_SIZZLE_ENABLED         = true;                             // EDITABLE: Enable/disable live Sun Sizzle movie
const MSD_SUN_SIZZLE_BAND            = 'Fe195';                          // EDITABLE: NOAA SUVI band ('Fe195' bronze, 'Fe094' blue, 'He304' red)
const MSD_SUN_SIZZLE_PLAYBACK_MODE   = 'pingpong';                       // EDITABLE: 'pingpong' (forward & back) or 'forward' (loop)
const MSD_SUN_SIZZLE_PAUSE_END_MS    = 150;                              // EDITABLE: Pause (ms) at turnaround ends before reversing
const MSD_SUN_SIZZLE_AUTO_REFRESH_MIN = 3;                               // EDITABLE: Auto-fetch fresh NOAA frames every N minutes
const MSD_SUN_OPACITY                = '1';                              // EDITABLE: Sun movie opacity (o) (0.0 - 1.0)
const MSD_SUN_BLEND_MODE             = 'lighten';                        // EDITABLE: Lighten-only blend mode ('lighten' matches Weather app)
const MSD_SUN_HOVER_BG               = '#000000';                        // EDITABLE: Sun cell background color on hover (black for full solar contrast)
const MSD_SUN_STROKE_COLOR           = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_SUN_ZOOM_STEP_PERCENT      = 50;                               // EDITABLE: % increase/decrease per +/- click (exact reversible steps: 100%, 150%, 200%...550%)
const MSD_SUN_ZOOM_MAX_STEPS         = 9;                                // EDITABLE: Max + zoom clicks (9 steps @ 50% = 550%)

const DESKTOP_SUN_HEIGHT             = '112%';                           // EDITABLE (d): Default & minimum sun diameter (% of cell height)
const DESKTOP_SUN_INNER_SCALE        = '108%';                           // EDITABLE (d): Inner image zoom (% of circle) to crop NOAA corner watermark
const DESKTOP_SUN_RESOLUTION         = '1200x1200';                      // EDITABLE (d): NOAA SUVI resolution ('1200x1200' max, '600x600' mid, '300x300' low)
const DESKTOP_SUN_FETCH_LENGTH       = 720;                              // EDITABLE (d): NOAA historical buffer length (60 = ~1 hr, 720 = ~12 hrs)
const DESKTOP_SUN_FRAME_STEP         = 5;                                // EDITABLE (d): Frame cadence step (matches Weather app Sun Sizzle)
const DESKTOP_SUN_FRAME_COUNT        = 144;                              // EDITABLE (d): Max stepped frames in loop
const DESKTOP_SUN_FPS                = 16;                               // EDITABLE (d): Playback speed (FPS)
const DESKTOP_SUN_CROSSFADE_MS       = 50;                               // EDITABLE (d): Smooth cross-fade between frames (ms)
const DESKTOP_SUN_BTN_SIZE           = '1.65vw';                         // EDITABLE (d): +/- zoom button square size on desktop
const DESKTOP_SUN_BTN_FONT_SIZE      = '1.10vw';                         // EDITABLE (d): +/- symbol size on desktop
const DESKTOP_SUN_BTN_GAP            = '0.40vw';                         // EDITABLE (d): Spacing between - and + buttons on desktop
const DESKTOP_SUN_BTN_OFFSET         = '0.65vw';                         // EDITABLE (d): Inset from lower-right corner of cell on desktop

const MOBILE_SUN_HEIGHT              = '112%';                           // EDITABLE (m): Default & minimum sun diameter (% of cell height)
const MOBILE_SUN_INNER_SCALE         = '108%';                           // EDITABLE (m): Inner image zoom (% of circle) to crop NOAA corner watermark
const MOBILE_SUN_RESOLUTION          = '600x600';                        // EDITABLE (m): NOAA SUVI resolution ('1200x1200' max, '600x600' mid, '300x300' low)
const MOBILE_SUN_FETCH_LENGTH        = 720;                              // EDITABLE (m): NOAA historical buffer length (720 = ~12 hrs)
const MOBILE_SUN_FRAME_STEP          = 5;                                // EDITABLE (m): Frame cadence step
const MOBILE_SUN_FRAME_COUNT         = 144;                              // EDITABLE (m): Max stepped frames in loop
const MOBILE_SUN_FPS                 = 16;                               // EDITABLE (m): Playback speed (FPS)
const MOBILE_SUN_CROSSFADE_MS        = 50;                               // EDITABLE (m): Smooth cross-fade between frames (ms)
const MOBILE_SUN_BTN_SIZE            = '3.60vw';                         // EDITABLE (m): +/- zoom button square size on mobile
const MOBILE_SUN_BTN_FONT_SIZE       = '2.35vw';                         // EDITABLE (m): +/- symbol size on mobile
const MOBILE_SUN_BTN_GAP             = '0.85vw';                         // EDITABLE (m): Spacing between - and + buttons on mobile
const MOBILE_SUN_BTN_OFFSET          = '1.30vw';                         // EDITABLE (m): Inset from lower-right corner of cell on mobile

// 10. Module #6: Silver Age Comic Cover of the Day (2-Wide, Natural Height, Movies-App BlowGlow & Color Shift) (JCV)
const MSD_COMIC_ENABLED              = true;                             // EDITABLE: Enable/disable Comic Cover of the Day cell
const MSD_COMIC_HERO_DEFAULT_ON      = true;                             // EDITABLE: Default On/Off state for double-wide comic hero cell
const MSD_COMIC_PROXY_URL            = 'https://randymillerportfolio.com/api/comic-cover-proxy.php'; // EDITABLE: GoDaddy cached Comic Vine proxy
const MSD_COMIC_JSON_URL             = './data/comic-covers.json';       // EDITABLE: Curated alphabetical Silver Age ranges JSON
const MSD_COMIC_SF_MAG_ENABLED       = true;                             // EDITABLE: Include 1955-1980 Science Fiction magazines (Analog, Astounding, Amazing, Galaxy, If, F&SF, Fantastic, Omni, etc.)
const MSD_COMIC_SF_MAG_JSON_URL      = './data/sf-magazines.json';       // EDITABLE: Verified 1955-1980 SF magazine cover manifest (Omni: full 1978-1995 run)
const MSD_COMIC_MAGAZINE_ISSUE_WEIGHT = 0.5;                             // EDITABLE: Per-issue ticket weight for ALL magazines (Creepy, Eerie, Cinefantastique, Starlog, Heavy Metal, Savage Sword, etc.; 0.5 = half ticket vs 1x Marvel comic; ! whitelists keep full 4x)
const MSD_COMIC_SF_MAG_ISSUE_WEIGHT  = MSD_COMIC_MAGAZINE_ISSUE_WEIGHT;  // EDITABLE: Alias kept synced with MSD_COMIC_MAGAZINE_ISSUE_WEIGHT
const MSD_COMIC_ROMANCE_ISSUE_WEIGHT = 0.125;                            // EDITABLE: Per-issue ticket weight for unwhitelisted Romance / Teen-Romance comics (0.125 = 1/8x; ! whitelists keep full 4x)
const MSD_COMIC_WESTERN_ISSUE_WEIGHT = 0.125;                            // EDITABLE: Per-issue ticket weight for unwhitelisted Western comics (0.125 = 1/8x; ! whitelists keep full 4x)
const MSD_COMIC_WAR_ISSUE_WEIGHT     = 0.5;                              // EDITABLE: Per-issue ticket weight for unwhitelisted War comics (0.5 = 1/2x; ! whitelists keep full 4x)
const MSD_COMIC_OMNI_MAX_YEAR        = 1995;                             // EDITABLE: End-year cutoff for Omni magazine covers (1995 = full print duration; lower e.g. 1985 to trim later years)
const MSD_COMIC_AUTO_ADVANCE_SEC     = 60;                               // EDITABLE: Seconds between automatic random cover advances (60 = '1 MINUTE' toggle label)
const MSD_COMIC_NO_DUP_HISTORY_SIZE  = 30;                               // EDITABLE: Prevent repeats within the last N displayed covers
const MSD_COMIC_DC_ISSUE_WEIGHT      = 2;                                // EDITABLE: Per-issue weight multiplier for DC titles (2 = every DC issue has 2x odds of every Marvel issue)
const MSD_COMIC_WHITELIST_ISSUE_WEIGHT = 4;                              // EDITABLE: Superseding per-issue weight for any whitelisted GREAT cover in ALL mode (4x regardless of publisher)
const MSD_COMIC_COLOR_SHIFT_MS       = 1500;                             // EDITABLE: Movies-app 360° hue-rotate crossfade duration (ms)
const MSD_COMIC_TITLE_ANIM_ENABLED   = true;                             // EDITABLE: true = kerning->0 + 80% condense cross-dissolve, false = instant swap
const MSD_COMIC_TITLE_ANIM_MS        = 950;                              // EDITABLE: Total duration (ms) of comic title condense/overlap/expand transition
const MSD_COMIC_DEFAULT_DC_IMG       = './img/d-default-comic-dc.jpg';   // EDITABLE: Custom filler cover when a DC issue has no real scan
const MSD_COMIC_DEFAULT_MARVEL_IMG   = './img/d-default-comic-marvel.jpg'; // EDITABLE: Custom filler cover when a Marvel issue has no real scan
const MSD_COMIC_STROKE_COLOR         = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_COMIC_GLOW_SCALE           = '1.12';                           // EDITABLE: External BlowGlow scale (matches Movies app 1.12)
const MSD_COMIC_GLOW_SATURATION      = '1.4';                            // EDITABLE: External BlowGlow saturation (matches Movies app 1.4)
const MSD_COMIC_GLOW_BRIGHTNESS      = '1.2';                            // EDITABLE: External BlowGlow brightness (matches Movies app 1.2)
const MSD_COMIC_GLOW_BLEND_MODE      = 'lighten';                        // EDITABLE: External BlowGlow blend mode (matches Movies app lighten)
const DESKTOP_COMIC_GLOW_BLUR        = '3.0vw';                          // EDITABLE (d): External BlowGlow blur radius on desktop
const DESKTOP_COMIC_GLOW_OPACITY     = '0.85';                           // EDITABLE (d): External BlowGlow opacity on desktop
const DESKTOP_COMIC_TITLE_LINE_HEIGHT = '1.6';                           // EDITABLE (d): Line-height for 2-line comic cell title on desktop
const DESKTOP_COMIC_ROW_SPAN          = '4';                             // EDITABLE (d): Exact standard cell-row height of centered comic cover (2 wide x 4 tall)
const DESKTOP_COMIC_REMASTER_DOT_SIZE  = '0.62vw';                       // EDITABLE (d): Remastered-cover lower-left yellow dot diameter on desktop
const DESKTOP_COMIC_REMASTER_DOT_INSET = '0.75vw';                       // EDITABLE (d): Exact inset of remastered yellow dot from lower-left inner border corner on desktop
const MOBILE_COMIC_GLOW_BLUR         = '4.5vw';                          // EDITABLE (m): External BlowGlow blur radius on mobile
const MOBILE_COMIC_GLOW_OPACITY      = '0.85';                           // EDITABLE (m): External BlowGlow opacity on mobile
const MOBILE_COMIC_TITLE_LINE_HEIGHT = '1.6';                            // EDITABLE (m): Line-height for 2-line comic cell title on mobile
const MOBILE_COMIC_REMASTER_DOT_SIZE  = '1.25vw';                        // EDITABLE (m): Remastered-cover lower-left yellow dot diameter on mobile
const MOBILE_COMIC_REMASTER_DOT_INSET = '1.45vw';                        // EDITABLE (m): Exact inset of remastered yellow dot from lower-left inner border corner on mobile

// 11. Module #7: Comic Controller Cell (Toggles & Switches for Comic Hero Frame) (JCV)
const MSD_CTRL_LABEL_FONT_STYLE      = 'wide';                           // EDITABLE: Toggle row label font style
const MSD_CTRL_LABEL_COLOR           = 'rgba(255, 255, 255, 0.78)';      // EDITABLE: Toggle row label color
const MSD_CTRL_TRACK_OFF_BG          = 'rgba(255, 255, 255, 0.16)';      // EDITABLE: Toggle switch track color when OFF
const MSD_CTRL_TRACK_ON_BG           = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Toggle switch track color when ON (live Tulsa temp color)
const MSD_CTRL_THUMB_COLOR           = '#ffffff';                        // EDITABLE: Toggle switch thumb knob color
const MSD_CTRL_LIKED_COLOR           = '#3b9eff';                        // EDITABLE: Bright blue '!' color for Liked whitelist (stage 1)
const MSD_CTRL_LOVED_COLOR           = '#ff3b3b';                        // EDITABLE: Bright red '!' color for Super/Loved whitelist (stage 2)
const MSD_CTRL_BLACKBALL_STROKE_COLOR = 'rgba(255, 255, 255, 0.85)';     // EDITABLE: White outline color on Blackball button so it reads clearly on dark bg
const DESKTOP_CTRL_BLACKBALL_STROKE  = '0.12vw';                         // EDITABLE (d): White stroke outline width on Blackball button on desktop
const MOBILE_CTRL_BLACKBALL_STROKE   = '0.26vw';                         // EDITABLE (m): White stroke outline width on mobile
const MSD_ENGINE_LIGHT_UNLIT_COLOR   = 'rgba(0, 0, 0, 0.30)';            // EDITABLE: Unlit engine-light text color (30% darken black)
const MSD_ENGINE_LIGHT_UNLIT_BG      = 'rgba(0, 0, 0, 0.16)';            // EDITABLE: Unlit recessed engine-light lens background
const MSD_ENGINE_LIGHT_UNLIT_BORDER  = 'rgba(0, 0, 0, 0.28)';            // EDITABLE: Unlit engine-light bezel border
const MSD_ENGINE_LIGHT_LIT_COLOR     = '#ff3b3b';                        // EDITABLE: Lit engine-light red text color
const MSD_ENGINE_LIGHT_LIT_BG        = 'rgba(255, 36, 36, 0.15)';        // EDITABLE: Lit engine-light warm red lens background
const MSD_ENGINE_LIGHT_LIT_BORDER    = 'rgba(255, 59, 59, 0.55)';        // EDITABLE: Lit engine-light red bezel border
const MSD_ENGINE_LIGHT_LIT_GLOW      = '0 0 0.35vw rgba(255, 59, 59, 0.92), 0 0 0.95vw rgba(255, 36, 36, 0.65)'; // EDITABLE: Lit engine-light LED glow
const DESKTOP_CTRL_LABEL_SIZE        = '0.88vw';                         // EDITABLE (d): Toggle label font size on desktop
const DESKTOP_CTRL_LABEL_KERNING     = '0.14vw';                         // EDITABLE (d): Toggle label kerning on desktop--
const DESKTOP_CTRL_ROW_SP            = '0.32vw';                         // EDITABLE (d): Vertical spacing between the 4 controller rows on desktop (+/-)
const DESKTOP_CTRL_SWITCH_W          = '2.90vw';                         // EDITABLE (d): Toggle switch pill width on desktop
const DESKTOP_CTRL_SWITCH_H          = '1.50vw';                         // EDITABLE (d): Toggle switch pill height on desktop
const DESKTOP_CTRL_TOGGLE_SP         = '0.75vw';                         // EDITABLE (d): Horizontal spacing between label & switch on desktop (+/-)
const DESKTOP_CTRL_BTN_SIZE          = '1.95vw';                         // EDITABLE (d): Arrow, C, Whiteball & Blackball button diameter on desktop
const DESKTOP_CTRL_BTN_GAP               = '0.45vw';                     // EDITABLE (d): Horizontal spacing between paired buttons on desktop (+/-)
const DESKTOP_CTRL_TIMER_DOT_SIZE        = '1.60vw';                     // EDITABLE (d): Subject-pointing countdown triangle base span along stroke on desktop
const DESKTOP_CTRL_TIMER_TRI_LENGTH      = '1.40vw';                     // EDITABLE (d): Subject-pointing countdown triangle pointer length on desktop
const DESKTOP_CTRL_TIMER_OUTWARD_OFFSET  = '0vw';                        // EDITABLE (d): +/- outward shift from stroke centerline ('0vw' = centered overlapping stroke)
const DESKTOP_CTRL_TIMER_SHADOW          = 'drop-shadow(0 0.14vw 0.28vw rgba(0, 0, 0, 0.58))'; // EDITABLE (d): Modest shadow on countdown triangle on desktop
const MOBILE_CTRL_LABEL_SIZE             = '1.85vw';                     // EDITABLE (m): Toggle label font size on mobile
const MOBILE_CTRL_LABEL_KERNING          = '0.24vw';                     // EDITABLE (m): Toggle label kerning on mobile
const MOBILE_CTRL_ROW_SP                 = '0.70vw';                     // EDITABLE (m): Vertical spacing between the 4 controller rows on mobile (+/-)
const MOBILE_CTRL_SWITCH_W               = '6.00vw';                     // EDITABLE (m): Toggle switch pill width on mobile
const MOBILE_CTRL_SWITCH_H               = '3.10vw';                     // EDITABLE (m): Toggle switch pill height on mobile
const MOBILE_CTRL_TOGGLE_SP              = '1.50vw';                     // EDITABLE (m): Horizontal spacing between label & switch on mobile (+/-)
const MOBILE_CTRL_BTN_SIZE               = '4.10vw';                     // EDITABLE (m): Arrow, C, Whiteball & Blackball button diameter on mobile
const MOBILE_CTRL_BTN_GAP                = '0.95vw';                     // EDITABLE (m): Horizontal spacing between paired buttons on mobile (+/-)
const MOBILE_CTRL_TIMER_DOT_SIZE         = '3.00vw';                     // EDITABLE (m): Subject-pointing countdown triangle base span along stroke on mobile
const MOBILE_CTRL_TIMER_TRI_LENGTH       = '2.60vw';                     // EDITABLE (m): Subject-pointing countdown triangle pointer length on mobile
const MOBILE_CTRL_TIMER_OUTWARD_OFFSET   = '0vw';                        // EDITABLE (m): +/- outward shift from stroke centerline ('0vw' = centered overlapping stroke)
const MOBILE_CTRL_TIMER_SHADOW           = 'drop-shadow(0 0.28vw 0.56vw rgba(0, 0, 0, 0.58))'; // EDITABLE (m): Modest shadow on countdown triangle on mobile
const MSD_CTRL_TIMER_DOT_COLOR           = 'var(--msd-highlight-color-minus10, #0f62fe)'; // EDITABLE: Countdown triangle fill (live Tulsa temp - 10° color)

// 12. Companion Hosted App URLs & Module #8: Movies Hero Cell (JCV)
const MSD_WEATHER_APP_URL             = 'https://randymillerportfolio.com/weather/'; // EDITABLE: Weather app URL (opened in same tab on TEMP click)
const MSD_MOVIES_APP_URL              = 'https://randymillerportfolio.com/movies/';  // EDITABLE: Movies app URL (opened in same tab on MOVIES click)
const MSD_MOVIE_HERO_ENABLED          = true;                             // EDITABLE: Enable/disable horizontal hero movie cell
const MSD_MOVIE_HERO_CYCLE_SEC        = 45;                               // EDITABLE: Seconds between hero movie swaps (0 = stay on initial hero)
const MSD_MOVIE_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const DESKTOP_MOVIE_TITLE_LINE_HEIGHT = '1.35';                           // EDITABLE (d): Line-height for 1-to-3-line movie title on desktop
const DESKTOP_MOVIE_TITLE_MAX_LINES   = '3';                              // EDITABLE (d): Max lines before '...' cutoff (image shortens automatically on 2nd/3rd line)
const MOBILE_MOVIE_TITLE_LINE_HEIGHT  = '1.35';                           // EDITABLE (m): Line-height for 1-to-3-line movie title on mobile
const MOBILE_MOVIE_TITLE_MAX_LINES    = '3';                              // EDITABLE (m): Max lines before '...' cutoff on mobile
const DESKTOP_MOVIE_STREAMER_SP_ABOVE = '1.5vw';                          // EDITABLE (d): Space above streamer badge row underneath title (+/-)
const MOBILE_MOVIE_STREAMER_SP_ABOVE  = '4.0vw';                          // EDITABLE (m): Space above streamer badge row underneath title (+/-)
const DESKTOP_MOVIE_STREAMER_SIZE     = '4.2vw';                          // EDITABLE (d): Master streamer badge size (scales box, stroke, radius, gap, logo & slash together)
const MOBILE_MOVIE_STREAMER_SIZE      = '9.5vw';                          // EDITABLE (m): Master streamer badge size (scales box, stroke, radius, gap, logo & slash together)
const MSD_MOVIE_STREAMER_STROKE_COLOR = 'red';                            // EDITABLE: Streamer badge border & not-streaming slash color (matches Movies app)
const MSD_MOVIE_STREAMER_OPACITY      = '1';                              // EDITABLE: Streamer badge opacity (0-1)
const MSD_MOVIE_NOT_STREAMING_STROKE_MULT = '2';                          // EDITABLE: Multiplier for NO-STREAMER square border & diagonal slash thickness (2 = double)
const MSD_MOVIE_TITLE_ANIM_ENABLED    = true;                             // EDITABLE: true = kerning->0 + 80% condense cross-dissolve, false = instant swap
const MSD_MOVIE_TITLE_ANIM_MS         = 950;                              // EDITABLE: Total duration (ms) of title condense/overlap/expand transition

// 11b. Module #10: AMC 20 (#1 Ranked Movie at AMC Southroads 20 Tulsa) (JCV)
const MSD_AMC20_ENABLED               = true;                             // EDITABLE: Enable/disable AMC 20 #1 movie visual cell
const MSD_AMC20_PROXY_URL             = 'https://randymillerportfolio.com/movies/amc20.php'; // EDITABLE: GoDaddy AMC 20 showtimes proxy (15-min cache)
const MSD_AMC20_PLF_WEIGHT            = 2.0;                              // EDITABLE: 2x bias multiplier for PLF showings (matches Movies app)
const MSD_AMC20_REFRESH_MIN           = 15;                               // EDITABLE: Auto-refresh interval (minutes; matches amc20.php 15-min cache)
// 10b. Module #16: MARS NOW (near-live NASA rover photos, switchable channels) (JCV)
const MSD_PANELS_ENABLED              = true;                             // EDITABLE: Enable/disable local Comic Panels cell (img/panels/)
const MSD_PANELS_TITLE                = 'PANELS';                         // EDITABLE: Cell title under Panels gallery (rename anytime)
const MSD_PANELS_KB_INTENSITY         = 1.35;                             // EDITABLE: Heavy orientation-aware Ken Burns dial (higher = bolder zoom/pan/tilt)
const MSD_PANELS_SWEEP_MS             = 22000;                            // EDITABLE: Base Ken Burns sweep duration (ms)
const MSD_PANELS_CYCLE_SEC            = 52;                               // EDITABLE: Seconds per panel before crossfading to next random panel
const MSD_PANELS_DRAMATIC_CHANCE      = 0.10;                             // EDITABLE: Hawaii 5-0 dramatic speed zoom chance (0.10 = 10%, 0 = completely off)

const MSD_PICTURES_ENABLED            = true;                             // EDITABLE: Enable/disable local Pictures cell (img/pictures/)
const MSD_PICTURES_TITLE              = 'PICTURES';                       // EDITABLE: Cell title under Pictures gallery (rename anytime)
const MSD_PICTURES_KB_INTENSITY       = 2.7;                              // EDITABLE: Heavy orientation-aware Ken Burns dial (200% deeper close-up for high-res photos)
const MSD_PICTURES_MAX_SCALE_CAP      = 4.2;                              // EDITABLE: High-res close-up zoom ceiling (clamped to native resolution)
const MSD_PICTURES_SWEEP_MS           = 22000;                            // EDITABLE: Base Ken Burns sweep duration (ms)
const MSD_PICTURES_CYCLE_SEC          = 52;                               // EDITABLE: Seconds per picture before crossfading to next random picture
const MSD_PICTURES_DRAMATIC_CHANCE    = 0.10;                             // EDITABLE: Hawaii 5-0 dramatic speed zoom chance (0.10 = 10%, 0 = completely off)
const MSD_PICTURES_CATALOG_REFRESH_MS = 60000;                            // EDITABLE: Passively re-check data/pictures.json (ms) so folder changes appear automatically

const MSD_MARS_ENABLED                = true;                             // EDITABLE: Mars Now cell (steady on; popup behavior can come later)
const MSD_MARS_ROTATE_SEC             = 16;                               // EDITABLE: Seconds each photo stays up before the next crossfades in
const MSD_MARS_AUTO_CYCLE_MIN        = 3;                                // EDITABLE: In "1-4" auto mode, minutes before switching to the next channel
const MSD_MARS_REFRESH_MIN            = 30;                               // EDITABLE: Re-check NASA for newer photos every N minutes
const MSD_MARS_PHOTOS_PER_CHANNEL     = 20;                               // EDITABLE: Photos sampled per channel from NASA's latest batch
const MSD_KB_MIN_SCALE                = 1.22;                             // EDITABLE: Ken Burns (Mars + Space photo cells, same math as the Movies app) minimum zoom; high enough to hide tilts
const MSD_KB_MAX_SCALE                = 1.55;                             // EDITABLE: Ken Burns maximum random zoom
const MSD_KB_DESIRED_PAN              = 22;                               // EDITABLE: Ken Burns desired pan % (auto-clamped per zoom so no black edges ever show)
const MSD_KB_DURATION_MS              = 25000;                            // EDITABLE: Length of each Ken Burns sweep in ms (Movies app = 25000); a new sweep chains on right after
const MSD_KB_TILT_PROBABILITY         = 0.15;                             // EDITABLE: Chance a sweep includes a resolving camera tilt
const MSD_KB_MAX_TILT                 = 3.0;                              // EDITABLE: Maximum tilt in degrees
const MSD_MARS_KEN_BURNS_ZOOM         = 1.14;                             // EDITABLE: Slow cinematic push-in scale (1 = off)
const MSD_APOD_ENABLED                = true;                             // EDITABLE: NASA Astronomy Picture of the Day cell (today + 2 random archive picks; NASA Science APOD REST API, no key needed)
const MSD_APOD_ROTATE_MIN             = 3;                                // EDITABLE: Minutes between Today -> random -> random -> Today ...
const MSD_APOD_HOVER_TITLE_COLOR      = '#ffffff';                        // EDITABLE: Hover title text color
const MSD_APOD_HOVER_TITLE_SHADOW     = '0 0.12vw 0.45vw rgba(0, 0, 0, 0.9), 0 0 0.9vw rgba(0, 0, 0, 0.55)'; // EDITABLE: Hover title shadow (same as the thumbnail time overlays)
const MSD_APOD_HOVER_TITLE_SCRIM      = 'radial-gradient(closest-side, rgba(0, 0, 0, 0.22) 0%, rgba(0, 0, 0, 0.08) 55%, rgba(0, 0, 0, 0) 100%)'; // EDITABLE: Soft dark halo behind the title ('none' to disable)
const MSD_APOD_HOVER_TITLE_GROWTH     = 1.0;                             // EDITABLE: Extra title size per cell step (1.0 = scales exactly with the cell: 2x2 = 2x, 3x3 = 3x, 4x4 = 4x)
const DESKTOP_APOD_HOVER_TITLE_SIZE   = '1.55vw';                         // EDITABLE (d): Hover title font size on desktop
const DESKTOP_APOD_HOVER_SUB_SIZE     = '0.72vw';                         // EDITABLE (d): Hover date line font size on desktop
const MOBILE_APOD_HOVER_TITLE_SIZE    = '3.40vw';                         // EDITABLE (m): Hover title font size on mobile
const MOBILE_APOD_HOVER_SUB_SIZE      = '1.60vw';                         // EDITABLE (m): Hover date line font size on mobile
const MSD_MARS_STROKE_COLOR           = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color
const MSD_MARS_MONO_FILTER            = 'sepia(0.62) saturate(1.7) hue-rotate(-14deg) contrast(1.06) brightness(0.98)'; // EDITABLE: Copper tint for black & white cameras ('none' to disable)
const MSD_MARS_CAPTION_COLOR          = 'rgba(255, 255, 255, 0.82)';      // EDITABLE: Sol / Mars clock caption color
const MSD_MARS_BTN_COLOR              = 'rgba(255, 255, 255, 0.55)';      // EDITABLE: Channel button resting color (brightens on hover)
const DESKTOP_MARS_CAPTION_SIZE       = '0.80vw';                         // EDITABLE (d): Caption font size on desktop
const DESKTOP_MARS_BTN_SIZE           = '0.85vw';                         // EDITABLE (d): Channel button font size on desktop
const DESKTOP_MARS_EDGE_INSET         = '0.55vw';                         // EDITABLE (d): Caption / button inset from the cell edge on desktop
const MOBILE_MARS_CAPTION_SIZE        = '1.70vw';                         // EDITABLE (m): Caption font size on mobile
const MOBILE_MARS_BTN_SIZE            = '1.90vw';                         // EDITABLE (m): Channel button font size on mobile
const MOBILE_MARS_EDGE_INSET          = '1.20vw';                         // EDITABLE (m): Caption / button inset from the cell edge on mobile
const MSD_MARS_CHANNELS = [                                               // EDITABLE: Channel list (rover, camera label, NASA mission feed, camera regex, mono = B&W camera)
  { rover: 'CURIOSITY',    camera: 'MASTCAM', mission: 'msl',      instrument: '^MAST_',    mono: false, slideshow: false }, // slideshow:false = starts OUT of the 1-4 auto slideshow (red circle); toggle it back in with the circle button
  { rover: 'PERSEVERANCE', camera: 'NAVCAM',  mission: 'mars2020', instrument: '^NAVCAM_',  mono: true  },
  { rover: 'CURIOSITY',    camera: 'NAVCAM',  mission: 'msl',      instrument: '^NAV_',     mono: true  },
  { rover: 'PERSEVERANCE', camera: 'HAZCAM',  mission: 'mars2020', instrument: 'HAZCAM',    mono: true  }
];
const MSD_AMC20_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)

// 11c. Modules #11 & #12: Live Downtown Tulsa SkyCams (NewsOn6 / WetMet HD Streams) (JCV)
//      Other Tulsa UIDs ready to swap anytime:
//        - Tulsa Intl. Airport: eaa6c0b21213445a24b6a100380a10ee
//        - Gathering Place:     a4ead85bfd1666284b393f31b6a26c31
//        - Jenks River:         3890f91647afe95eb5f73e40bb08cfa9
const MSD_SKYCAM_A_ENABLED            = true;                             // EDITABLE: Enable/disable SkyCam A (Osage Casino -> Downtown Tulsa)
const MSD_SKYCAM_A_UID                = '4889bd6bde9a9c81b8a2afef04535311'; // EDITABLE: WetMet UID for SkyCam A--
const MSD_SKYCAM_A_TITLE              = 'DOWNTOWN';                       // EDITABLE: Cell title under SkyCam A
const MSD_SKYCAM_A_CYCLE_MIN          = 2;                                // EDITABLE: Auto-switch minutes between DOWNTOWN and TIA (0 = manual only)
const MSD_SKYCAM_B_ENABLED            = false;                            // EDITABLE: Combined into SkyCam A (hover lower-right button switches DOWNTOWN <-> TIA)
const MSD_SKYCAM_B_UID                = 'eaa6c0b21213445a24b6a100380a10ee'; // EDITABLE: WetMet UID for SkyCam B (Tulsa Intl. Airport)
const MSD_SKYCAM_B_TITLE              = 'TIA';                  // EDITABLE: Cell title under SkyCam B
const MSD_TC_CAM_ENABLED              = true;                             // EDITABLE: Enable/disable dedicated Traverse City live cam cell (upgraded from World Ch 3)
const MSD_TC_CAM_YT_ID                = 'fxxrpMphW8c';                    // EDITABLE: Primary 24/7 YouTube Live video ID for Traverse City, MI (Radio Centre West Bay Cam)
const MSD_TC_DOWNTOWN_FOCUS_MODE      = false;                            // TEMPORARY TOGGLE: true = Downtown-only, click/zoom/pan + corner "C" copy button; false = normal West Bay + Downtown cycle
const MSD_TC_CAM_YT_IDS               = [
  { id: 'fxxrpMphW8c', label: 'TC WEST BAY' },
  { id: 'mbRCkg-G_vU', label: 'TC DOWNTOWN' }
];                                                                        // EDITABLE: Traverse City live cameras to cycle through (add/remove/reorder freely)
const MSD_TC_CAM_CYCLE_MIN            = 2;                                // EDITABLE: Minutes on each Traverse City camera before switching (0 = stay on first)
const MSD_TC_CAM_TITLE                = 'TRAVERSE CITY';                  // EDITABLE: Fallback cell title under Traverse City cam
const MSD_TC_CAM_AUTO_HIDE_DOWN       = true;                             // EDITABLE: Auto-hide Traverse City cam cell like a popup when its YouTube stream is down ("Video unavailable")
const MSD_TC_CAM_RETRY_MIN            = 5;                                // EDITABLE: Re-test Traverse City live stream every N minutes to bring it back up (or hide if it drops)
const MSD_TC_CAM_DOWN_CHECK_TIMEOUT_MS = 6500;                            // EDITABLE: Watchdog (ms) if Traverse City YouTube embed stays stuck unplayable without starting playback
const MSD_TC_TEMP_ENABLED             = true;                             // EDITABLE: Enable/disable shrunken TC Temp odometer in upper-right corner of TC Cam (0 OneCall asks)
const MSD_TC_TEMP_REFRESH_MIN         = 5;                                // EDITABLE: Refresh interval (minutes) for Traverse City live temp
const MSD_TC_CORNER_WIDTH             = '27%';                            // EDITABLE: Width of upper-right TC temp corner box (% of TC video frame — covers white ad + corner curve)
const MSD_TC_CORNER_HEIGHT            = '32%';                            // EDITABLE: Height of upper-right TC temp corner box (% of TC video frame — covers white ad bottom cleanly)
const MSD_TC_CORNER_TOP               = '0%';                             // EDITABLE: Top inset of TC temp corner box ('0%' = flush to upper edge)
const MSD_TC_CORNER_RIGHT             = '0%';                             // EDITABLE: Right inset of TC temp corner box ('0%' = flush to right edge)
const MSD_TC_CORNER_BG                = '#060810';                        // EDITABLE: Opaque dark card fill so the local stream ad behind it is 100% masked
const MSD_TC_CORNER_RADIUS            = 'calc(var(--msd-module-radius) * 0.75)'; // EDITABLE: Matches the frame's own corner rounding (no viewport-wide cqmin!)
const MSD_TC_CORNER_STROKE_WIDTH      = '0vw';                            // EDITABLE: Subtle inner divider stroke on left & bottom edges ('0vw' = borderless)
const MSD_TC_CORNER_STROKE_COLOR      = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Inner divider stroke color
const MSD_TC_CORNER_FONT_SIZE         = 'min(78cqh, 46cqw)';              // EDITABLE: Odometer font size inside corner box (keeps digits crisp with tight 4-side margins)
const MSD_SKYCAM_STROKE_COLOR         = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_SKYCAM_ZOOM_SCALE           = '1.14';                           // EDITABLE: Slight overscan so 16:9 stream fills 16:10 cell with zero black bars
const MSD_SKYCAM_REFRESH_MIN          = 4.2;                              // EDITABLE: Auto-reload stream before WetMet's ~5-min player auto-pause cutoff (minutes)
const MSD_SKYCAM_WAKE_STALE_MIN       = 3;                                // EDITABLE: Reload stream on tab wake/return if older than N minutes

// 11d. Module #13: Live Worldwide Street Cam (Deep Shuffled Pool — Click Image for 2x2, Title for Next City) (JCV)
const MSD_NATURE_CAM_ENABLED          = true;                             // EDITABLE: Enable/disable single YouTube Live worldwide street cam cell
const MSD_NATURE_CAM_JSON_URL         = './data/world-cams.json';         // EDITABLE: Deep shuffled pool of verified 24/7 worldwide street cams
const MSD_NATURE_CAM_CYCLE_MIN        = 3;                                // EDITABLE: Auto-hop to a fresh random city every N minutes (0 = manual only)
const MSD_NATURE_CAM_NO_DUP_WINDOW    = 20;                               // EDITABLE: Avoid repeating the last N cities when shuffling
const MSD_WORLD_DAY_ONLY_BUFFER_MIN   = 60;                               // EDITABLE: For "dayOnly": true channels, ALWAYS include 60 min before sunrise & 60 min after sunset
const MSD_WORLD_TEMP_ENABLED          = true;                             // EDITABLE: Append live local temperature (" · 56°") to end of World Video cell title
const MSD_WORLD_TEMP_CACHE_MIN        = 15;                               // EDITABLE: Cache duration (minutes) per city for live World Video temperature (Open-Meteo, 0 OW quota)
const MSD_WORLD_TEMP_SEP              = ' · ';                            // EDITABLE: Separator before degrees at end of World Video title (' · ' matches clock dot, or ' • ')
const MSD_WORLD_DOWN_COOLDOWN_MIN     = 30;                               // EDITABLE: Minutes to temporarily skip ("for the nonce") any YouTube World Cam reporting 'Video unavailable'
const MSD_WORLD_BLUE_SCREEN_CHECK_MIN = 5;                                // EDITABLE: Re-check flagged cams (e.g. BONDI BAR) every N minutes for technical-difficulties blue screen
const MSD_WORLD_DOWN_CHECK_TIMEOUT_MS = 6500;                             // EDITABLE: Watchdog (ms) if a YouTube embed stays stuck unplayable without starting playback
const MSD_NATURE_CAM_STROKE_COLOR     = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_NATURE_CAM_ZOOM_SCALE       = '1.14';                           // EDITABLE: Base overscan so 16:9 YouTube stream fills 16:10 cell
const MSD_NATURE_CAM_EXTRA_ZOOM_1X1   = 1.05;                             // EDITABLE: Extra zoom multiplier for 1x1 World video (multiplies with base & per-channel "zoom")
const MSD_NATURE_CAM_EXTRA_ZOOM_2X2   = 1.05;                             // EDITABLE: Extra zoom multiplier for 2x2 World video
const MSD_NATURE_CAM_EXTRA_ZOOM_3X3   = 1.075;                            // EDITABLE: Extra zoom multiplier for 3x3 World video
const MSD_NATURE_CAM_EXTRA_ZOOM_4X4   = 1.1;                              // EDITABLE: Extra zoom multiplier for 4x4 World video
const MSD_NATURE_ZOOM_STEP_PERCENT    = 25;                               // EDITABLE: Magnification step (%) per + / - click (matches Sun zoom: 100% -> 125% -> 150%...)
const MSD_NATURE_ZOOM_MAX_STEPS       = 8;                                // EDITABLE: Max + zoom clicks (8 steps x 25% = up to 300% magnification)
const MSD_CAM_BLUR_SLEEP_SEC          = 900;                              // EDITABLE: Unload all 3 live video feeds N seconds after tab/window loses focus (900 = 15 min, 0 = never)
const MSD_CAM_IDLE_SLEEP_MIN          = 30;                               // EDITABLE: Long-term idle auto-sleep for all 3 live video feeds after N minutes of no interaction (0 = never)
const MSD_CAM_2X2_RESET_MIN           = 2;                                // EDITABLE: After N minutes in 2x2 mode, next click returns to 1x1 instead of advancing to 3x3
const MSD_NATURE_CAMS_FALLBACK        = [                                 // EDITABLE: Fallback if world-cams.json fails to load
  { id: 'ZxCeWQ3Lcig', title: 'TIMES SQUARE', tz: 'America/New_York', lat: 40.758, lon: -73.985 },
  { id: 'dfVK7ld38Ys', title: 'SHIBUYA',      tz: 'Asia/Tokyo',       lat: 35.659, lon: 139.701 },
  { id: 'nviU2HYj-Jc', title: 'RIALTO',       tz: 'Europe/Rome',      lat: 45.438, lon: 12.336  },
  { id: 'zMCea32gpmg', title: 'ABBEY ROAD',   tz: 'Europe/London',    lat: 51.532, lon: -0.177  }
];

// 13. Spontaneous Weather Alert Banner Popup Cells (Appended at Bottom of Grid) (JCV)
const MSD_WEATHER_BANNERS_ENABLED      = true;                            // EDITABLE: Show active Weather 4.0 banners as temporary bottom cells
const MSD_WEATHER_BANNERS_TEST_MODE    = false;                           // EDITABLE: true = show 2 test examples (multi-day 2-line & same-day 1-line), false = live only
const MSD_BANNER_CELL_TITLE_OPACITY    = 'var(--msd-cell-title-opacity, 0.55)'; // EDITABLE: Banner referential cell title opacity (matches standard cell titles)
const DESKTOP_BANNER_ICON_SIZE         = '3.00vw';                        // EDITABLE (d): Banner SVG/FA icon size inside 1-line-title 16:10 cell
const DESKTOP_BANNER_TITLE_SIZE        = '2.20vw';                        // EDITABLE (d): Banner event title font size inside 1-line-title 16:10 cell
const DESKTOP_BANNER_TITLE_KERNING     = '0.06vw';                        // EDITABLE (d): Banner title letter-spacing on desktop
const DESKTOP_BANNER_TITLE_SP_ABOVE    = '0.65vw';                        // EDITABLE (d): Space between banner icon and title on desktop (+/-)
const DESKTOP_BANNER_SHORT_ICON_SIZE   = '2.50vw';                        // EDITABLE (d): Icon size when card Y-height shortens for a 2-line title underneath
const DESKTOP_BANNER_SHORT_TITLE_SIZE  = '1.90vw';                        // EDITABLE (d): Event title size when card Y-height shortens for a 2-line title underneath
const DESKTOP_BANNER_SHORT_SP_ABOVE    = '0.45vw';                        // EDITABLE (d): Space between icon & title in shortened 2-line-title card (+/-)
const DESKTOP_BANNER_SUBTITLE_LINE_SP  = '0.65vw';                        // EDITABLE (d): +/- margin between Line 1 ('UNTIL 3PM') & Line 2 ('SUNDAY') underneath card
const MOBILE_BANNER_ICON_SIZE          = '6.60vw';                        // EDITABLE (m): Banner SVG/FA icon size inside 1-line-title 16:10 cell on mobile
const MOBILE_BANNER_TITLE_SIZE         = '4.55vw';                        // EDITABLE (m): Banner event title font size inside 1-line-title 16:10 cell on mobile
const MOBILE_BANNER_TITLE_KERNING      = '0.12vw';                        // EDITABLE (m): Banner title letter-spacing on mobile
const MOBILE_BANNER_TITLE_SP_ABOVE     = '1.40vw';                        // EDITABLE (m): Space between banner icon and title on mobile (+/-)
const MOBILE_BANNER_SHORT_ICON_SIZE    = '5.40vw';                        // EDITABLE (m): Icon size when card Y-height shortens for a 2-line title on mobile
const MOBILE_BANNER_SHORT_TITLE_SIZE   = '3.95vw';                        // EDITABLE (m): Event title size when card Y-height shortens for a 2-line title on mobile
const MOBILE_BANNER_SHORT_SP_ABOVE     = '0.95vw';                        // EDITABLE (m): Space between icon & title in shortened card on mobile (+/-)
const MOBILE_BANNER_SUBTITLE_LINE_SP   = '1.15vw';                        // EDITABLE (m): +/- margin between Line 1 & Line 2 underneath card on mobile

// 13b. Weather Alert Banner Modal (Weather 4.0 Design, Scaled for MSD m & d) (JCV)
const DESKTOP_ALERT_MODAL_WIDTH        = '36vw';                          // EDITABLE (d): Modal card width on desktop
const DESKTOP_ALERT_MODAL_PAD          = '2.4vw';                         // EDITABLE (d): Modal card inner padding on desktop
const DESKTOP_ALERT_MODAL_RADIUS       = '1.25vw';                        // EDITABLE (d): Modal card corner radius on desktop
const DESKTOP_ALERT_MODAL_ACCENT_BAR   = '0.65vw';                        // EDITABLE (d): Colored top accent border thickness on desktop
const DESKTOP_ALERT_MODAL_ICON_SIZE    = '4.2vw';                         // EDITABLE (d): Colorized SVG/FA icon size inside modal on desktop
const DESKTOP_ALERT_MODAL_TITLE_SIZE   = '1.85vw';                        // EDITABLE (d): Modal title font size on desktop
const DESKTOP_ALERT_MODAL_BODY_SIZE    = '1.05vw';                        // EDITABLE (d): Modal body copy font size on desktop
const DESKTOP_ALERT_MODAL_CLOSE_SIZE   = '1.85vw';                        // EDITABLE (d): Modal 'x' close button font size on desktop
const MOBILE_ALERT_MODAL_WIDTH         = '86vw';                          // EDITABLE (m): Modal card width on mobile
const MOBILE_ALERT_MODAL_PAD           = '5.5vw';                         // EDITABLE (m): Modal card inner padding on mobile
const MOBILE_ALERT_MODAL_RADIUS        = '2.6vw';                         // EDITABLE (m): Modal card corner radius on mobile
const MOBILE_ALERT_MODAL_ACCENT_BAR    = '1.4vw';                         // EDITABLE (m): Colored top accent border thickness on mobile
const MOBILE_ALERT_MODAL_ICON_SIZE     = '10vw';                          // EDITABLE (m): Colorized SVG/FA icon size inside modal on mobile
const MOBILE_ALERT_MODAL_TITLE_SIZE    = '4.4vw';                         // EDITABLE (m): Modal title font size on mobile
const MOBILE_ALERT_MODAL_BODY_SIZE     = '2.8vw';                         // EDITABLE (m): Modal body copy font size on mobile
const MOBILE_ALERT_MODAL_CLOSE_SIZE    = '4.8vw';                         // EDITABLE (m): Modal 'x' close button font size on mobile--

// 13. Module #9: Amazfit Active Max Live Storage, RAM & Battery Cell (JCV)
const MSD_WATCH_ENABLED               = false;                            // EDITABLE: Enable/disable Active Max Watch telemetry cell (false = hidden, 0 polling)
const MSD_WATCH_STATUS_URL            = 'https://randymillerportfolio.com/api/watch-status.php'; // EDITABLE: GoDaddy watch telemetry JSON endpoint
const MSD_WATCH_REFRESH_SEC           = 60;                               // EDITABLE: Poll interval (seconds) for live watch storage, RAM & battery
const MSD_WATCH_TEST_MODE             = false;                            // EDITABLE: Set true to preview sample Active Max numbers anytime; false for live GoDaddy
const MSD_WATCH_BAR_ORIENTATION       = 'h';                              // EDITABLE: 'h' = horizontal lengthened bars, 'v' = vertical bars
const MSD_WATCH_BAR_STYLE             = 'stacked';                        // EDITABLE: 'stacked' = Hero Battery + 1 stacked Storage bar | 'bars4' = classic 4 separate bars
const MSD_WATCH_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_WATCH_RING_TILT_DEG         = '12deg';                          // EDITABLE: +12° CW battery start tilt matching face-3a on wrist ('0deg' = straight 12 o'clock)
const MSD_WATCH_RING_OPACITY          = '0.72';                           // EDITABLE: Centered circular battery backdrop opacity (o)
const MSD_WATCH_RING_TRACK_COLOR      = 'rgba(255, 255, 255, 0.10)';      // EDITABLE: Subtle circular battery track ring color
const MSD_WATCH_RING_ARC_COLOR        = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Battery ring sweep color (live Tulsa 10° temp color)
const MSD_WATCH_EYEBROW_FONT_STYLE    = 'light';                          // EDITABLE: Top eyebrow ('84% BAT · FACES 21 MB') font style
const MSD_WATCH_EYEBROW_COLOR         = 'rgba(255, 255, 255, 0.62)';      // EDITABLE: Top eyebrow color
const MSD_WATCH_VAL_FONT_STYLE        = 'bold';                           // EDITABLE: Hero free-storage number font style ('bold' = FiraSans-Black)
const MSD_WATCH_VAL_COLOR             = 'var(--msd-highlight-color, #0f62fe)'; // EDITABLE: Hero free-storage number color
const MSD_WATCH_UNIT_FONT_STYLE       = 'wide';                           // EDITABLE: Storage unit ('GB FREE') font style
const MSD_WATCH_UNIT_COLOR            = 'rgba(255, 255, 255, 0.85)';      // EDITABLE: Storage unit color
const MSD_WATCH_RAM_FONT_STYLE        = 'mono';                           // EDITABLE: Bottom RAM readout ('RAM 4.2 MB FREE') font style
const MSD_WATCH_RAM_COLOR             = 'rgba(255, 255, 255, 0.72)';      // EDITABLE: Bottom RAM readout color

const DESKTOP_WATCH_RING_HEIGHT       = '82%';                            // EDITABLE (d): Centered battery ring diameter (% of cell height) on desktop
const DESKTOP_WATCH_RING_WIDTH        = '4.5';                            // EDITABLE (d): Battery ring SVG stroke thickness (100x100 viewBox units) on desktop
const DESKTOP_WATCH_EYEBROW_SIZE      = '0.88vw';                         // EDITABLE (d): Top eyebrow font size on desktop
const DESKTOP_WATCH_EYEBROW_KERNING   = '0.10vw';                         // EDITABLE (d): Top eyebrow kerning on desktop
const DESKTOP_WATCH_VAL_SIZE          = '4.20vw';                         // EDITABLE (d): Hero free-storage number size on desktop
const DESKTOP_WATCH_VAL_KERNING       = '-0.16vw';                        // EDITABLE (d): Hero free-storage number kerning on desktop
const DESKTOP_WATCH_UNIT_SIZE         = '1.05vw';                         // EDITABLE (d): 'GB FREE' unit size on desktop
const DESKTOP_WATCH_UNIT_KERNING      = '0.10vw';                         // EDITABLE (d): 'GB FREE' unit kerning on desktop
const DESKTOP_WATCH_UNIT_SP_LEFT      = '0.45vw';                         // EDITABLE (d): +/- horizontal margin between number & 'GB FREE' on desktop
const DESKTOP_WATCH_RAM_SIZE          = '1.00vw';                         // EDITABLE (d): Bottom RAM readout size on desktop
const DESKTOP_WATCH_RAM_KERNING       = '0.06vw';                         // EDITABLE (d): Bottom RAM readout kerning on desktop
const DESKTOP_WATCH_SP_ABOVE_HERO     = '0.85vw';                         // EDITABLE (d): +/- ink-to-ink margin between eyebrow & hero storage row on desktop
const DESKTOP_WATCH_SP_BELOW_HERO     = '0.85vw';                         // EDITABLE (d): +/- ink-to-ink margin between hero storage row & RAM line on desktop

const MOBILE_WATCH_RING_HEIGHT        = '82%';                            // EDITABLE (m): Centered battery ring diameter (% of cell height) on mobile
const MOBILE_WATCH_RING_WIDTH         = '4.8';                            // EDITABLE (m): Battery ring SVG stroke thickness (100x100 viewBox units) on mobile
const MOBILE_WATCH_EYEBROW_SIZE       = '1.85vw';                         // EDITABLE (m): Top eyebrow font size on mobile
const MOBILE_WATCH_EYEBROW_KERNING    = '0.18vw';                         // EDITABLE (m): Top eyebrow kerning on mobile
const MOBILE_WATCH_VAL_SIZE           = '8.60vw';                         // EDITABLE (m): Hero free-storage number size on mobile
const MOBILE_WATCH_VAL_KERNING        = '-0.32vw';                        // EDITABLE (m): Hero free-storage number kerning on mobile
const MOBILE_WATCH_UNIT_SIZE          = '2.15vw';                         // EDITABLE (m): 'GB FREE' unit size on mobile
const MOBILE_WATCH_UNIT_KERNING       = '0.18vw';                         // EDITABLE (m): 'GB FREE' unit kerning on mobile
const MOBILE_WATCH_UNIT_SP_LEFT       = '0.90vw';                         // EDITABLE (m): +/- horizontal margin between number & 'GB FREE' on mobile
const MOBILE_WATCH_RAM_SIZE           = '2.05vw';                         // EDITABLE (m): Bottom RAM readout size on mobile
const MOBILE_WATCH_RAM_KERNING        = '0.12vw';                         // EDITABLE (m): Bottom RAM readout kerning on mobile
const MOBILE_WATCH_SP_ABOVE_HERO      = '1.75vw';                         // EDITABLE (m): +/- ink-to-ink margin between eyebrow & hero storage row on mobile
const MOBILE_WATCH_SP_BELOW_HERO      = '1.75vw';                         // EDITABLE (m): +/- ink-to-ink margin between hero storage row & RAM line on mobile

// 13c. Module #9b: Split-Height iPhone + iPad Battery Cell (2 half-cards = 1x1 cell) (JCV)
const MSD_IPHONE_ENABLED              = false;                            // EDITABLE: Enable/disable split iPhone + iPad Battery cell (false = hidden, 0 polling)
const MSD_IPHONE_STATUS_URL           = 'https://randymillerportfolio.com/api/watch-status.php?apple=1'; // EDITABLE: Combined GoDaddy iPhone + iPad JSON endpoint
const MSD_IPHONE_REFRESH_SEC          = 10;                               // EDITABLE: Poll interval (seconds) for live iPhone + iPad battery (10s = near-instant bolt response)
const MSD_IPHONE_TEST_MODE            = false;                            // EDITABLE: true = preview sample 84% iPhone + iPad; false = live GoDaddy Shortcut data
const MSD_IPHONE_CUSTOM_BOLT_SVG      = '';                               // EDITABLE: Optional path to custom energy spike SVG (e.g. './img/iphone-bolt.svg'); '' = built-in white bolt
const MSD_IPHONE_STROKE_COLOR         = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (highlights in Tulsa temp color on hover/click)
const MSD_IPHONE_CRIT_THRESHOLD       = 5;                                // EDITABLE: 0-5% triggers critical deep-red background + pulsating red stroke
const MSD_IPHONE_CRIT_BG              = 'rgba(92, 6, 12, 0.88)';          // EDITABLE: Deep rich red half-card background at 0-5%
const MSD_IPHONE_CRIT_STROKE_LIGHT    = '#ef233c';                        // EDITABLE: Critical pulsating border peak (bright red)
const MSD_IPHONE_CRIT_STROKE_DARK     = '#660708';                        // EDITABLE: Critical pulsating border trough (dark red)
const MSD_IPHONE_CRIT_PULSE_SEC       = '1.8s';                           // EDITABLE: Critical red border pulse cycle duration
const MSD_IPHONE_BOLT_COLOR           = '#ffffff';                        // EDITABLE: Energy spike color
const MSD_IPHONE_BOLT_OPACITY         = '0.96';                           // EDITABLE: Energy spike opacity (o) (0-1)

const DESKTOP_APPLE_STACK_GAP         = '0.85vw';                         // EDITABLE (d): +/- vertical margin between top (IPHONE) and bottom (IPAD) half-cards
const DESKTOP_IPHONE_BOLT_SIZE        = '3.3vw';                          // EDITABLE (d): White energy spike height on desktop (extends cleanly over bar)
const DESKTOP_IPHONE_BOLT_SP_ABOVE    = '0vw';                            // EDITABLE (d): +/- vertical nudge above energy spike (0vw = centered over bar)
const DESKTOP_IPHONE_BOLT_SP_BELOW    = '0vw';                            // EDITABLE (d): +/- vertical nudge below energy spike (0vw = centered over bar)

const MOBILE_APPLE_STACK_GAP          = '1.7vw';                          // EDITABLE (m): +/- vertical margin between top (IPHONE) and bottom (IPAD) half-cards on mobile
const MOBILE_IPHONE_BOLT_SIZE         = '6.8vw';                          // EDITABLE (m): White energy spike height on mobile
const MOBILE_IPHONE_BOLT_SP_ABOVE     = '0vw';                            // EDITABLE (m): +/- vertical nudge above energy spike on mobile
const MOBILE_IPHONE_BOLT_SP_BELOW     = '0vw';                            // EDITABLE (m): +/- vertical nudge below energy spike on mobile

// 13d. Module #9c, #9d & #9e: Traverse City Snow, Tulsa Snow & Tulsa Doppler Radar (JCV)
const MSD_TC_WEATHER_ENABLED          = true;                             // EDITABLE: Master enable/disable Traverse City snow-spotter cell
const MSD_TC_SNOW_ALWAYS_SHOW         = false;                            // EDITABLE: false = auto-popup ONLY when Traverse City has non-zero snow rate or depth; true = always visible
const MSD_TC_WEATHER_REFRESH_MIN      = 5;                                // EDITABLE: Refresh interval (minutes) for Traverse City temp + snow
const MSD_TULSA_SNOW_ENABLED          = true;                             // EDITABLE: Master enable/disable Tulsa snow-spotter cell
const MSD_TULSA_SNOW_ALWAYS_SHOW      = false;                            // EDITABLE: false = auto-popup ONLY when Tulsa has non-zero snow rate or depth; true = always visible
const MSD_TULSA_SNOW_REFRESH_MIN      = 5;                                // EDITABLE: Refresh interval (minutes) for Tulsa temp + snow
const MSD_TC_FREEZING_RAIN_ENABLED    = true;                             // EDITABLE: Enable/disable Traverse City Freezing Rain magenta auto-popup cell
const MSD_TC_FREEZING_RAIN_TEST_MODE  = false;                            // EDITABLE: true = force-preview the magenta TC Freezing Rain cell now; false = live auto-popup only
const MSD_TC_FREEZING_RAIN_HOURS      = 48;                               // EDITABLE: Future forecast lookahead window (hours) for upcoming TC freezing rain
const MSD_TC_FREEZING_RAIN_REFRESH_MIN = 5;                               // EDITABLE: Refresh interval (minutes) for TC freezing rain + NWS alerts
const MSD_DOPPLER_ENABLED             = true;                             // EDITABLE: Master enable/disable Tulsa Doppler radar cell
const MSD_DOPPLER_ALWAYS_SHOW         = false;                            // EDITABLE: false = Weather 4.0 auto-popup ONLY when red/storm radar activity or precip is present; true = always visible
const MSD_DOPPLER_DEFAULT_RANGE       = 'close';                          // EDITABLE: 'close' (KINX Tulsa) or 'far' (South Plains regional)
const MSD_DOPPLER_DEFAULT_PLAY        = 'still';                          // EDITABLE: 'still' (default, no auto-loop) or 'loop' (animated)
const MSD_DOPPLER_CLOSE_THRESHOLD     = 300;                              // EDITABLE: Weather 4.0 close-circle (z=7) storm-core pixel threshold (--radar-threshold-right)
const MSD_DOPPLER_FAR_THRESHOLD       = 150;                              // EDITABLE: Weather 4.0 far-circle (z=5) storm-core pixel threshold (--radar-threshold-left)
const MSD_DOPPLER_REFRESH_MIN         = 5;                                // EDITABLE: Auto-refresh interval (minutes) for live radar activity check

// 13e. Module #9g: 0–4 Horizontal Row-2 Tulsa Rain Popup Panel (Next 8 Hours — Weather 4.0 Side-Scroller BGs) (JCV)
const MSD_TULSA_RAIN_ENABLED          = true;                             // EDITABLE: Master enable/disable Tulsa Row-2 Rain popup panel (0–4 cells)
const MSD_TULSA_RAIN_MAX_CELLS        = 4;                                // EDITABLE: Max horizontal 1x1 rain cells on Row 2 (0–4 in chronological order; 5+ capped at 4)
const MSD_TULSA_RAIN_LOOKAHEAD_HRS    = 8;                                // EDITABLE: Forecast window (8 = current hour "Now" + next 7 hrs, matching Weather App banner)
const MSD_TULSA_RAIN_MIN_INCHES       = 0.05;                             // EDITABLE: Minimum hourly rain (inches) to trigger popup (0.05 = exact Weather App Un threshold)
const MSD_TULSA_RAIN_MOD_MIN_INCHES   = 0.10;                             // EDITABLE: Hourly inches threshold for Moderate Rain side-scroller background (.10"-.29")
const MSD_TULSA_RAIN_HEAVY_MIN_INCHES = 0.30;                             // EDITABLE: Hourly inches threshold for Heavy Rain side-scroller background (.30"+)
const MSD_TULSA_RAIN_TEST_MODE        = false;                            // EDITABLE: true = force-preview sample rain cell anytime; false = live 8-hr forecast popup only
const MSD_TULSA_RAIN_TEST_WHEN        = '8:00pm';                         // EDITABLE: Sample top time label when MSD_TULSA_RAIN_TEST_MODE = true (e.g. 'Now' or '8:00pm')
const MSD_TULSA_RAIN_TEST_INCHES      = 0.08;                             // EDITABLE: Sample rain amount in inches when MSD_TULSA_RAIN_TEST_MODE = true (e.g. 0.08, 0.18, 0.31)
const MSD_TULSA_RAIN_TEST_PERCENT     = 85;                               // EDITABLE: Sample rain probability (%) when MSD_TULSA_RAIN_TEST_MODE = true
const MSD_TULSA_RAIN_TEST_INTENSITY   = '';                               // EDITABLE: '' = auto from inches | 'light' | 'moderate' | 'heavy'
const MSD_RAIN_TITLE_MODE             = 'intensity-pop';                  // EDITABLE: 'intensity-pop' ('LIGHT RAIN · 80%') | 'intensity' ('LIGHT RAIN') | 'static'
const MSD_RAIN_STATIC_TITLE           = 'TULSA RAIN';                     // EDITABLE: Cell title when MSD_RAIN_TITLE_MODE = 'static'
const MSD_RAIN_BG_LIGHT_URL           = 'https://randymillerportfolio.com/weather/img/desc-light-rain.jpg';           // EDITABLE: Weather App side-scroller Light Rain BG
const MSD_RAIN_BG_MODERATE_URL        = 'https://randymillerportfolio.com/weather/img/desc-moderate-rain.jpg';        // EDITABLE: Weather App side-scroller Moderate Rain BG
const MSD_RAIN_BG_HEAVY_URL           = 'https://randymillerportfolio.com/weather/img/desc-heavy-intensity-rain.jpg'; // EDITABLE: Weather App side-scroller Heavy Rain BG
const MSD_RAIN_BG_SCROLL_SEC          = '240s';                           // EDITABLE: Side-scroller horizontal pan loop duration ('240s' = exact Weather App speed)
const MSD_RAIN_BG_SCRIM               = 'rgba(0, 22, 52, 0.24)';          // EDITABLE: Subtle blue-slate contrast veil over water droplets so white text stays crisp
const MSD_RAIN_TOP_SHADOW             = 'linear-gradient(to bottom, rgba(0, 0, 0, 0.62), transparent)'; // EDITABLE: Exact Weather App banner top recessed shadow lip
const MSD_RAIN_STROKE_COLOR           = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color (lights up with Tulsa Weather set on hover/click)
const MSD_RAIN_WHEN_FONT_STYLE        = 'light';                          // EDITABLE: Top time ('8:00pm' / 'Now') font style (exact Weather App 'light')
const MSD_RAIN_WHEN_COLOR             = '#ffffff';                        // EDITABLE: Top time text color
const MSD_RAIN_AMT_FONT_STYLE         = 'bold';                           // EDITABLE: Bottom inches ('.08"') font style (exact Weather App 'bold' = FiraSans-Black)
const MSD_RAIN_AMT_COLOR              = '#ffffff';                        // EDITABLE: Bottom inches text color
const MSD_RAIN_TEXT_SHADOW            = '0 0.12vw 0.48vw rgba(0, 12, 32, 0.62)'; // EDITABLE: Subtle crisp legibility shadow over bright raindrop highlights

const DESKTOP_RAIN_TOP_SHADOW_H       = '2.20vw';                         // EDITABLE (d): Recessed top shadow lip height on desktop
const DESKTOP_RAIN_WHEN_SIZE          = '2.45vw';                         // EDITABLE (d): Top time ('8:00pm' / 'Now') font size on desktop
const DESKTOP_RAIN_WHEN_KERNING       = '0.01vw';                         // EDITABLE (d): Top time letter-spacing on desktop
const DESKTOP_RAIN_AMT_SIZE           = '4.55vw';                         // EDITABLE (d): Bottom inches ('.08"') font size on desktop
const DESKTOP_RAIN_AMT_KERNING        = '-0.06vw';                        // EDITABLE (d): Bottom inches letter-spacing on desktop
const DESKTOP_RAIN_SP_BETWEEN         = '1.15vw';                         // EDITABLE (d): +/- ink-to-ink margin-top between '8:00pm' and '.08"' on desktop

const MOBILE_RAIN_TOP_SHADOW_H        = '4.40vw';                         // EDITABLE (m): Recessed top shadow lip height on mobile
const MOBILE_RAIN_WHEN_SIZE           = '4.95vw';                         // EDITABLE (m): Top time ('8:00pm' / 'Now') font size on mobile
const MOBILE_RAIN_WHEN_KERNING        = '0.02vw';                         // EDITABLE (m): Top time letter-spacing on mobile
const MOBILE_RAIN_AMT_SIZE            = '9.20vw';                         // EDITABLE (m): Bottom inches ('.08"') font size on mobile
const MOBILE_RAIN_AMT_KERNING         = '-0.12vw';                        // EDITABLE (m): Bottom inches letter-spacing on mobile
const MOBILE_RAIN_SP_BETWEEN          = '2.30vw';                         // EDITABLE (m): +/- ink-to-ink margin-top between '8:00pm' and '.08"' on mobile

// 14. Temporary 1x1 Gap-Filler Popup Cells (Sunrise -> Sunset -> Moonrise -> Moonset for 4xN Grid) (JCV)
const MSD_GAP_FILLERS_ENABLED         = true;                             // EDITABLE: Auto-fill remaining 1x1 gaps to form a solid 4xN (d) / 2xN (m) rectangle
const MSD_SUNMOON_LOOP_SEC            = 208;                              // EDITABLE: Reference pass time at MSD_SUNMOON_SPEED = 1.0
const MSD_SUNMOON_SPEED               = 1.90;                             // EDITABLE: Sun/Moon orb speed multiplier (0.95 = 30% shorter duration / +42% quicker than 0.67; tune freely!)
const MSD_SUNMOON_LOOP_PAUSE_SEC      = 3.0;                              // EDITABLE: Exact off-camera pause (seconds) once completely gone before next rise/set starts
const MSD_SUNMOON_SUN_VISIBLE_R       = 0.67;                             // EDITABLE: Visible solar corona fraction of NOAA SUVI frame (trims outer black space so zero dead gap)
const MSD_SUNMOON_SUN_USE_MOVIE       = true;                             // EDITABLE: true = live sizzling NOAA Sun movie; false = static latest solar frame
const MSD_SUNMOON_STAGGER_PASSES      = true;                             // EDITABLE: Stagger starting positions across the 4 spares (false = all start at edge)
const MSD_SUNMOON_SUN_OPACITY         = 0.88;                             // EDITABLE: Rising/setting live Sun Sizzle video opacity behind time digits (0-1)
const MSD_SUNMOON_MOON_OPACITY        = 0.82;                             // EDITABLE: Rising/setting current Moon Phase photo opacity behind time digits (0-1)
const MSD_SUNMOON_MOON_DISC_MATCH     = 0.72;                             // EDITABLE: Scales 2moonXX.png (96% disc fill) to match NOAA SUVI solar disc size (1.0 = raw square)
const MSD_SUNMOON_MOON_COLOR          = '#ffffff';                        // EDITABLE: Moon Phase tint ('#ffffff' = crisp photographic silver-white craters)
const MSD_SUNMOON_ORB_OVER_TIME_CHANCE  = 0.15;                             // EDITABLE: Chance per pass that Moon orb passes OVER the time digits (0.15 = 15%; 1.00 = 100%; 0 = always behind)

// 14a. Random Start & Destination ("Destiny") Scale Pass — Easily Tunable via JCV (Flip ENABLED = false to Cancel!)
const MSD_SUNMOON_DESTINY_SCALE_ENABLED  = true;                          // EDITABLE: true = random start -> random destination scale per pass; false = fixed 100% size
const MSD_SUNMOON_START_MIN_SCALE        = 0.02;                          // EDITABLE: Minimum random starting scale just out of sight (0.30 = 30%)
const MSD_SUNMOON_START_MAX_SCALE        = 1.00;                          // EDITABLE: Maximum random starting scale just out of sight (1.00 = 100%)
const MSD_SUNMOON_SMALL_BIAS             = 1.7;                           // EDITABLE: 1 = even spread of sizes; higher = more often tiny (max size unchanged)
const MSD_SUNMOON_DESTINY_MIN_SCALE      = 0.08;                          // EDITABLE: Minimum random destination scale on far side just out of sight (0.50 = 50%)
const MSD_SUNMOON_DESTINY_MAX_SCALE      = 1.15;                          // EDITABLE: Maximum random destination scale on far side just out of sight (1.50 = 150%)
const MSD_SUNMOON_START_STAGGER_SEC      = 1.5;                           // EDITABLE: Off-camera start stagger (seconds) between spares so all begin out of sight without marching in unison (0 = simultaneous)

// 14b. Contrary-Drifting Starfield & Sun Corona / Sharp Lunar Occultation Masks (JCV)
const MSD_SUNMOON_STARS_ENABLED            = true;                          // EDITABLE: Enable/disable slow contrary-moving stars in all 4 Sun/Moon spares
const MSD_SUNMOON_STAR_DENSITY             = '100%';                        // EDITABLE: Inherited default star density ('100%' = 63-star baseline for Sun spares)
const MSD_SUNMOON_MOON_PHASE_STARS_ENABLED = true;                          // EDITABLE: Continuously slide Moonrise/Moonset star density with lunar appearance (Sun spares stay at 100%)
const MSD_SUNMOON_MOON_NEW_STAR_DENSITY    = '500%';                        // EDITABLE: Moonrise/Moonset star density at New Moon (0% lit -> '500%' of MSD_SUNMOON_STAR_DENSITY, 2x previous 250%)
const MSD_SUNMOON_MOON_FULL_STAR_DENSITY   = '200%';                        // EDITABLE: Moonrise/Moonset star density at Full Moon (100% lit -> '200%' of MSD_SUNMOON_STAR_DENSITY, 2x previous 100%)
const MSD_SUNMOON_STAR_MIN_ALPHA           = 0.16;                          // EDITABLE: Faintest star brightness/opacity (0-1)
const MSD_SUNMOON_STAR_MAX_ALPHA           = 0.92;                          // EDITABLE: Brightest star brightness/opacity (0-1)
const MSD_SUNMOON_STAR_SPEED_RATIO         = 1.11;                          // EDITABLE: Independent star drift speed multiplier (decoupled from MSD_SUNMOON_SPEED so tuning orb speed leaves stars untouched)
const MSD_SUNMOON_SUN_MASK_INNER      = 0.54;                             // EDITABLE: Inner Sun/corona radius fraction (0-1) where stars are 100% blocked
const MSD_SUNMOON_SUN_MASK_OUTER      = 0.78;                             // EDITABLE: Outer solar corona soft-focus fade boundary (stars melt smoothly as they enter corona)
const MSD_SUNMOON_MOON_MASK_RADIUS    = 0.48;                             // EDITABLE: Sharp circular Moon occultation radius fraction of moonSize (0.48 = exact 96% lunar sphere, dark side included)
const MSD_SUNMOON_HM_FONT_STYLE       = 'bold';                           // EDITABLE: Hour:minute ('7:20') font style ('bold' = FiraSans-Black, matches Time cell)
const MSD_SUNMOON_AMPM_FONT_STYLE     = 'wide';                           // EDITABLE: 'a' / 'p' suffix font style
const MSD_SUNMOON_COLOR               = '#ffffff';                        // EDITABLE: Main time digits color
const MSD_SUNMOON_AMPM_COLOR          = 'rgba(255, 255, 255, 0.82)';      // EDITABLE: 'a' / 'p' suffix color
const MSD_SUNMOON_TEXT_SHADOW         = '0 0.14vw 0.65vw rgba(0, 0, 0, 0.72)'; // EDITABLE: Legibility shadow behind digits when bright Sun/Moon passes underneath
const MSD_SUNMOON_STROKE_COLOR        = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color

const DESKTOP_SUNMOON_HM_SIZE         = '3.65vw';                         // EDITABLE (d): Hour:minute font size on desktop
const DESKTOP_SUNMOON_AMPM_SIZE       = '1.55vw';                         // EDITABLE (d): 'a' / 'p' suffix font size on desktop
const DESKTOP_SUNMOON_HM_KERNING      = '-0.07vw';                        // EDITABLE (d): Hour:minute kerning on desktop
const DESKTOP_SUNMOON_AMPM_SP_LEFT    = '0.16vw';                         // EDITABLE (d): +/- margin-left between digits and 'a'/'p' on desktop
const DESKTOP_SUNMOON_ORB_HEIGHT      = '222%';                           // EDITABLE (d): Rising/setting Sun & Moon orb diameter (% of cell height; 222% = 150% of 148%) on desktop
const DESKTOP_SUNMOON_SUN_OFFSET_X    = '0.75vw';                         // EDITABLE (d): +/- horizontal vw shift for Sunrise/Sunset Sun movies (+0.75vw = move right .75vw)
const DESKTOP_SUNMOON_MOON_OFFSET_X   = '0vw';                            // EDITABLE (d): +/- horizontal vw shift for Moonrise/Moonset Moon pic on desktop
const DESKTOP_SUNMOON_STAR_MIN_SIZE   = '0.07vw';                         // EDITABLE (d): Smallest star diameter on desktop
const DESKTOP_SUNMOON_STAR_MAX_SIZE   = '0.18vw';                         // EDITABLE (d): Largest star diameter on desktop

const MOBILE_SUNMOON_HM_SIZE          = '7.40vw';                         // EDITABLE (m): Hour:minute font size on mobile
const MOBILE_SUNMOON_AMPM_SIZE        = '3.10vw';                         // EDITABLE (m): 'a' / 'p' suffix font size on mobile
const MOBILE_SUNMOON_HM_KERNING       = '-0.14vw';                        // EDITABLE (m): Hour:minute kerning on mobile
const MOBILE_SUNMOON_AMPM_SP_LEFT     = '0.32vw';                         // EDITABLE (m): +/- margin-left between digits and 'a'/'p' on mobile
const MOBILE_SUNMOON_ORB_HEIGHT       = '222%';                           // EDITABLE (m): Rising/setting Sun & Moon orb diameter (% of cell height; 222% = 150% of 148%) on mobile
const MOBILE_SUNMOON_SUN_OFFSET_X     = '0.75vw';                         // EDITABLE (m): +/- horizontal vw shift for Sunrise/Sunset Sun movies on mobile
const MOBILE_SUNMOON_MOON_OFFSET_X    = '0vw';                            // EDITABLE (m): +/- horizontal vw shift for Moonrise/Moonset Moon pic on mobile
const MOBILE_SUNMOON_STAR_MIN_SIZE    = '0.14vw';                         // EDITABLE (m): Smallest star diameter on mobile
const MOBILE_SUNMOON_STAR_MAX_SIZE    = '0.36vw';                         // EDITABLE (m): Largest star diameter on mobile

// 15. Module #15: YouTube Popup Channel Series (Y1, Y2, ... in public/data/youtube-channels.json) (JCV)
//     Just like World Video Channels (1..60), YouTube popup shows use permanent Y-prefixed slots
//     (Y1 = Mythical Morning, Y2 = Flaawsome Talk, Y3 = ...). Canceled channels stay in
//     public/data/youtube-channels.json with "enabled": false so Y# slot numbers never shift or overlap.
const MSD_YT_CHANNELS_ENABLED            = true;                          // EDITABLE: Master enable/disable all Y1..YN YouTube popup channels
const MSD_YT_CHANNELS_JSON_URL           = './data/youtube-channels.json'; // EDITABLE: Numbered Y1, Y2, ... catalog (mirrors world-cams.json)
const MSD_YT_SHOW_CH_IN_TITLE            = false;                         // EDITABLE: false = clean title ('MYTHICAL MORNING', Y# shown on hover tooltip like World Cams); true = 'Y1 · MYTHICAL MORNING'
const MSD_YT_RESUME_ENABLED              = true;                          // EDITABLE: Remember & resume exact playback spot when reloading, pausing, or returning later
const MSD_YT_RESUME_REWIND_SEC           = 2;                             // EDITABLE: Gentle rewind buffer (seconds) on resume so speech never cuts in mid-word (0 = exact second)
const MSD_YT_RESUME_MIN_SEC              = 5;                             // EDITABLE: Minimum watched seconds before saving a resume bookmark (< 5s starts cleanly from 0:00)

// Centered Time-Cell-Style Thumbnail Duration ("7:43") & Remaining Time ("6:59 left") Overlay (JCV)
const MSD_YT_THUMB_TIME_ENABLED          = true;                          // EDITABLE: Show centered complete length ("7:43") initially & remaining time ("6:59 left") when unfinished
const MSD_YT_THUMB_TIME_FONT_STYLE       = 'bold';                        // EDITABLE: Primary digits font ('bold' = FiraSans-Black, matching '5:09' / '9:30')
const MSD_YT_THUMB_SUFFIX_FONT_STYLE     = 'bold';                        // EDITABLE: 'left' suffix font ('bold' = same heavy FiraSans-Black to cut through thumbnail clutter)
const MSD_YT_THUMB_TIME_COLOR            = '#ffffff';                     // EDITABLE: Primary digits text color
const MSD_YT_THUMB_SUFFIX_COLOR          = '#ffffff';                     // EDITABLE: 'left' suffix text color (crisp white to stand out over busy thumbnails)
const MSD_YT_THUMB_TIME_OPACITY          = '1';                           // EDITABLE: Centered time overlay resting opacity (o) (0.0 - 1.0)
const MSD_YT_THUMB_TIME_SHADOW           = '0 0.16vw 0.60vw rgba(0, 0, 0, 0.94), 0 0 1.45vw rgba(0, 0, 0, 0.82)'; // EDITABLE: Crisp text shadow over bright thumbnails
const MSD_YT_THUMB_SCRIM_BG              = 'radial-gradient(closest-side, rgba(0, 0, 0, 0.48) 0%, rgba(0, 0, 0, 0.20) 58%, rgba(0, 0, 0, 0) 100%)'; // EDITABLE: Soft borderless ambient halo ('none' to disable)
const MSD_YT_THUMB_SPAN_GROWTH           = 0.28;                          // EDITABLE: Gentle scale step when expanded (1x1 = 1x, 2x2 = 1.28x, 3x3 = 1.56x, 4x4 = 1.84x; 0 = fixed)

const DESKTOP_YT_THUMB_TIME_SIZE         = '3.65vw';                      // EDITABLE (d): Digits ('7:43' / '6:59') font size on desktop (matches '5:09' Sun/Moon size)
const DESKTOP_YT_THUMB_SUFFIX_SIZE       = '2.15vw';                      // EDITABLE (d): Bold 'left' suffix font size on desktop
const DESKTOP_YT_THUMB_TIME_KERNING      = '-0.07vw';                     // EDITABLE (d): Digits letter-spacing on desktop (matches '5:09' / '9:30')
const DESKTOP_YT_THUMB_SUFFIX_KERNING    = '-0.04vw';                     // EDITABLE (d): Bold 'left' suffix letter-spacing on desktop
const DESKTOP_YT_THUMB_SUFFIX_SP_LEFT    = '0.36vw';                      // EDITABLE (d): +/- margin-left spacing before 'left' on desktop

const MOBILE_YT_THUMB_TIME_SIZE          = '7.20vw';                      // EDITABLE (m): Digits ('7:43' / '6:59') font size on mobile
const MOBILE_YT_THUMB_SUFFIX_SIZE        = '4.25vw';                      // EDITABLE (m): Bold 'left' suffix font size on mobile
const MOBILE_YT_THUMB_TIME_KERNING       = '-0.14vw';                     // EDITABLE (m): Digits letter-spacing on mobile (matches '5:09' / '9:30')
const MOBILE_YT_THUMB_SUFFIX_KERNING     = '-0.08vw';                     // EDITABLE (m): Bold 'left' suffix letter-spacing on mobile
const MOBILE_YT_THUMB_SUFFIX_SP_LEFT     = '0.72vw';                      // EDITABLE (m): +/- margin-left spacing before 'left' on mobile

// Channel Y1 — Good Mythical Morning (5:00 AM Central Weekday Schedule) (JCV)
const MSD_GMM_ENABLED                 = true;                             // EDITABLE: Enable/disable Channel Y1 (Good Mythical Morning)
const MSD_GMM_CHANNEL_ID              = 'UC4PooiX37Pld1T8J5SYT-SQ';       // EDITABLE: @goodmythicalmorning YouTube channel ID
const MSD_GMM_PROXY_URL               = 'https://randymillerportfolio.com/api/gmm-proxy.php'; // EDITABLE: GoDaddy RSS proxy + cross-device dismiss store (auto-falls back to direct browser RSS if unavailable)
const MSD_GMM_SCHEDULE_TZ             = 'America/Chicago';                // EDITABLE: Release gate timezone (5:00 AM Central)
const MSD_GMM_RELEASE_HOUR_LOCAL      = 5;                                // EDITABLE: Local hour (0-23) when weekday episode becomes eligible to pop up
const MSD_GMM_MAX_AGE_HOURS           = 24;                               // EDITABLE: Max episode age (hours) to qualify as today's fresh popup
const MSD_GMM_REFRESH_MIN             = 5;                                // EDITABLE: Poll interval (minutes)
const MSD_GMM_TITLE_TEXT              = 'MYTHICAL MORNING';               // EDITABLE: Paired referential title underneath cell
const MSD_GMM_SHOW_EPISODE_WHEN_WIDE  = true;                             // EDITABLE: Promote to 'MYTHICAL MORNING · <EPISODE>' when expanded (2x2..4x4) & fitting cleanly
const MSD_GMM_RESET_SIZE_ON_DISMISS   = true;                             // EDITABLE: Reset cell back to 1x1 after dismissal / video completion so tomorrow starts fresh at 1x1
const MSD_GMM_TEST_MODE               = false;                            // EDITABLE: Set true to force-preview Channel Y1 anytime (press 'G' in test mode to toggle on/off)

// Channel Y2 — Flaawsome Talk (Flexible Weekday Late-Afternoon Schedule) (JCV)
const MSD_FLAAWSOME_ENABLED              = true;                          // EDITABLE: Enable/disable Channel Y2 (Flaawsome Talk)
const MSD_FLAAWSOME_CHANNEL_ID           = 'UCF6-DtXR5feBLW8k2WJpsTw';    // EDITABLE: @flaawsometalk (Kjersti Flaa) YouTube channel ID
const MSD_FLAAWSOME_PROXY_URL            = MSD_GMM_PROXY_URL;             // EDITABLE: Shared GoDaddy YouTube RSS + dismiss proxy (with automatic direct RSS fallback)
const MSD_FLAAWSOME_SCHEDULE_TZ          = 'America/Chicago';             // EDITABLE: Timezone for peak-window polling ('America/Chicago' = CST/CDT)
const MSD_FLAAWSOME_REFRESH_MIN          = 5;                             // EDITABLE: Normal background poll interval in minutes (outside peak window)
const MSD_FLAAWSOME_PEAK_REFRESH_MIN     = 1;                             // EDITABLE: Accelerated poll interval in minutes during peak window (1 = every minute)
const MSD_FLAAWSOME_PEAK_START_HOUR      = 15;                            // EDITABLE: Peak 1-min polling start hour in Central Time (15 = 3:00 PM CST/CDT)
const MSD_FLAAWSOME_PEAK_END_HOUR        = 17;                            // EDITABLE: Peak 1-min polling end hour in Central Time (17 = 5:00 PM CST/CDT; adjust e.g. 18 or 19 anytime)
const MSD_FLAAWSOME_PEAK_WEEKDAYS_ONLY   = true;                          // EDITABLE: true = 1-min boost Mon-Fri only (normal 5-min check on weekends); false = daily
const MSD_FLAAWSOME_MAX_AGE_HOURS        = 24;                            // EDITABLE: Max episode age (hours) to qualify as a fresh unwatched popup
const MSD_FLAAWSOME_TITLE_TEXT           = 'FLAAWSOME TALK';              // EDITABLE: Paired referential title underneath cell
const MSD_FLAAWSOME_SHOW_EPISODE_WHEN_WIDE = true;                        // EDITABLE: Promote to 'FLAAWSOME TALK · <EPISODE>' when expanded (2x2..4x4) & fitting cleanly
const MSD_FLAAWSOME_RESET_SIZE_ON_DISMISS  = true;                        // EDITABLE: Reset cell back to 1x1 after dismissal / video completion
const MSD_FLAAWSOME_TEST_MODE            = false;                         // EDITABLE: Set true to force-preview Channel Y2 anytime (press 'F' in test mode to toggle on/off)

// Channel Y3 — Sabine Hossenfelder (Daily Science News — Typically 10:00 AM CST / 16:00 UTC) (JCV)
const MSD_SABINE_ENABLED                 = true;                          // EDITABLE: Enable/disable Channel Y3 (Sabine Hossenfelder)
const MSD_SABINE_CHANNEL_ID              = 'UC1yNl2E66ZzKApQdRuTQ4tw';    // EDITABLE: @SabineHossenfelder main daily YouTube channel ID
const MSD_SABINE_PROXY_URL               = MSD_GMM_PROXY_URL;             // EDITABLE: Shared GoDaddy YouTube RSS + dismiss proxy
const MSD_SABINE_SCHEDULE_TZ             = 'America/Chicago';             // EDITABLE: Timezone for peak-window polling ('America/Chicago' = CST/CDT)
const MSD_SABINE_REFRESH_MIN             = 5;                             // EDITABLE: Normal background poll interval in minutes
const MSD_SABINE_PEAK_REFRESH_MIN        = 1;                             // EDITABLE: Accelerated 1-min poll interval during her daily 10:00-11:00 AM Central release window
const MSD_SABINE_PEAK_START_HOUR         = 10;                            // EDITABLE: Peak 1-min polling start hour in Central Time (10 = 10:00 AM CST / 16:00 UTC)
const MSD_SABINE_PEAK_END_HOUR           = 11;                            // EDITABLE: Peak 1-min polling end hour in Central Time (11 = 11:00 AM; covers CST & CDT transitions)
const MSD_SABINE_PEAK_WEEKDAYS_ONLY      = false;                         // EDITABLE: false = daily (she posts on Saturdays & Sundays too)
const MSD_SABINE_MAX_AGE_HOURS           = 24;                            // EDITABLE: Max episode age (hours) to qualify as a fresh unwatched popup
const MSD_SABINE_TITLE_TEXT              = 'SABINE HOSSENFELDER';         // EDITABLE: Paired referential title underneath cell
const MSD_SABINE_SHOW_EPISODE_WHEN_WIDE  = true;                          // EDITABLE: Promote to 'SABINE HOSSENFELDER · <EPISODE>' when expanded (2x2..4x4) & fitting cleanly
const MSD_SABINE_RESET_SIZE_ON_DISMISS   = true;                          // EDITABLE: Reset cell back to 1x1 after dismissal / video completion
const MSD_SABINE_TEST_MODE               = false;                         // EDITABLE: Set true to force-preview Channel Y3 anytime (press 'S' in test mode to toggle on/off)

// Channel Y4 — The Dave Cullen Show (Daily / Semi-Daily Flexible Schedule) (JCV)
const MSD_DAVE_CULLEN_ENABLED            = true;                          // EDITABLE: Enable/disable Channel Y4 (The Dave Cullen Show)
const MSD_DAVE_CULLEN_CHANNEL_ID         = 'UCDVb4m_5QHhZElT47E1oODg';    // EDITABLE: @TheDaveCullenShow YouTube channel ID
const MSD_DAVE_CULLEN_PROXY_URL          = MSD_GMM_PROXY_URL;             // EDITABLE: Shared GoDaddy YouTube RSS + dismiss proxy
const MSD_DAVE_CULLEN_SCHEDULE_TZ        = 'America/Chicago';             // EDITABLE: Timezone for schedule/polling ('America/Chicago' = CST/CDT)
const MSD_DAVE_CULLEN_REFRESH_MIN        = 5;                             // EDITABLE: Background poll interval in minutes
const MSD_DAVE_CULLEN_MAX_AGE_HOURS      = 24;                            // EDITABLE: Max episode age (hours) to qualify as a fresh unwatched popup
const MSD_DAVE_CULLEN_TITLE_TEXT         = 'THE DAVE CULLEN SHOW';        // EDITABLE: Paired referential title underneath cell
const MSD_DAVE_CULLEN_SHOW_EPISODE_WHEN_WIDE = true;                      // EDITABLE: Promote to 'THE DAVE CULLEN SHOW · <EPISODE>' when expanded (2x2..4x4) & fitting cleanly
const MSD_DAVE_CULLEN_RESET_SIZE_ON_DISMISS  = true;                      // EDITABLE: Reset cell back to 1x1 after dismissal / video completion
const MSD_DAVE_CULLEN_TEST_MODE          = false;                         // EDITABLE: Set true to force-preview Channel Y4 anytime (press 'D' in test mode to toggle on/off)

const MSD_GMM_STROKE_COLOR            = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Resting border color
const MSD_GMM_PLAY_COLOR              = '#ff3b3b';                        // EDITABLE: Movies-App circular lower-right Play button ring & triangle color
const MSD_GMM_PLAY_HOVER_COLOR        = '#ff5252';                        // EDITABLE: Play button hover highlight color
const MSD_GMM_BTN_BG                  = 'rgba(0, 0, 0, 0.48)';            // EDITABLE: Discrete circular hover button backdrop fill
const MSD_GMM_PLAYING_BTN_BG          = 'rgba(8, 10, 15, 0.90)';          // EDITABLE: Opaque dark control fill over GPU YouTube iframe
const MSD_GMM_PLAYING_IDLE_OPACITY    = '0';                              // EDITABLE: 0 = completely hidden while watching; appears only on hover
const MSD_GMM_DISMISS_COLOR           = 'rgba(255, 255, 255, 0.85)';      // EDITABLE: Discrete Dismiss (×) & Resize icon color
const MSD_GMM_DISMISS_STROKE          = 'rgba(255, 255, 255, 0.42)';      // EDITABLE: Discrete Dismiss (×) & Resize resting ring color
const MSD_GMM_DISMISS_HOVER_BG        = 'rgba(255, 0, 0, 0.82)';          // EDITABLE: Movies-App red fill when hovering Dismiss (×)

const DESKTOP_GMM_BTN_SIZE            = '2.45vw';                         // EDITABLE (d): Lower-right hover circle button diameter on desktop
const DESKTOP_GMM_BTN_STROKE          = '0.22vw';                         // EDITABLE (d): Circular Play ring thickness on desktop (Movies-App style)
const DESKTOP_GMM_DISMISS_STROKE_W    = '0.13vw';                         // EDITABLE (d): Discrete Dismiss / Resize circle border thickness on desktop
const DESKTOP_GMM_PLAY_ICON_SIZE      = '0.96vw';                         // EDITABLE (d): Play triangle icon size on desktop
const DESKTOP_GMM_ICON_SIZE           = '1.08vw';                         // EDITABLE (d): Dismiss (×) / Resize icon size on desktop
const DESKTOP_GMM_BTN_INSET           = '0.85vw';                         // EDITABLE (d): Inset from lower-right corner on desktop
const DESKTOP_GMM_PLAYING_BOTTOM      = '2.95vw';                         // EDITABLE (d): Lower-right bottom inset while playing on desktop (clears YouTube's bottom scrub/fullscreen bar)
const DESKTOP_GMM_BTN_SP              = '0.52vw';                         // EDITABLE (d): +/- margin-left spacing between hover action buttons on desktop

const MOBILE_GMM_BTN_SIZE             = '5.40vw';                         // EDITABLE (m): Lower-right hover circle button diameter on mobile
const MOBILE_GMM_BTN_STROKE           = '0.48vw';                         // EDITABLE (m): Circular Play ring thickness on mobile
const MOBILE_GMM_DISMISS_STROKE_W     = '0.28vw';                         // EDITABLE (m): Discrete Dismiss / Resize circle border thickness on mobile
const MOBILE_GMM_PLAY_ICON_SIZE       = '2.12vw';                         // EDITABLE (m): Play triangle icon size on mobile
const MOBILE_GMM_ICON_SIZE            = '2.38vw';                         // EDITABLE (m): Dismiss (×) / Resize icon size on mobile
const MOBILE_GMM_BTN_INSET            = '1.80vw';                         // EDITABLE (m): Inset from lower-right corner on mobile
const MOBILE_GMM_PLAYING_BOTTOM       = '8.50vw';                         // EDITABLE (m): Lower-right bottom inset while playing on mobile (clears YouTube's bottom scrub/fullscreen bar)
const MOBILE_GMM_BTN_SP               = '1.15vw';                         // EDITABLE (m): +/- margin-left spacing between hover action buttons on mobile

//>  ████████████████████████████████████  APPLY JCV VARIABLES TO :ROOT

function applyMsdJcvVariables() {
  const root = document.documentElement.style;

  // Background
  root.setProperty('--msd-bg-color-top',               MSD_BG_COLOR_TOP);
  root.setProperty('--msd-bg-color-bottom',            MSD_BG_COLOR_BOTTOM);
  root.setProperty('--msd-bg-gradient',                MSD_BG_GRADIENT);
  root.setProperty('--gradient',                       MSD_BG_GRADIENT);

  // Startup Screen, Gradual Fades & Layered Shadows
  root.setProperty('--msd-fade-duration',              MSD_FADE_DURATION);
  root.setProperty('--desktop-startup-logo-size',      DESKTOP_STARTUP_LOGO_SIZE);
  root.setProperty('--mobile-startup-logo-size',       MOBILE_STARTUP_LOGO_SIZE);
  root.setProperty('--msd-startup-pulse-duration',     MSD_STARTUP_PULSE_DURATION);
  root.setProperty('--msd-startup-fade-in',            `${MSD_STARTUP_FADE_IN_MS}ms`);
  root.setProperty('--msd-dashboard-fade-in',          `${MSD_DASHBOARD_FADE_IN_MS}ms`);
  root.setProperty('--startup-logo-shadow-1-offset-x', SHADOW_1_OFFSET_X);
  root.setProperty('--startup-logo-shadow-1-offset-y', SHADOW_1_OFFSET_Y);
  root.setProperty('--startup-logo-shadow-1-blur',     SHADOW_1_BLUR);
  root.setProperty('--startup-logo-shadow-1-opacity',  SHADOW_1_OPACITY);
  root.setProperty('--startup-logo-shadow-1-scale',    SHADOW_1_SCALE);
  root.setProperty('--startup-logo-shadow-2-offset-x', SHADOW_2_OFFSET_X);
  root.setProperty('--startup-logo-shadow-2-offset-y', SHADOW_2_OFFSET_Y);
  root.setProperty('--startup-logo-shadow-2-blur',     SHADOW_2_BLUR);
  root.setProperty('--startup-logo-shadow-2-opacity',  SHADOW_2_OPACITY);
  root.setProperty('--startup-logo-shadow-2-scale',    SHADOW_2_SCALE);
  root.setProperty('--startup-logo-shadow-3-offset-x', SHADOW_3_OFFSET_X);
  root.setProperty('--startup-logo-shadow-3-offset-y', SHADOW_3_OFFSET_Y);
  root.setProperty('--startup-logo-shadow-3-blur',     SHADOW_3_BLUR);
  root.setProperty('--startup-logo-shadow-3-opacity',  SHADOW_3_OPACITY);
  root.setProperty('--startup-logo-shadow-3-scale',    SHADOW_3_SCALE);

  // Grid & Page Spacing (d & m)
  root.setProperty('--desktop-grid-cols',           DESKTOP_GRID_COLS);
  root.setProperty('--mobile-grid-cols',            MOBILE_GRID_COLS);
  root.setProperty('--desktop-page-pad-top',        DESKTOP_PAGE_PAD_TOP);
  root.setProperty('--desktop-page-pad-side',       DESKTOP_PAGE_PAD_SIDE);
  root.setProperty('--desktop-page-pad-bottom',     DESKTOP_PAGE_PAD_BOTTOM);
  root.setProperty('--desktop-grid-col-gap',        DESKTOP_GRID_COL_GAP);
  root.setProperty('--desktop-grid-row-gap',        DESKTOP_GRID_ROW_GAP);

  root.setProperty('--mobile-page-pad-top',         MOBILE_PAGE_PAD_TOP);
  root.setProperty('--mobile-page-pad-side',        MOBILE_PAGE_PAD_SIDE);
  root.setProperty('--mobile-page-pad-bottom',      MOBILE_PAGE_PAD_BOTTOM);
  root.setProperty('--mobile-grid-col-gap',         MOBILE_GRID_COL_GAP);
  root.setProperty('--mobile-grid-row-gap',         MOBILE_GRID_ROW_GAP);

  // Module Card Geometry
  root.setProperty('--desktop-module-aspect-ratio',        DESKTOP_MODULE_ASPECT_RATIO);
  root.setProperty('--mobile-module-aspect-ratio',         MOBILE_MODULE_ASPECT_RATIO);
  root.setProperty('--desktop-module-radius',              DESKTOP_MODULE_RADIUS);
  root.setProperty('--mobile-module-radius',               MOBILE_MODULE_RADIUS);
  root.setProperty('--desktop-module-stroke-width',        DESKTOP_MODULE_STROKE_WIDTH);
  root.setProperty('--mobile-module-stroke-width',         MOBILE_MODULE_STROKE_WIDTH);
  root.setProperty('--desktop-module-stroke-width-active', DESKTOP_MODULE_STROKE_WIDTH_ACTIVE);
  root.setProperty('--mobile-module-stroke-width-active',  MOBILE_MODULE_STROKE_WIDTH_ACTIVE);
  root.setProperty('--desktop-module-stroke-width-hover',  DESKTOP_MODULE_STROKE_WIDTH_HOVER);
  root.setProperty('--mobile-module-stroke-width-hover',   MOBILE_MODULE_STROKE_WIDTH_HOVER);
  root.setProperty('--desktop-module-pad',                 DESKTOP_MODULE_PAD);
  root.setProperty('--mobile-module-pad',                  MOBILE_MODULE_PAD);

  root.setProperty('--msd-module-bg',                      MSD_MODULE_BG);
  root.setProperty('--msd-module-stroke-color',            MSD_MODULE_STROKE_COLOR);
  root.setProperty('--msd-highlight-color',                MSD_HIGHLIGHT_FALLBACK_COLOR);
  root.setProperty('--msd-hover-stroke-color',             MSD_HOVER_STROKE_COLOR);
  root.setProperty('--msd-module-shadow',                  MSD_MODULE_SHADOW);
  root.setProperty('--msd-module-backdrop-filter',         MSD_MODULE_BACKDROP_FILTER);
  root.setProperty('--msd-empty-slot-bg',           MSD_EMPTY_SLOT_BG);
  root.setProperty('--msd-empty-slot-stroke-color', MSD_EMPTY_SLOT_STROKE_COLOR);

  // Universal Upper-Inside 3D Shadow Tinge (Size, Severity & Easy Backtrack Switches)
  const clampedShadeSeverity = Math.max(0, Math.min(1, Number(MSD_CELL_TOP_SHADE_SEVERITY) || 0));
  root.setProperty('--msd-cell-top-shade-severity',     String(clampedShadeSeverity));
  root.setProperty('--msd-cell-top-shade-mid-stop',     MSD_CELL_TOP_SHADE_MID_STOP);
  root.setProperty('--msd-cell-top-shade-blend',        MSD_CELL_TOP_SHADE_BLEND);
  root.setProperty('--desktop-cell-top-shade-size',     DESKTOP_CELL_TOP_SHADE_SIZE);
  root.setProperty('--mobile-cell-top-shade-size',      MOBILE_CELL_TOP_SHADE_SIZE);
  if (typeof document !== 'undefined' && document.documentElement) {
    const htmlCl = document.documentElement.classList;
    htmlCl.toggle('msd-no-top-shade-all',         !MSD_CELL_TOP_SHADE_ENABLED || clampedShadeSeverity <= 0);
    htmlCl.toggle('msd-no-top-shade-version',     !MSD_TOP_SHADE_ON_VERSION);
    htmlCl.toggle('msd-no-top-shade-datetime',    !MSD_TOP_SHADE_ON_DATETIME);
    htmlCl.toggle('msd-no-top-shade-sun',         !MSD_TOP_SHADE_ON_SUN);
    htmlCl.toggle('msd-no-top-shade-covers',      !MSD_TOP_SHADE_ON_COVERS);
    htmlCl.toggle('msd-no-top-shade-controllers', !MSD_TOP_SHADE_ON_CONTROLLERS);
    htmlCl.toggle('msd-no-top-shade-movies',      !MSD_TOP_SHADE_ON_MOVIES);
    htmlCl.toggle('msd-no-top-shade-batteries',   !MSD_TOP_SHADE_ON_BATTERIES);
    htmlCl.toggle('msd-no-top-shade-cameras',     !MSD_TOP_SHADE_ON_CAMERAS);
    htmlCl.toggle('msd-no-top-shade-wx-popups',   !MSD_TOP_SHADE_ON_WEATHER_POPUPS);
    htmlCl.toggle('msd-no-top-shade-fillers',     !MSD_TOP_SHADE_ON_SUN_MOON_FILLERS);
    htmlCl.toggle('msd-no-top-shade-gmm',         !MSD_TOP_SHADE_ON_GMM);
    htmlCl.toggle('msd-no-imminent-red',          !MSD_IMMINENT_RED_ENABLED);
  }
  root.setProperty('--msd-imminent-red-color',          MSD_IMMINENT_RED_COLOR);

  // Cell Referential Titles (Underneath Each Cell)
  root.setProperty('--msd-cell-title-font-style',   MSD_CELL_TITLE_FONT_STYLE);
  root.setProperty('--msd-cell-title-color',        MSD_CELL_TITLE_COLOR);
  root.setProperty('--msd-cell-title-opacity',      MSD_CELL_TITLE_OPACITY);
  root.setProperty('--msd-cell-title-align',        MSD_CELL_TITLE_ALIGN);
  root.setProperty('--msd-cell-title-transform',    MSD_CELL_TITLE_TRANSFORM);

  root.setProperty('--desktop-cell-title-size',     DESKTOP_CELL_TITLE_SIZE);
  root.setProperty('--desktop-cell-title-kerning',  DESKTOP_CELL_TITLE_KERNING);
  root.setProperty('--desktop-cell-title-sp-above', DESKTOP_CELL_TITLE_SP_ABOVE);
  root.setProperty('--desktop-cell-title-sp-below', DESKTOP_CELL_TITLE_SP_BELOW);

  root.setProperty('--mobile-cell-title-size',      MOBILE_CELL_TITLE_SIZE);
  root.setProperty('--mobile-cell-title-kerning',   MOBILE_CELL_TITLE_KERNING);
  root.setProperty('--desktop-cell-title-fit-kerning', DESKTOP_CELL_TITLE_FIT_KERNING);
  root.setProperty('--mobile-cell-title-fit-kerning',  MOBILE_CELL_TITLE_FIT_KERNING);
  root.setProperty('--mobile-cell-title-sp-above',  MOBILE_CELL_TITLE_SP_ABOVE);
  root.setProperty('--mobile-cell-title-sp-below',  MOBILE_CELL_TITLE_SP_BELOW);

  // Module 1: Version
  root.setProperty('--msd-version-label-font-style',  MSD_VERSION_LABEL_FONT_STYLE);
  root.setProperty('--msd-version-label-color',       MSD_VERSION_LABEL_COLOR);
  root.setProperty('--msd-version-label-kerning',     MSD_VERSION_LABEL_KERNING);
  root.setProperty('--msd-version-label-transform',   MSD_VERSION_LABEL_TRANSFORM);
  root.setProperty('--msd-version-num-font-style',    MSD_VERSION_NUM_FONT_STYLE);
  root.setProperty('--msd-version-num-color',         MSD_VERSION_NUM_COLOR);
  root.setProperty('--msd-version-num-line-height',   MSD_VERSION_NUM_LINE_HEIGHT);
  root.setProperty('--msd-version-stroke-color',      MSD_VERSION_STROKE_COLOR);

  root.setProperty('--desktop-version-label-size',         DESKTOP_VERSION_LABEL_SIZE);
  root.setProperty('--desktop-version-num-size',           DESKTOP_VERSION_NUM_SIZE);
  root.setProperty('--desktop-version-num-kerning',        DESKTOP_VERSION_NUM_KERNING);
  root.setProperty('--desktop-version-num-kerning-hyphen', DESKTOP_VERSION_NUM_KERNING_HYPHEN);
  root.setProperty('--desktop-version-sp-between',         DESKTOP_VERSION_SP_BETWEEN);
  root.setProperty('--desktop-version-stack-offset-y',     DESKTOP_VERSION_STACK_OFFSET_Y);
  root.setProperty('--desktop-version-tri-size',           DESKTOP_VERSION_TRI_SIZE);
  root.setProperty('--desktop-version-tri-inset',          DESKTOP_VERSION_TRI_INSET);
  root.setProperty('--mobile-version-label-size',          MOBILE_VERSION_LABEL_SIZE);
  root.setProperty('--mobile-version-num-size',            MOBILE_VERSION_NUM_SIZE);
  root.setProperty('--mobile-version-num-kerning',         MOBILE_VERSION_NUM_KERNING);
  root.setProperty('--mobile-version-num-kerning-hyphen',  MOBILE_VERSION_NUM_KERNING_HYPHEN);
  root.setProperty('--mobile-version-sp-between',          MOBILE_VERSION_SP_BETWEEN);
  root.setProperty('--mobile-version-stack-offset-y',      MOBILE_VERSION_STACK_OFFSET_Y);
  root.setProperty('--mobile-version-tri-size',            MOBILE_VERSION_TRI_SIZE);
  root.setProperty('--mobile-version-tri-inset',           MOBILE_VERSION_TRI_INSET);

  // Module 2: Doppler-Style Date
  root.setProperty('--msd-date-month-font-style',   MSD_DATE_MONTH_FONT_STYLE);
  root.setProperty('--msd-date-day-font-style',     MSD_DATE_DAY_FONT_STYLE);
  root.setProperty('--msd-date-weekday-font-style', MSD_DATE_WEEKDAY_FONT_STYLE);
  root.setProperty('--msd-date-color',              MSD_DATE_COLOR);
  root.setProperty('--msd-date-scale-x',            MSD_DATE_SCALE_X);
  root.setProperty('--msd-date-stroke-color',       MSD_DATE_STROKE_COLOR);

  root.setProperty('--desktop-date-font-size',      DESKTOP_DATE_FONT_SIZE);
  root.setProperty('--desktop-date-kerning',        DESKTOP_DATE_KERNING);
  root.setProperty('--desktop-date-word-sp',        DESKTOP_DATE_WORD_SP);
  root.setProperty('--mobile-date-font-size',       MOBILE_DATE_FONT_SIZE);
  root.setProperty('--mobile-date-kerning',         MOBILE_DATE_KERNING);
  root.setProperty('--mobile-date-word-sp',         MOBILE_DATE_WORD_SP);

  // Module 2b: Date Cell Moon Phase Backdrop
  root.setProperty('--desktop-date-moon-height',     DESKTOP_DATE_MOON_HEIGHT);
  root.setProperty('--mobile-date-moon-height',      MOBILE_DATE_MOON_HEIGHT);
  root.setProperty('--msd-date-moon-opacity',        MSD_DATE_MOON_OPACITY);
  root.setProperty('--msd-date-moon-blend-mode',     MSD_DATE_MOON_BLEND_MODE);
  root.setProperty('--msd-date-moon-ring-color',     MSD_DATE_MOON_RING_COLOR);
  root.setProperty('--desktop-date-moon-ring-width', DESKTOP_DATE_MOON_RING_WIDTH);
  root.setProperty('--mobile-date-moon-ring-width',  MOBILE_DATE_MOON_RING_WIDTH);

  // Module 3: Doppler-Style Time
  root.setProperty('--msd-time-hm-font-style',      MSD_TIME_HM_FONT_STYLE);
  root.setProperty('--msd-time-colon-font-style',   MSD_TIME_COLON_FONT_STYLE);
  root.setProperty('--msd-time-sec-font-style',     MSD_TIME_SEC_FONT_STYLE);
  root.setProperty('--msd-time-ampm-font-style',    MSD_TIME_AMPM_FONT_STYLE);
  root.setProperty('--msd-time-color',              MSD_TIME_COLOR);
  root.setProperty('--msd-time-ampm-color',         MSD_TIME_AMPM_COLOR);
  root.setProperty('--msd-time-stroke-color',       MSD_TIME_STROKE_COLOR);

  root.setProperty('--desktop-time-hm-size',        DESKTOP_TIME_HM_SIZE);
  root.setProperty('--desktop-time-sec-size',       DESKTOP_TIME_SEC_SIZE);
  root.setProperty('--desktop-time-ampm-size',      DESKTOP_TIME_AMPM_SIZE);
  root.setProperty('--desktop-time-hm-kerning',     DESKTOP_TIME_HM_KERNING);
  root.setProperty('--desktop-time-sec-kerning',    DESKTOP_TIME_SEC_KERNING);
  root.setProperty('--desktop-time-ampm-kerning',   DESKTOP_TIME_AMPM_KERNING);
  root.setProperty('--desktop-time-sec-sp-left',    DESKTOP_TIME_SEC_SP_LEFT);
  root.setProperty('--desktop-time-ampm-sp-left',   DESKTOP_TIME_AMPM_SP_LEFT);

  root.setProperty('--mobile-time-hm-size',         MOBILE_TIME_HM_SIZE);
  root.setProperty('--mobile-time-sec-size',        MOBILE_TIME_SEC_SIZE);
  root.setProperty('--mobile-time-ampm-size',       MOBILE_TIME_AMPM_SIZE);
  root.setProperty('--mobile-time-hm-kerning',      MOBILE_TIME_HM_KERNING);
  root.setProperty('--mobile-time-sec-kerning',     MOBILE_TIME_SEC_KERNING);
  root.setProperty('--mobile-time-ampm-kerning',    MOBILE_TIME_AMPM_KERNING);
  root.setProperty('--mobile-time-sec-sp-left',     MOBILE_TIME_SEC_SP_LEFT);
  root.setProperty('--mobile-time-ampm-sp-left',    MOBILE_TIME_AMPM_SP_LEFT);

  // Module 3b: Time Cell Analog Circle Clock Backdrop
  root.setProperty('--msd-time-clock-opacity',        MSD_TIME_CLOCK_OPACITY);
  root.setProperty('--msd-time-clock-ring-opacity',   MSD_TIME_CLOCK_RING_OPACITY);
  root.setProperty('--msd-time-clock-track-color',    MSD_TIME_CLOCK_TRACK_COLOR);
  root.setProperty('--msd-time-clock-hands-color',    MSD_TIME_CLOCK_HANDS_COLOR);
  root.setProperty('--msd-time-clock-stem-fade-stop', MSD_TIME_CLOCK_STEM_FADE_STOP);

  root.setProperty('--desktop-time-clock-height',     DESKTOP_TIME_CLOCK_HEIGHT);
  root.setProperty('--desktop-time-clock-scale',      DESKTOP_TIME_CLOCK_SCALE);
  root.setProperty('--desktop-time-clock-ring-width', DESKTOP_TIME_CLOCK_RING_WIDTH);
  root.setProperty('--desktop-time-clock-hand-width', DESKTOP_TIME_CLOCK_HAND_WIDTH);
  root.setProperty('--desktop-time-clock-sec-width',  DESKTOP_TIME_CLOCK_SEC_WIDTH);

  root.setProperty('--mobile-time-clock-height',      MOBILE_TIME_CLOCK_HEIGHT);
  root.setProperty('--mobile-time-clock-scale',       MOBILE_TIME_CLOCK_SCALE);
  root.setProperty('--mobile-time-clock-ring-width',  MOBILE_TIME_CLOCK_RING_WIDTH);
  root.setProperty('--mobile-time-clock-hand-width',  MOBILE_TIME_CLOCK_HAND_WIDTH);
  root.setProperty('--mobile-time-clock-sec-width',   MOBILE_TIME_CLOCK_SEC_WIDTH);

  // Module 4: Tulsa Temperature Odometer Cell
  root.setProperty('--msd-temp-font-style',           MSD_TEMP_FONT_STYLE);
  root.setProperty('--msd-temp-color',                MSD_TEMP_COLOR);
  root.setProperty('--msd-temp-stroke-color',         MSD_TEMP_STROKE_COLOR);
  root.setProperty('--msd-temp-odometer-easing',      MSD_TEMP_ODOMETER_EASING);
  root.setProperty('--msd-temp-drum-mask',            MSD_TEMP_DRUM_MASK);

  root.setProperty('--desktop-temp-font-size',        DESKTOP_TEMP_FONT_SIZE);
  root.setProperty('--desktop-temp-kerning',          DESKTOP_TEMP_KERNING);
  root.setProperty('--desktop-temp-deg-kerning',      DESKTOP_TEMP_DEG_KERNING);
  root.setProperty('--desktop-temp-deg-size',         DESKTOP_TEMP_DEG_SIZE);
  root.setProperty('--desktop-temp-deg-offset-y',     DESKTOP_TEMP_DEG_OFFSET_Y);

  root.setProperty('--mobile-temp-font-size',         MOBILE_TEMP_FONT_SIZE);
  root.setProperty('--mobile-temp-kerning',           MOBILE_TEMP_KERNING);
  root.setProperty('--mobile-temp-deg-kerning',       MOBILE_TEMP_DEG_KERNING);
  root.setProperty('--mobile-temp-deg-size',          MOBILE_TEMP_DEG_SIZE);
  root.setProperty('--mobile-temp-deg-offset-y',      MOBILE_TEMP_DEG_OFFSET_Y);

  // Spontaneous Popup Cell: High Wind
  root.setProperty('--msd-wind-font-style',           MSD_WIND_FONT_STYLE);
  root.setProperty('--msd-wind-color',                MSD_WIND_COLOR);
  root.setProperty('--msd-wind-stem-color',           MSD_WIND_STEM_COLOR);
  root.setProperty('--msd-wind-stem-opacity',         MSD_WIND_STEM_OPACITY);
  root.setProperty('--msd-wind-stem-fade-stop',       MSD_WIND_STEM_FADE_STOP);
  root.setProperty('--desktop-wind-font-size',        DESKTOP_WIND_FONT_SIZE);
  root.setProperty('--desktop-wind-kerning',          DESKTOP_WIND_KERNING);
  root.setProperty('--desktop-wind-stem-width',       DESKTOP_WIND_STEM_WIDTH);
  root.setProperty('--mobile-wind-font-size',         MOBILE_WIND_FONT_SIZE);
  root.setProperty('--mobile-wind-kerning',           MOBILE_WIND_KERNING);
  root.setProperty('--mobile-wind-stem-width',        MOBILE_WIND_STEM_WIDTH);

  // Module 5: Live Sun Sizzle Movie
  root.setProperty('--msd-sun-opacity',               MSD_SUN_OPACITY);
  root.setProperty('--msd-sun-blend-mode',            MSD_SUN_BLEND_MODE);
  root.setProperty('--msd-sun-hover-bg',              MSD_SUN_HOVER_BG);
  root.setProperty('--msd-sun-stroke-color',          MSD_SUN_STROKE_COLOR);
  root.setProperty('--desktop-sun-height',            DESKTOP_SUN_HEIGHT);
  root.setProperty('--desktop-sun-inner-scale',       DESKTOP_SUN_INNER_SCALE);
  root.setProperty('--desktop-sun-btn-size',          DESKTOP_SUN_BTN_SIZE);
  root.setProperty('--desktop-sun-btn-font-size',     DESKTOP_SUN_BTN_FONT_SIZE);
  root.setProperty('--desktop-sun-btn-gap',           DESKTOP_SUN_BTN_GAP);
  root.setProperty('--desktop-sun-btn-offset',        DESKTOP_SUN_BTN_OFFSET);
  root.setProperty('--mobile-sun-height',             MOBILE_SUN_HEIGHT);
  root.setProperty('--mobile-sun-inner-scale',        MOBILE_SUN_INNER_SCALE);
  root.setProperty('--mobile-sun-btn-size',           MOBILE_SUN_BTN_SIZE);
  root.setProperty('--mobile-sun-btn-font-size',      MOBILE_SUN_BTN_FONT_SIZE);
  root.setProperty('--mobile-sun-btn-gap',            MOBILE_SUN_BTN_GAP);
  root.setProperty('--mobile-sun-btn-offset',         MOBILE_SUN_BTN_OFFSET);

  // Module 6: Silver Age Comic Cover of the Day (BlowGlow & Color Shift)
  root.setProperty('--msd-comic-color-shift-duration', `${MSD_COMIC_COLOR_SHIFT_MS}ms`);
  root.setProperty('--msd-comic-stroke-color',         MSD_COMIC_STROKE_COLOR);
  root.setProperty('--msd-comic-glow-scale',           MSD_COMIC_GLOW_SCALE);
  root.setProperty('--msd-comic-glow-saturation',      MSD_COMIC_GLOW_SATURATION);
  root.setProperty('--msd-comic-glow-brightness',      MSD_COMIC_GLOW_BRIGHTNESS);
  root.setProperty('--msd-comic-glow-blend-mode',      MSD_COMIC_GLOW_BLEND_MODE);
  root.setProperty('--desktop-comic-glow-blur',        DESKTOP_COMIC_GLOW_BLUR);
  root.setProperty('--desktop-comic-glow-opacity',     DESKTOP_COMIC_GLOW_OPACITY);
  root.setProperty('--desktop-comic-title-line-height', DESKTOP_COMIC_TITLE_LINE_HEIGHT);
  root.setProperty('--desktop-comic-row-span',          DESKTOP_COMIC_ROW_SPAN);
  root.setProperty('--desktop-comic-remaster-dot-size',  DESKTOP_COMIC_REMASTER_DOT_SIZE);
  root.setProperty('--desktop-comic-remaster-dot-inset', DESKTOP_COMIC_REMASTER_DOT_INSET);
  root.setProperty('--mobile-comic-glow-blur',         MOBILE_COMIC_GLOW_BLUR);
  root.setProperty('--mobile-comic-glow-opacity',      MOBILE_COMIC_GLOW_OPACITY);
  root.setProperty('--mobile-comic-title-line-height', MOBILE_COMIC_TITLE_LINE_HEIGHT);
  root.setProperty('--mobile-comic-remaster-dot-size',  MOBILE_COMIC_REMASTER_DOT_SIZE);
  root.setProperty('--mobile-comic-remaster-dot-inset', MOBILE_COMIC_REMASTER_DOT_INSET);

  // Module 7: Comic Controller Cell
  root.setProperty('--msd-ctrl-label-font-style',      MSD_CTRL_LABEL_FONT_STYLE);
  root.setProperty('--msd-ctrl-label-color',           MSD_CTRL_LABEL_COLOR);
  root.setProperty('--msd-ctrl-track-off-bg',          MSD_CTRL_TRACK_OFF_BG);
  root.setProperty('--msd-ctrl-track-on-bg',           MSD_CTRL_TRACK_ON_BG);
  root.setProperty('--msd-ctrl-thumb-color',           MSD_CTRL_THUMB_COLOR);
  root.setProperty('--msd-ctrl-liked-color',           MSD_CTRL_LIKED_COLOR);
  root.setProperty('--msd-ctrl-loved-color',           MSD_CTRL_LOVED_COLOR);
  root.setProperty('--msd-ctrl-blackball-stroke-color', MSD_CTRL_BLACKBALL_STROKE_COLOR);
  root.setProperty('--desktop-ctrl-blackball-stroke',  DESKTOP_CTRL_BLACKBALL_STROKE);
  root.setProperty('--mobile-ctrl-blackball-stroke',   MOBILE_CTRL_BLACKBALL_STROKE);
  root.setProperty('--msd-engine-light-unlit-color',   MSD_ENGINE_LIGHT_UNLIT_COLOR);
  root.setProperty('--msd-engine-light-unlit-bg',      MSD_ENGINE_LIGHT_UNLIT_BG);
  root.setProperty('--msd-engine-light-unlit-border',  MSD_ENGINE_LIGHT_UNLIT_BORDER);
  root.setProperty('--msd-engine-light-lit-color',     MSD_ENGINE_LIGHT_LIT_COLOR);
  root.setProperty('--msd-engine-light-lit-bg',        MSD_ENGINE_LIGHT_LIT_BG);
  root.setProperty('--msd-engine-light-lit-border',    MSD_ENGINE_LIGHT_LIT_BORDER);
  root.setProperty('--msd-engine-light-lit-glow',      MSD_ENGINE_LIGHT_LIT_GLOW);
  root.setProperty('--desktop-ctrl-label-size',        DESKTOP_CTRL_LABEL_SIZE);
  root.setProperty('--desktop-ctrl-label-kerning',     DESKTOP_CTRL_LABEL_KERNING);
  root.setProperty('--desktop-ctrl-row-sp',            DESKTOP_CTRL_ROW_SP);
  root.setProperty('--desktop-ctrl-switch-w',          DESKTOP_CTRL_SWITCH_W);
  root.setProperty('--desktop-ctrl-switch-h',          DESKTOP_CTRL_SWITCH_H);
  root.setProperty('--desktop-ctrl-toggle-sp',         DESKTOP_CTRL_TOGGLE_SP);
  root.setProperty('--desktop-ctrl-btn-size',          DESKTOP_CTRL_BTN_SIZE);
  root.setProperty('--desktop-ctrl-btn-gap',            DESKTOP_CTRL_BTN_GAP);
  root.setProperty('--desktop-ctrl-timer-dot-size',     DESKTOP_CTRL_TIMER_DOT_SIZE);
  root.setProperty('--desktop-ctrl-timer-tri-length',   DESKTOP_CTRL_TIMER_TRI_LENGTH);
  root.setProperty('--desktop-ctrl-timer-outward-offset', DESKTOP_CTRL_TIMER_OUTWARD_OFFSET);
  root.setProperty('--desktop-ctrl-timer-shadow',       DESKTOP_CTRL_TIMER_SHADOW);
  root.setProperty('--mobile-ctrl-label-size',          MOBILE_CTRL_LABEL_SIZE);
  root.setProperty('--mobile-ctrl-label-kerning',       MOBILE_CTRL_LABEL_KERNING);
  root.setProperty('--mobile-ctrl-row-sp',              MOBILE_CTRL_ROW_SP);
  root.setProperty('--mobile-ctrl-switch-w',            MOBILE_CTRL_SWITCH_W);
  root.setProperty('--mobile-ctrl-switch-h',            MOBILE_CTRL_SWITCH_H);
  root.setProperty('--mobile-ctrl-toggle-sp',           MOBILE_CTRL_TOGGLE_SP);
  root.setProperty('--mobile-ctrl-btn-size',            MOBILE_CTRL_BTN_SIZE);
  root.setProperty('--mobile-ctrl-btn-gap',             MOBILE_CTRL_BTN_GAP);
  root.setProperty('--mobile-ctrl-timer-dot-size',      MOBILE_CTRL_TIMER_DOT_SIZE);
  root.setProperty('--mobile-ctrl-timer-tri-length',    MOBILE_CTRL_TIMER_TRI_LENGTH);
  root.setProperty('--mobile-ctrl-timer-outward-offset', MOBILE_CTRL_TIMER_OUTWARD_OFFSET);
  root.setProperty('--mobile-ctrl-timer-shadow',        MOBILE_CTRL_TIMER_SHADOW);
  root.setProperty('--msd-ctrl-timer-dot-color',        MSD_CTRL_TIMER_DOT_COLOR);

  // Module 8: Movies Hero Cell
  root.setProperty('--msd-movie-stroke-color',           MSD_MOVIE_STROKE_COLOR);
  root.setProperty('--desktop-movie-title-line-height',  DESKTOP_MOVIE_TITLE_LINE_HEIGHT);
  root.setProperty('--desktop-movie-title-max-lines',    DESKTOP_MOVIE_TITLE_MAX_LINES);
  root.setProperty('--mobile-movie-title-line-height',   MOBILE_MOVIE_TITLE_LINE_HEIGHT);
  root.setProperty('--mobile-movie-title-max-lines',     MOBILE_MOVIE_TITLE_MAX_LINES);
  root.setProperty('--desktop-movie-streamer-sp-above',  DESKTOP_MOVIE_STREAMER_SP_ABOVE);
  root.setProperty('--mobile-movie-streamer-sp-above',   MOBILE_MOVIE_STREAMER_SP_ABOVE);
  root.setProperty('--desktop-movie-streamer-size',      DESKTOP_MOVIE_STREAMER_SIZE);
  root.setProperty('--mobile-movie-streamer-size',       MOBILE_MOVIE_STREAMER_SIZE);
  root.setProperty('--msd-movie-streamer-stroke-color',     MSD_MOVIE_STREAMER_STROKE_COLOR);
  root.setProperty('--msd-movie-streamer-opacity',          MSD_MOVIE_STREAMER_OPACITY);
  root.setProperty('--msd-movie-not-streaming-stroke-mult', MSD_MOVIE_NOT_STREAMING_STROKE_MULT);

  // Module 10: AMC 20 (#1 Movie Visual Cell)
  root.setProperty('--msd-amc20-stroke-color',              MSD_AMC20_STROKE_COLOR);
  root.setProperty('--msd-mars-stroke-color',               MSD_MARS_STROKE_COLOR);
  root.setProperty('--msd-apod-ht-color',                   MSD_APOD_HOVER_TITLE_COLOR);
  root.setProperty('--msd-apod-ht-shadow',                  MSD_APOD_HOVER_TITLE_SHADOW);
  root.setProperty('--msd-apod-ht-scrim',                   MSD_APOD_HOVER_TITLE_SCRIM);
  root.setProperty('--msd-apod-ht-growth',                  String(MSD_APOD_HOVER_TITLE_GROWTH));
  root.setProperty('--desktop-apod-ht-size',                DESKTOP_APOD_HOVER_TITLE_SIZE);
  root.setProperty('--desktop-apod-ht-sub-size',            DESKTOP_APOD_HOVER_SUB_SIZE);
  root.setProperty('--mobile-apod-ht-size',                 MOBILE_APOD_HOVER_TITLE_SIZE);
  root.setProperty('--mobile-apod-ht-sub-size',             MOBILE_APOD_HOVER_SUB_SIZE);
  root.setProperty('--msd-mars-mono-filter',                MSD_MARS_MONO_FILTER);
  root.setProperty('--msd-mars-caption-color',              MSD_MARS_CAPTION_COLOR);
  root.setProperty('--msd-mars-btn-color',                  MSD_MARS_BTN_COLOR);
  root.setProperty('--desktop-mars-caption-size',           DESKTOP_MARS_CAPTION_SIZE);
  root.setProperty('--desktop-mars-btn-size',               DESKTOP_MARS_BTN_SIZE);
  root.setProperty('--desktop-mars-edge-inset',             DESKTOP_MARS_EDGE_INSET);
  root.setProperty('--mobile-mars-caption-size',            MOBILE_MARS_CAPTION_SIZE);
  root.setProperty('--mobile-mars-btn-size',                MOBILE_MARS_BTN_SIZE);
  root.setProperty('--mobile-mars-edge-inset',              MOBILE_MARS_EDGE_INSET);

  // Modules 11 & 12: Live Downtown Tulsa SkyCams + TC Corner Odometer
  root.setProperty('--msd-skycam-stroke-color',             MSD_SKYCAM_STROKE_COLOR);
  root.setProperty('--msd-skycam-zoom-scale',               MSD_SKYCAM_ZOOM_SCALE);
  root.setProperty('--msd-tc-corner-width',                 MSD_TC_CORNER_WIDTH);
  root.setProperty('--msd-tc-corner-height',                MSD_TC_CORNER_HEIGHT);
  root.setProperty('--msd-tc-corner-top',                  MSD_TC_CORNER_TOP);
  root.setProperty('--msd-tc-corner-right',                 MSD_TC_CORNER_RIGHT);
  root.setProperty('--msd-tc-corner-bg',                    MSD_TC_CORNER_BG);
  root.setProperty('--msd-tc-corner-radius',                MSD_TC_CORNER_RADIUS);
  root.setProperty('--msd-tc-corner-stroke-width',          MSD_TC_CORNER_STROKE_WIDTH);
  root.setProperty('--msd-tc-corner-stroke-color',          MSD_TC_CORNER_STROKE_COLOR);
  root.setProperty('--msd-tc-corner-font-size',             MSD_TC_CORNER_FONT_SIZE);

  // Module 13: Live YouTube Outdoor & Nature Cam
  root.setProperty('--msd-nature-stroke-color',             MSD_NATURE_CAM_STROKE_COLOR);
  root.setProperty('--msd-nature-zoom-base',                MSD_NATURE_CAM_ZOOM_SCALE);
  root.setProperty('--msd-nature-extra-zoom-1x1',           String(MSD_NATURE_CAM_EXTRA_ZOOM_1X1));
  root.setProperty('--msd-nature-extra-zoom-2x2',           String(MSD_NATURE_CAM_EXTRA_ZOOM_2X2));
  root.setProperty('--msd-nature-extra-zoom-3x3',           String(MSD_NATURE_CAM_EXTRA_ZOOM_3X3));
  root.setProperty('--msd-nature-extra-zoom-4x4',           String(MSD_NATURE_CAM_EXTRA_ZOOM_4X4));

  // Module 9: Spontaneous Weather Alert Banner Popup Cells
  root.setProperty('--msd-banner-cell-title-opacity',       MSD_BANNER_CELL_TITLE_OPACITY);
  root.setProperty('--desktop-banner-icon-size',            DESKTOP_BANNER_ICON_SIZE);
  root.setProperty('--desktop-banner-title-size',           DESKTOP_BANNER_TITLE_SIZE);
  root.setProperty('--desktop-banner-title-kerning',        DESKTOP_BANNER_TITLE_KERNING);
  root.setProperty('--desktop-banner-title-sp-above',       DESKTOP_BANNER_TITLE_SP_ABOVE);
  root.setProperty('--desktop-banner-short-icon-size',      DESKTOP_BANNER_SHORT_ICON_SIZE);
  root.setProperty('--desktop-banner-short-title-size',     DESKTOP_BANNER_SHORT_TITLE_SIZE);
  root.setProperty('--desktop-banner-short-sp-above',       DESKTOP_BANNER_SHORT_SP_ABOVE);
  root.setProperty('--desktop-banner-subtitle-line-sp',     DESKTOP_BANNER_SUBTITLE_LINE_SP);
  root.setProperty('--mobile-banner-icon-size',             MOBILE_BANNER_ICON_SIZE);
  root.setProperty('--mobile-banner-title-size',            MOBILE_BANNER_TITLE_SIZE);
  root.setProperty('--mobile-banner-title-kerning',         MOBILE_BANNER_TITLE_KERNING);
  root.setProperty('--mobile-banner-title-sp-above',        MOBILE_BANNER_TITLE_SP_ABOVE);
  root.setProperty('--mobile-banner-short-icon-size',       MOBILE_BANNER_SHORT_ICON_SIZE);
  root.setProperty('--mobile-banner-short-title-size',      MOBILE_BANNER_SHORT_TITLE_SIZE);
  root.setProperty('--mobile-banner-short-sp-above',        MOBILE_BANNER_SHORT_SP_ABOVE);
  root.setProperty('--mobile-banner-subtitle-line-sp',      MOBILE_BANNER_SUBTITLE_LINE_SP);

  // Module 9b: Weather Alert Modal (m & d)
  root.setProperty('--desktop-alert-modal-width',           DESKTOP_ALERT_MODAL_WIDTH);
  root.setProperty('--desktop-alert-modal-pad',             DESKTOP_ALERT_MODAL_PAD);
  root.setProperty('--desktop-alert-modal-radius',          DESKTOP_ALERT_MODAL_RADIUS);
  root.setProperty('--desktop-alert-modal-accent-bar',      DESKTOP_ALERT_MODAL_ACCENT_BAR);
  root.setProperty('--desktop-alert-modal-icon-size',       DESKTOP_ALERT_MODAL_ICON_SIZE);
  root.setProperty('--desktop-alert-modal-title-size',      DESKTOP_ALERT_MODAL_TITLE_SIZE);
  root.setProperty('--desktop-alert-modal-body-size',       DESKTOP_ALERT_MODAL_BODY_SIZE);
  root.setProperty('--desktop-alert-modal-close-size',      DESKTOP_ALERT_MODAL_CLOSE_SIZE);
  root.setProperty('--mobile-alert-modal-width',            MOBILE_ALERT_MODAL_WIDTH);
  root.setProperty('--mobile-alert-modal-pad',              MOBILE_ALERT_MODAL_PAD);
  root.setProperty('--mobile-alert-modal-radius',           MOBILE_ALERT_MODAL_RADIUS);
  root.setProperty('--mobile-alert-modal-accent-bar',       MOBILE_ALERT_MODAL_ACCENT_BAR);
  root.setProperty('--mobile-alert-modal-icon-size',        MOBILE_ALERT_MODAL_ICON_SIZE);
  root.setProperty('--mobile-alert-modal-title-size',       MOBILE_ALERT_MODAL_TITLE_SIZE);
  root.setProperty('--mobile-alert-modal-body-size',        MOBILE_ALERT_MODAL_BODY_SIZE);
  root.setProperty('--mobile-alert-modal-close-size',       MOBILE_ALERT_MODAL_CLOSE_SIZE);

  // Module 9: Amazfit Active Max Watch Cell
  root.setProperty('--msd-watch-stroke-color',          MSD_WATCH_STROKE_COLOR);
  root.setProperty('--msd-watch-ring-tilt-deg',         MSD_WATCH_RING_TILT_DEG);
  root.setProperty('--msd-watch-ring-opacity',          MSD_WATCH_RING_OPACITY);
  root.setProperty('--msd-watch-ring-track-color',      MSD_WATCH_RING_TRACK_COLOR);
  root.setProperty('--msd-watch-ring-arc-color',        MSD_WATCH_RING_ARC_COLOR);
  root.setProperty('--msd-watch-eyebrow-font-style',    MSD_WATCH_EYEBROW_FONT_STYLE);
  root.setProperty('--msd-watch-eyebrow-color',         MSD_WATCH_EYEBROW_COLOR);
  root.setProperty('--msd-watch-val-font-style',        MSD_WATCH_VAL_FONT_STYLE);
  root.setProperty('--msd-watch-val-color',             MSD_WATCH_VAL_COLOR);
  root.setProperty('--msd-watch-unit-font-style',       MSD_WATCH_UNIT_FONT_STYLE);
  root.setProperty('--msd-watch-unit-color',            MSD_WATCH_UNIT_COLOR);
  root.setProperty('--msd-watch-ram-font-style',        MSD_WATCH_RAM_FONT_STYLE);
  root.setProperty('--msd-watch-ram-color',             MSD_WATCH_RAM_COLOR);

  root.setProperty('--desktop-watch-ring-height',       DESKTOP_WATCH_RING_HEIGHT);
  root.setProperty('--desktop-watch-ring-width',        DESKTOP_WATCH_RING_WIDTH);
  root.setProperty('--desktop-watch-eyebrow-size',      DESKTOP_WATCH_EYEBROW_SIZE);
  root.setProperty('--desktop-watch-eyebrow-kerning',   DESKTOP_WATCH_EYEBROW_KERNING);
  root.setProperty('--desktop-watch-val-size',          DESKTOP_WATCH_VAL_SIZE);
  root.setProperty('--desktop-watch-val-kerning',       DESKTOP_WATCH_VAL_KERNING);
  root.setProperty('--desktop-watch-unit-size',         DESKTOP_WATCH_UNIT_SIZE);
  root.setProperty('--desktop-watch-unit-kerning',      DESKTOP_WATCH_UNIT_KERNING);
  root.setProperty('--desktop-watch-unit-sp-left',      DESKTOP_WATCH_UNIT_SP_LEFT);
  root.setProperty('--desktop-watch-ram-size',          DESKTOP_WATCH_RAM_SIZE);
  root.setProperty('--desktop-watch-ram-kerning',       DESKTOP_WATCH_RAM_KERNING);
  root.setProperty('--desktop-watch-sp-above-hero',     DESKTOP_WATCH_SP_ABOVE_HERO);
  root.setProperty('--desktop-watch-sp-below-hero',     DESKTOP_WATCH_SP_BELOW_HERO);

  root.setProperty('--mobile-watch-ring-height',        MOBILE_WATCH_RING_HEIGHT);
  root.setProperty('--mobile-watch-ring-width',         MOBILE_WATCH_RING_WIDTH);
  root.setProperty('--mobile-watch-eyebrow-size',       MOBILE_WATCH_EYEBROW_SIZE);
  root.setProperty('--mobile-watch-eyebrow-kerning',    MOBILE_WATCH_EYEBROW_KERNING);
  root.setProperty('--mobile-watch-val-size',           MOBILE_WATCH_VAL_SIZE);
  root.setProperty('--mobile-watch-val-kerning',        MOBILE_WATCH_VAL_KERNING);
  root.setProperty('--mobile-watch-unit-size',          MOBILE_WATCH_UNIT_SIZE);
  root.setProperty('--mobile-watch-unit-kerning',       MOBILE_WATCH_UNIT_KERNING);
  root.setProperty('--mobile-watch-unit-sp-left',       MOBILE_WATCH_UNIT_SP_LEFT);
  root.setProperty('--mobile-watch-ram-size',           MOBILE_WATCH_RAM_SIZE);
  root.setProperty('--mobile-watch-ram-kerning',        MOBILE_WATCH_RAM_KERNING);
  root.setProperty('--mobile-watch-sp-above-hero',      MOBILE_WATCH_SP_ABOVE_HERO);
  root.setProperty('--mobile-watch-sp-below-hero',      MOBILE_WATCH_SP_BELOW_HERO);

  // Module 9b: Dedicated iPhone Battery Cell (iphone-battery)
  root.setProperty('--msd-iphone-stroke-color',         MSD_IPHONE_STROKE_COLOR);
  root.setProperty('--msd-iphone-crit-bg',              MSD_IPHONE_CRIT_BG);
  root.setProperty('--msd-iphone-crit-stroke-light',    MSD_IPHONE_CRIT_STROKE_LIGHT);
  root.setProperty('--msd-iphone-crit-stroke-dark',     MSD_IPHONE_CRIT_STROKE_DARK);
  root.setProperty('--msd-iphone-crit-pulse-sec',       MSD_IPHONE_CRIT_PULSE_SEC);
  root.setProperty('--msd-iphone-bolt-color',           MSD_IPHONE_BOLT_COLOR);
  root.setProperty('--msd-iphone-bolt-opacity',         MSD_IPHONE_BOLT_OPACITY);
  root.setProperty('--desktop-apple-stack-gap',         DESKTOP_APPLE_STACK_GAP);
  root.setProperty('--desktop-iphone-bolt-size',        DESKTOP_IPHONE_BOLT_SIZE);
  root.setProperty('--desktop-iphone-bolt-sp-above',    DESKTOP_IPHONE_BOLT_SP_ABOVE);
  root.setProperty('--desktop-iphone-bolt-sp-below',    DESKTOP_IPHONE_BOLT_SP_BELOW);
  root.setProperty('--mobile-apple-stack-gap',          MOBILE_APPLE_STACK_GAP);
  root.setProperty('--mobile-iphone-bolt-size',         MOBILE_IPHONE_BOLT_SIZE);
  root.setProperty('--mobile-iphone-bolt-sp-above',     MOBILE_IPHONE_BOLT_SP_ABOVE);
  root.setProperty('--mobile-iphone-bolt-sp-below',     MOBILE_IPHONE_BOLT_SP_BELOW);

  // Module 9g: Tulsa Imminent Rain Popup Cell (m & d)
  root.setProperty('--msd-rain-bg-light',               `url("${MSD_RAIN_BG_LIGHT_URL}")`);
  root.setProperty('--msd-rain-bg-moderate',            `url("${MSD_RAIN_BG_MODERATE_URL}")`);
  root.setProperty('--msd-rain-bg-heavy',               `url("${MSD_RAIN_BG_HEAVY_URL}")`);
  root.setProperty('--msd-rain-bg-scroll-sec',          MSD_RAIN_BG_SCROLL_SEC);
  root.setProperty('--msd-rain-bg-scrim',               MSD_RAIN_BG_SCRIM);
  root.setProperty('--msd-rain-top-shadow',             MSD_RAIN_TOP_SHADOW);
  root.setProperty('--msd-rain-stroke-color',           MSD_RAIN_STROKE_COLOR);
  root.setProperty('--msd-rain-when-font-style',        MSD_RAIN_WHEN_FONT_STYLE);
  root.setProperty('--msd-rain-when-color',             MSD_RAIN_WHEN_COLOR);
  root.setProperty('--msd-rain-amt-font-style',         MSD_RAIN_AMT_FONT_STYLE);
  root.setProperty('--msd-rain-amt-color',              MSD_RAIN_AMT_COLOR);
  root.setProperty('--msd-rain-text-shadow',            MSD_RAIN_TEXT_SHADOW);
  root.setProperty('--desktop-rain-top-shadow-h',       DESKTOP_RAIN_TOP_SHADOW_H);
  root.setProperty('--desktop-rain-when-size',          DESKTOP_RAIN_WHEN_SIZE);
  root.setProperty('--desktop-rain-when-kerning',       DESKTOP_RAIN_WHEN_KERNING);
  root.setProperty('--desktop-rain-amt-size',           DESKTOP_RAIN_AMT_SIZE);
  root.setProperty('--desktop-rain-amt-kerning',        DESKTOP_RAIN_AMT_KERNING);
  root.setProperty('--desktop-rain-sp-between',         DESKTOP_RAIN_SP_BETWEEN);
  root.setProperty('--mobile-rain-top-shadow-h',        MOBILE_RAIN_TOP_SHADOW_H);
  root.setProperty('--mobile-rain-when-size',           MOBILE_RAIN_WHEN_SIZE);
  root.setProperty('--mobile-rain-when-kerning',        MOBILE_RAIN_WHEN_KERNING);
  root.setProperty('--mobile-rain-amt-size',            MOBILE_RAIN_AMT_SIZE);
  root.setProperty('--mobile-rain-amt-kerning',         MOBILE_RAIN_AMT_KERNING);
  root.setProperty('--mobile-rain-sp-between',          MOBILE_RAIN_SP_BETWEEN);

  // Module 14: Temporary 1x1 Sun/Moon Gap-Filler Popup Cells (m & d)
  root.setProperty('--msd-sunmoon-hm-font-style',       MSD_SUNMOON_HM_FONT_STYLE);
  root.setProperty('--msd-sunmoon-ampm-font-style',     MSD_SUNMOON_AMPM_FONT_STYLE);
  root.setProperty('--msd-sunmoon-color',               MSD_SUNMOON_COLOR);
  root.setProperty('--msd-sunmoon-ampm-color',          MSD_SUNMOON_AMPM_COLOR);
  root.setProperty('--msd-sunmoon-text-shadow',         MSD_SUNMOON_TEXT_SHADOW);
  root.setProperty('--msd-sunmoon-moon-color',          MSD_SUNMOON_MOON_COLOR);
  root.setProperty('--msd-sunmoon-stroke-color',        MSD_SUNMOON_STROKE_COLOR);
  root.setProperty('--desktop-sunmoon-hm-size',         DESKTOP_SUNMOON_HM_SIZE);
  root.setProperty('--desktop-sunmoon-ampm-size',       DESKTOP_SUNMOON_AMPM_SIZE);
  root.setProperty('--desktop-sunmoon-hm-kerning',      DESKTOP_SUNMOON_HM_KERNING);
  root.setProperty('--desktop-sunmoon-ampm-sp-left',    DESKTOP_SUNMOON_AMPM_SP_LEFT);
  root.setProperty('--desktop-sunmoon-orb-height',      DESKTOP_SUNMOON_ORB_HEIGHT);
  root.setProperty('--mobile-sunmoon-hm-size',          MOBILE_SUNMOON_HM_SIZE);
  root.setProperty('--mobile-sunmoon-ampm-size',        MOBILE_SUNMOON_AMPM_SIZE);
  root.setProperty('--mobile-sunmoon-hm-kerning',       MOBILE_SUNMOON_HM_KERNING);
  root.setProperty('--mobile-sunmoon-ampm-sp-left',     MOBILE_SUNMOON_AMPM_SP_LEFT);
  root.setProperty('--mobile-sunmoon-orb-height',       MOBILE_SUNMOON_ORB_HEIGHT);

  // Module 15: Good Mythical Morning 5:00 AM Weekday Popup Cell (m & d)
  root.setProperty('--msd-gmm-stroke-color',            MSD_GMM_STROKE_COLOR);
  root.setProperty('--msd-gmm-play-color',              MSD_GMM_PLAY_COLOR);
  root.setProperty('--msd-gmm-play-hover-color',        MSD_GMM_PLAY_HOVER_COLOR);
  root.setProperty('--msd-gmm-btn-bg',                  MSD_GMM_BTN_BG);
  root.setProperty('--msd-gmm-playing-btn-bg',          MSD_GMM_PLAYING_BTN_BG);
  root.setProperty('--msd-gmm-playing-idle-opacity',    MSD_GMM_PLAYING_IDLE_OPACITY);
  root.setProperty('--msd-gmm-dismiss-color',           MSD_GMM_DISMISS_COLOR);
  root.setProperty('--msd-gmm-dismiss-stroke',          MSD_GMM_DISMISS_STROKE);
  root.setProperty('--msd-gmm-dismiss-hover-bg',        MSD_GMM_DISMISS_HOVER_BG);
  root.setProperty('--desktop-gmm-btn-size',            DESKTOP_GMM_BTN_SIZE);
  root.setProperty('--desktop-gmm-btn-stroke',          DESKTOP_GMM_BTN_STROKE);
  root.setProperty('--desktop-gmm-dismiss-stroke-w',    DESKTOP_GMM_DISMISS_STROKE_W);
  root.setProperty('--desktop-gmm-play-icon-size',      DESKTOP_GMM_PLAY_ICON_SIZE);
  root.setProperty('--desktop-gmm-icon-size',           DESKTOP_GMM_ICON_SIZE);
  root.setProperty('--desktop-gmm-btn-inset',           DESKTOP_GMM_BTN_INSET);
  root.setProperty('--desktop-gmm-playing-bottom',      DESKTOP_GMM_PLAYING_BOTTOM);
  root.setProperty('--desktop-gmm-btn-sp',              DESKTOP_GMM_BTN_SP);
  root.setProperty('--mobile-gmm-btn-size',             MOBILE_GMM_BTN_SIZE);
  root.setProperty('--mobile-gmm-btn-stroke',           MOBILE_GMM_BTN_STROKE);
  root.setProperty('--mobile-gmm-dismiss-stroke-w',     MOBILE_GMM_DISMISS_STROKE_W);
  root.setProperty('--mobile-gmm-play-icon-size',       MOBILE_GMM_PLAY_ICON_SIZE);
  root.setProperty('--mobile-gmm-icon-size',            MOBILE_GMM_ICON_SIZE);
  root.setProperty('--mobile-gmm-btn-inset',            MOBILE_GMM_BTN_INSET);
  root.setProperty('--mobile-gmm-playing-bottom',       MOBILE_GMM_PLAYING_BOTTOM);
  root.setProperty('--mobile-gmm-btn-sp',               MOBILE_GMM_BTN_SP);

  root.setProperty('--msd-yt-thumb-time-font-style',    MSD_YT_THUMB_TIME_FONT_STYLE);
  root.setProperty('--msd-yt-thumb-suffix-font-style',  MSD_YT_THUMB_SUFFIX_FONT_STYLE);
  root.setProperty('--msd-yt-thumb-time-color',         MSD_YT_THUMB_TIME_COLOR);
  root.setProperty('--msd-yt-thumb-suffix-color',       MSD_YT_THUMB_SUFFIX_COLOR);
  root.setProperty('--msd-yt-thumb-time-opacity',       MSD_YT_THUMB_TIME_OPACITY);
  root.setProperty('--msd-yt-thumb-time-shadow',        MSD_YT_THUMB_TIME_SHADOW);
  root.setProperty('--msd-yt-thumb-scrim-bg',           MSD_YT_THUMB_SCRIM_BG);
  root.setProperty('--desktop-yt-thumb-time-size',      DESKTOP_YT_THUMB_TIME_SIZE);
  root.setProperty('--desktop-yt-thumb-suffix-size',    DESKTOP_YT_THUMB_SUFFIX_SIZE);
  root.setProperty('--desktop-yt-thumb-time-kerning',   DESKTOP_YT_THUMB_TIME_KERNING);
  root.setProperty('--desktop-yt-thumb-suffix-kerning', DESKTOP_YT_THUMB_SUFFIX_KERNING);
  root.setProperty('--desktop-yt-thumb-suffix-sp-left', DESKTOP_YT_THUMB_SUFFIX_SP_LEFT);
  root.setProperty('--mobile-yt-thumb-time-size',       MOBILE_YT_THUMB_TIME_SIZE);
  root.setProperty('--mobile-yt-thumb-suffix-size',     MOBILE_YT_THUMB_SUFFIX_SIZE);
  root.setProperty('--mobile-yt-thumb-time-kerning',    MOBILE_YT_THUMB_TIME_KERNING);
  root.setProperty('--mobile-yt-thumb-suffix-kerning',  MOBILE_YT_THUMB_SUFFIX_KERNING);
  root.setProperty('--mobile-yt-thumb-suffix-sp-left',  MOBILE_YT_THUMB_SUFFIX_SP_LEFT);
}

applyMsdJcvVariables();

//>  ████████████████████████████████████  MODULE CONTROLLERS (VERSION, DATE, TIME)

function formatCleanDecimal(value, decimals = 1) {
  return Number(value.toFixed(decimals)).toString();
}

function formatVersionUpdateAge(versionDateStr) {
  const parts = String(versionDateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { text: 'TODAY', isToday: true };
  }

  const [y, m, d] = parts;
  const now = new Date();
  const updatedMidnight = new Date(y, m - 1, d);
  const todayMidnight   = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.max(0, Math.round((todayMidnight - updatedMidnight) / 86400000));

  if (diffDays === 0) {
    return { text: 'TODAY', isToday: true };
  }
  if (diffDays === 1) {
    return { text: 'YESTERDAY', isToday: false };
  }
  if (diffDays <= 30) {
    return { text: `${diffDays} DAYS AGO`, isToday: false };
  }
  if (diffDays <= 365) {
    const months = formatCleanDecimal(diffDays / 30.4375, 1);
    const unit = months === '1' ? 'MONTH' : 'MONTHS';
    return { text: `${months} ${unit} AGO`, isToday: false };
  }
  const years = formatCleanDecimal(diffDays / 365.25, 1);
  const unit = years === '1' ? 'YEAR' : 'YEARS';
  return { text: `${years} ${unit} AGO`, isToday: false };
}

function updateVersionTitle() {
  const { text, isToday } = formatVersionUpdateAge(VERSION_DATE);
  ['msdVersionTitle', 'msdFillerVersionTitle'].forEach((id) => {
    const titleEl = document.getElementById(id);
    if (!titleEl) return;
    titleEl.textContent = text;
    titleEl.classList.toggle('is-today', isToday);
  });
}

function updateVersionModule() {
  const hasRollover = String(VERSION_NUMBER).includes('-');
  const displayVersion = String(VERSION_NUMBER).replace(/-/g, '·');
  ['msdVersionValue', 'msdFillerVersionValue'].forEach((id) => {
    const valEl = document.getElementById(id);
    if (valEl) {
      valEl.textContent = displayVersion;
      valEl.classList.toggle('has-hyphen', hasRollover);
    }
  });
  updateVersionTitle();
  if (typeof document !== 'undefined') {
    document.title = `${displayVersion} MSD`;
  }
}

function getCurrentMoonPhaseFraction(date = new Date()) {
  // Known astronomical New Moon epoch: Jan 6, 2000 18:14:00 UTC
  const synodicMonthDays = 29.53058867;
  const knownNewMoonMs   = Date.UTC(2000, 0, 6, 18, 14, 0);
  const elapsedDays      = (date.getTime() - knownNewMoonMs) / 86400000;
  const phase            = ((elapsedDays % synodicMonthDays) + synodicMonthDays) % synodicMonthDays;
  return phase / synodicMonthDays; // 0..1 (0 = New, 0.25 = First Qtr, 0.5 = Full, 0.75 = Last Qtr)
}

let latestTulsaMoonData = { moonPhase: null, moonrise: null, moonset: null };

function getMoonPhaseName(phase) {
  if (typeof phase !== 'number' || Number.isNaN(phase)) return 'Moon Phase';
  const NEW_MOON_THRESHOLD  = 0.05;
  const FULL_MOON_THRESHOLD = 0.05;
  if (phase <= NEW_MOON_THRESHOLD || phase >= (1 - NEW_MOON_THRESHOLD)) return 'New Moon';
  if (phase > NEW_MOON_THRESHOLD && phase < 0.21) return 'Waxing Crescent';
  if (phase >= 0.21 && phase <= 0.29) return 'First Quarter';
  if (phase > 0.29 && phase < (0.5 - FULL_MOON_THRESHOLD)) return 'Waxing Gibbous';
  if (phase >= (0.5 - FULL_MOON_THRESHOLD) && phase <= (0.5 + FULL_MOON_THRESHOLD)) return 'Full Moon';
  if (phase > (0.5 + FULL_MOON_THRESHOLD) && phase < 0.71) return 'Waning Gibbous';
  if (phase >= 0.71 && phase <= 0.79) return 'Last Quarter';
  if (phase > 0.79 && phase < (1 - NEW_MOON_THRESHOLD)) return 'Waning Crescent';
  return 'Moon Phase';
}

function isMoonCurrentlyRisen(moonrise, moonset, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof moonrise !== 'number' || typeof moonset !== 'number') return false;
  if (moonrise < moonset) {
    return nowSec >= moonrise && nowSec < moonset;
  }
  return nowSec >= moonrise || nowSec < moonset;
}

function updateDateMoonPhase(date = new Date()) {
  const frameEl = document.getElementById('msdDateMoonFrame');
  const maskEl  = document.getElementById('msdDateMoonMask');
  const titleEl = document.getElementById('msdDateTitle');
  if (!frameEl || !maskEl) return;

  const moonPhase =
    typeof latestTulsaMoonData.moonPhase === 'number'
      ? latestTulsaMoonData.moonPhase
      : getCurrentMoonPhaseFraction(date);

  const rawIndex = Math.round(moonPhase * 30);
  let imgIndex   = ((rawIndex + MSD_DATE_MOON_IMAGE_OFFSET) % 30) + 1;
  if (imgIndex < 1)  imgIndex += 30;
  if (imgIndex > 30) imgIndex -= 30;

  const imgIndexStr = String(imgIndex).padStart(2, '0');
  const nextSrc     = `img/moon/2moon${imgIndexStr}.png`;
  const maskUrl     = `url(${nextSrc})`;

  if (maskEl.dataset.moonSrc !== nextSrc) {
    maskEl.dataset.moonSrc = nextSrc;
    maskEl.style.webkitMaskImage = maskUrl;
    maskEl.style.maskImage = maskUrl;
    frameEl.classList.add('is-loaded');
    console.log(`🌙 MSD Moon Phase: ${moonPhase.toFixed(3)} (${getMoonPhaseName(moonPhase)}) -> ${nextSrc}`);
  }

  // White when risen, live Tulsa temperature color when set
  const isRisen = isMoonCurrentlyRisen(latestTulsaMoonData.moonrise, latestTulsaMoonData.moonset);
  maskEl.classList.toggle('is-risen', isRisen);
  maskEl.classList.toggle('is-set', !isRisen);

  // Date cell referential title = exact Weather App moon phase name
  if (titleEl) {
    titleEl.textContent = getMoonPhaseName(moonPhase);
  }
}

let lastDateSignature = '';

function updateDateModule() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const now       = new Date();
  const month     = months[now.getMonth()];
  const day       = now.getDate();
  const dayOfWeek = days[now.getDay()];
  const sig       = `${month}_${day}_${dayOfWeek}`;

  if (sig === lastDateSignature) return;
  lastDateSignature = sig;

  const monthEl   = document.getElementById('msdDateMonth');
  const dayEl     = document.getElementById('msdDateDay');
  const weekdayEl = document.getElementById('msdDateWeekday');

  if (monthEl)   monthEl.textContent   = month;
  if (dayEl)     dayEl.textContent     = String(day);
  if (weekdayEl) weekdayEl.textContent = dayOfWeek;
  updateDateMoonPhase(now);
  updateVersionTitle();
}

function computeClockHourHandY2(hourDeg) {
  const timeModEl   = document.getElementById('msdModuleTime');
  const clockWrapEl = document.getElementById('msdTimeClockWrap');
  if (!timeModEl || !clockWrapEl) return 20.3;

  const innerW = timeModEl.clientWidth;
  const innerH = timeModEl.clientHeight;
  const wrapRect = clockWrapEl.getBoundingClientRect();
  if (innerW <= 0 || innerH <= 0 || wrapRect.height <= 0) return 20.3;

  const isDesktop = window.innerWidth >= 1024;
  const insetVw = parseFloat(isDesktop ? DESKTOP_TIME_CLOCK_HOUR_INSET : MOBILE_TIME_CLOCK_HOUR_INSET) || 0;
  const insetPx = (insetVw / 100) * window.innerWidth;

  const modStyle = getComputedStyle(timeModEl);
  const borderW  = parseFloat(modStyle.borderTopWidth) || 0;
  const outerR   = parseFloat(modStyle.borderTopLeftRadius) || 0;
  const innerR   = Math.max(0, outerR - borderW);

  const pxPerSvgUnit = wrapRect.height / 100;
  const clockScale = parseFloat(isDesktop ? DESKTOP_TIME_CLOCK_SCALE : MOBILE_TIME_CLOCK_SCALE) || 1;
  const handWidthSvg = (parseFloat(isDesktop ? DESKTOP_TIME_CLOCK_HAND_WIDTH : MOBILE_TIME_CLOCK_HAND_WIDTH) || 4.5) / clockScale;
  const capPadPx = (handWidthSvg * pxPerSvgUnit) / 2;

  const totalInsetPx = insetPx + capPadPx;
  const halfW = Math.max(2, innerW / 2 - totalInsetPx);
  const halfH = Math.max(2, innerH / 2 - totalInsetPx);
  const r     = Math.max(0, Math.min(innerR - totalInsetPx, halfW, halfH));

  const rad = (hourDeg * Math.PI) / 180;
  const ax  = Math.abs(Math.sin(rad));
  const ay  = Math.abs(Math.cos(rad));

  const tx = ax > 1e-6 ? halfW / ax : Infinity;
  const ty = ay > 1e-6 ? halfH / ay : Infinity;
  let distPx = Math.min(tx, ty);

  // Smoothly trace the inset rounded corners when the ray enters a corner quadrant
  if (r > 0) {
    const ix = distPx * ax;
    const iy = distPx * ay;
    const cx = halfW - r;
    const cy = halfH - r;
    if (ix > cx && iy > cy) {
      const b = ax * cx + ay * cy;
      const c = cx * cx + cy * cy - r * r;
      const disc = Math.max(0, b * b - c);
      distPx = b + Math.sqrt(disc);
    }
  }

  const lenSvg = distPx / pxPerSvgUnit;
  return 50 - lenSvg;
}

function updateTimeModule() {
  const now        = new Date();
  const rawHours   = now.getHours();
  let hours        = rawHours;
  const minutes    = now.getMinutes();
  const seconds    = now.getSeconds();
  const ampm       = rawHours >= 12 ? 'p' : 'a';
  hours            = hours % 12 || 12;

  const minutesStr = minutes < 10 ? `0${minutes}` : String(minutes);
  const secondsStr = seconds < 10 ? `0${seconds}` : String(seconds);
  const milHours   = rawHours < 10 ? `0${rawHours}` : String(rawHours);

  const hmEl        = document.getElementById('msdTimeHm');
  const secEl       = document.getElementById('msdTimeSec');
  const ampmEl      = document.getElementById('msdTimeAmpm');
  const timeTitleEl = document.getElementById('msdTimeTitle');

  if (hmEl)        hmEl.textContent        = `${hours}:${minutesStr}`;
  if (secEl)       secEl.textContent       = secondsStr;
  if (ampmEl)      ampmEl.textContent      = ampm;
  if (timeTitleEl) timeTitleEl.textContent = `${milHours}:${minutesStr}`;

  // Update analog circle clock hands behind digital time
  const hourHandEl = document.getElementById('msdClockHourHand');
  const minHandEl  = document.getElementById('msdClockMinHand');
  const secHandEl  = document.getElementById('msdClockSecHand');

  const exactSeconds = MSD_TIME_CLOCK_SWEEP_SECONDS
    ? seconds + now.getMilliseconds() / 1000
    : seconds;
  const hourDeg = ((hours % 12) + minutes / 60 + exactSeconds / 3600) * 30;
  const minDeg  = (minutes + exactSeconds / 60) * 6;
  const secDeg  = exactSeconds * 6;

  if (hourHandEl) {
    hourHandEl.setAttribute('y2', computeClockHourHandY2(hourDeg).toFixed(2));
    hourHandEl.setAttribute('transform', `rotate(${hourDeg} 50 50)`);
  }
  if (minHandEl) {
    minHandEl.setAttribute('y2', '-80');
    minHandEl.setAttribute('transform', `rotate(${minDeg} 50 50)`);
  }
  if (secHandEl && !MSD_TIME_CLOCK_SWEEP_SECONDS) {
    secHandEl.setAttribute('y2', '-80');
    secHandEl.setAttribute('transform', `rotate(${secDeg} 50 50)`);
  }
}

function startClockSecondSweep() {
  if (!MSD_TIME_CLOCK_SWEEP_SECONDS) return;
  const secHandEl = document.getElementById('msdClockSecHand');
  if (!secHandEl) return;
  secHandEl.setAttribute('y2', '-80');

  function frame() {
    const now = new Date();
    const secDeg = (now.getSeconds() + now.getMilliseconds() / 1000) * 6;
    secHandEl.setAttribute('transform', `rotate(${secDeg.toFixed(3)} 50 50)`);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function applyFixedWeatherBackground() {
  // Use a dedicated fixed background layer to prevent iOS Safari black-screen bounce glitches
  let bg = document.getElementById('fixed-bg');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'fixed-bg';
    bg.style.position = 'fixed';
    bg.style.top = '0';
    bg.style.left = '0';
    bg.style.right = '0';
    bg.style.bottom = '0';
    bg.style.zIndex = '-9999';
    bg.style.pointerEvents = 'none';
    document.body.insertBefore(bg, document.body.firstChild);
  }
  bg.style.backgroundImage = MSD_BG_GRADIENT;

  // Remove fixed attachment from body so iOS Safari renders overscrolls cleanly
  document.body.style.backgroundImage = 'none';
  document.body.style.backgroundAttachment = 'scroll';

  // Keep iOS overscroll (bounce) areas permanent black while gradient stays visible
  document.documentElement.style.backgroundColor = MSD_BG_OVERSCROLL_COLOR;
  document.body.style.backgroundColor = 'transparent';

  // Apply overscroll color to iOS Safari status bar (safe area)
  let metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) {
    metaTheme = document.createElement('meta');
    metaTheme.name = 'theme-color';
    document.head.appendChild(metaTheme);
  }
  metaTheme.content = MSD_BG_OVERSCROLL_COLOR;
}

const MSD_ASSOCIATED_CELL_GROUPS = {
  datetime:     ['msdCellDate', 'msdCellTime'],
  tulsaWeather: [
    'msdCellTemp',
    'msdCellWind',
    'msdCellDoppler',
    'msdCellTulsaRain',
    'msdCellTulsaRain2',
    'msdCellTulsaRain3',
    'msdCellTulsaRain4',
    'msdCellTulsaSnow'
  ],
  comic:        ['msdCellComic', 'msdCellComicCtrl'],
  world:        ['msdCellNature', 'msdCellNatureCtrl'],
  battery:      ['msdCellWatch', 'msdCellIphone'],
  movies:       ['msdCellMovie', 'msdCellAmc20'],
  space:        ['msdCellSun', 'msdCellMars', 'msdCellApod'],
  skycam:       ['msdCellSkycamA', 'msdCellSkycamB'],
  tc:           ['msdCellTcCam', 'msdCellTcWeather', 'msdCellTcFreezingRain'],
  version:      ['msdCellVersion', 'msdCellFillerVersion'],
  sunMoon:      ['msdCellFillerSunrise', 'msdCellFillerSunset', 'msdCellFillerMoonrise', 'msdCellFillerMoonset']
};

function initCurrentCellSelection() {
  Object.entries(MSD_ASSOCIATED_CELL_GROUPS).forEach(([groupName, ids]) => {
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.dataset.assocGroup = groupName;
    });
  });

  const isCellShown = (cell) =>
    Boolean(cell && !cell.classList.contains('is-hidden') && cell.style.display !== 'none');

  const getAssociatedGroupModules = (mod) => {
    if (!mod) return [];
    const cell = mod.closest('.msd-cell');
    if (!cell) return [mod];
    const group = cell.dataset.assocGroup;
    if (!group) {
      const sameCellMods = Array.from(cell.querySelectorAll('.msd-module:not(.is-empty-slot)'));
      return sameCellMods.length > 0 ? sameCellMods : [mod];
    }
    const peerCells = Array.from(
      document.querySelectorAll(`.msd-cell[data-assoc-group="${group}"]`)
    ).filter(isCellShown);
    const mods = [];
    peerCells.forEach((c) => {
      c.querySelectorAll('.msd-module:not(.is-empty-slot)').forEach((m) => mods.push(m));
    });
    return mods.length > 0 ? mods : [mod];
  };

  const clearAssocHover = () => {
    document
      .querySelectorAll('.msd-module.is-assoc-hover')
      .forEach((m) => m.classList.remove('is-assoc-hover'));
  };

  // Visual-only hover stroke sync across associated cell sets (mouse/pen only — no sticky touch hover)
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const mod = e.target?.closest?.('.msd-module:not(.is-empty-slot)');
    clearAssocHover();
    if (!mod) return;
    getAssociatedGroupModules(mod).forEach((m) => m.classList.add('is-assoc-hover'));
  });

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const nextMod = e.relatedTarget?.closest?.('.msd-module:not(.is-empty-slot)');
    if (!nextMod) {
      clearAssocHover();
    }
  });

  // Visual-only active stroke sync across associated sets (capture phase so e.stopPropagation()
  // inside camera shields or controller buttons never blocks stroke lighting; zero click action change!)
  document.addEventListener(
    'click',
    (e) => {
      const mod = e.target?.closest?.('.msd-module:not(.is-empty-slot)');
      if (!mod) return;
      const clickedControl = Boolean(e.target?.closest?.('button, a, input, select, label'));
      const wasCurrent = mod.classList.contains('is-current-cell');
      document
        .querySelectorAll('.msd-module.is-current-cell')
        .forEach((m) => m.classList.remove('is-current-cell'));
      if (!wasCurrent || clickedControl) {
        getAssociatedGroupModules(mod).forEach((m) => m.classList.add('is-current-cell'));
        // Re-sync on next frame in case an ON/OFF toggle button just revealed its partner cell
        requestAnimationFrame(() => {
          if (mod.classList.contains('is-current-cell')) {
            getAssociatedGroupModules(mod).forEach((m) => m.classList.add('is-current-cell'));
          }
        });
      }
    },
    true
  );
}

function dismissStartupLoader() {
  const loader = document.getElementById('startup-loader');
  const mainEl = document.getElementById('msdMain');

  if (mainEl) {
    mainEl.classList.add('is-ready');
  }

  if (loader && loader.style.display !== 'none') {
    loader.style.setProperty('animation', 'none', 'important');
    loader.style.setProperty('opacity', '1', 'important');
    void loader.offsetWidth; // Force reflow before gradual opacity fade-out
    loader.style.setProperty('transition', `opacity ${MSD_STARTUP_FADE_MS}ms ease-in-out`, 'important');
    loader.style.setProperty('opacity', '0', 'important');
    setTimeout(() => {
      loader.style.setProperty('display', 'none', 'important');
    }, MSD_STARTUP_FADE_MS);
  }
}

let lastDisplayedTempStr   = null;
let pendingStartupTemp     = null;
let startupOdoTimerId      = null;
let hasRolledTempOnStartup = false;

function setReelRestingDigit(reel, digitVal) {
  const cleanVal = ((digitVal % 10) + 10) % 10;
  reel.innerHTML = '';
  const num = document.createElement('span');
  num.className = 'msd-odo-digit';
  num.textContent = String(cleanVal);
  reel.appendChild(num);
  reel.classList.remove('is-rolling');
  reel.style.transition = 'none';
  reel.style.transform  = 'translateY(0)';
  reel.dataset.val      = String(cleanVal);
}

function mountReelRollStrip(reel) {
  reel.innerHTML = '';
  for (let cycle = 0; cycle < 3; cycle++) {
    for (let d = 0; d <= 9; d++) {
      const num = document.createElement('span');
      num.className = 'msd-odo-digit';
      num.textContent = String(d);
      reel.appendChild(num);
    }
  }
  reel.classList.add('is-rolling');
}

function buildOdometerSlots(container, chars) {
  container.innerHTML = '';
  chars.forEach((ch) => {
    const isDigit = ch >= '0' && ch <= '9';
    if (!isDigit) {
      const staticEl = document.createElement('span');
      staticEl.className = 'msd-odo-static';
      staticEl.dataset.type = 'static';
      staticEl.textContent = ch;
      container.appendChild(staticEl);
      return;
    }

    const slot = document.createElement('span');
    slot.className = 'msd-odo-slot';
    slot.dataset.type = 'digit';

    // Park at a single resting '0' at translateY(0) so window resizes NEVER jiggle
    const reel = document.createElement('span');
    reel.className = 'msd-odo-reel';
    setReelRestingDigit(reel, 0);
    slot.appendChild(reel);
    container.appendChild(slot);
  });
  void container.offsetHeight;
}

function rollOdometerReel(reel, targetDigit, delayMs = 0, forcedDir = 0) {
  if (!reel) return;
  const currentVal = parseInt(reel.dataset.val || '0', 10) % 10;
  const targetVal  = ((targetDigit % 10) + 10) % 10;

  const upSteps   = (targetVal - currentVal + 10) % 10;
  const downSteps = (currentVal - targetVal + 10) % 10;

  let steps = 0;
  if (upSteps === 0 && downSteps === 0) {
    return;
  } else if (forcedDir > 0) {
    steps = upSteps;
  } else if (forcedDir < 0) {
    steps = -downSteps;
  } else {
    steps = upSteps <= downSteps ? upSteps : -downSteps;
  }

  if (steps === 0) return;

  const durationMs  = Math.max(MSD_TEMP_ODOMETER_MIN_MS, Math.abs(steps) * MSD_TEMP_ODOMETER_STEP_MS);
  const startIndex  = 10 + currentVal;
  const targetIndex = startIndex + steps;

  if (reel._activeAnim) {
    reel._activeAnim.cancel();
    reel._activeAnim = null;
  }

  // Mount the 30-digit triple-cycle strip ONLY for the active roll
  mountReelRollStrip(reel);
  const fromTransform = `translateY(-${startIndex}em)`;
  const toTransform   = `translateY(-${targetIndex}em)`;
  reel.style.transform = fromTransform;
  reel.dataset.val = String(targetVal);

  if (typeof reel.animate === 'function') {
    const anim = reel.animate(
      [{ transform: fromTransform }, { transform: toTransform }],
      {
        duration: durationMs,
        delay: delayMs,
        easing: MSD_TEMP_ODOMETER_EASING,
        fill: 'forwards'
      }
    );
    reel._activeAnim = anim;
    anim.onfinish = () => {
      anim.cancel();
      if (reel._activeAnim === anim) reel._activeAnim = null;
      // Collapse back to a single resting digit at translateY(0) -> zero resize jiggle!
      setReelRestingDigit(reel, targetVal);
    };
  } else {
    setReelRestingDigit(reel, targetVal);
  }
}

function updateOdometerContainer(container, numericValue, { flashy = false } = {}) {
  if (!container || typeof numericValue !== 'number' || Number.isNaN(numericValue)) return;

  const targetStr = String(Math.round(numericValue));
  if (!flashy && targetStr === container.dataset.lastValue) return;
  container.dataset.lastValue = targetStr;

  const chars = targetStr.split('');
  const existingSlots = Array.from(container.children);
  const needsRebuild =
    existingSlots.length !== chars.length ||
    chars.some((ch, idx) => {
      const slot = existingSlots[idx];
      const isDigit = ch >= '0' && ch <= '9';
      return !slot || slot.dataset.type !== (isDigit ? 'digit' : 'static') || (!isDigit && slot.textContent !== ch);
    });

  if (needsRebuild) {
    buildOdometerSlots(container, chars);
  }

  const slots = Array.from(container.children);
  const digitEntries = [];
  chars.forEach((ch, idx) => {
    if (ch < '0' || ch > '9') return;
    const reel = slots[idx]?.querySelector('.msd-odo-reel');
    if (!reel) return;
    const currentVal = parseInt(reel.dataset.val || '0', 10) % 10;
    const targetVal  = parseInt(ch, 10);
    const upSteps    = (targetVal - currentVal + 10) % 10;
    const downSteps  = (currentVal - targetVal + 10) % 10;
    digitEntries.push({ reel, targetVal, upSteps, downSteps });
  });

  // Initial reveal: alternate opposite vertical directions (+1 / -1) picking the longer
  // physical journey. In-app updates: boringly incremental shortest path.
  const movingCount = digitEntries.filter((e) => e.upSteps !== 0).length;
  let dirs = digitEntries.map(() => 0);

  if (flashy && movingCount >= 2) {
    const dirsA = digitEntries.map((_, i) => (i % 2 === 0 ? 1 : -1));
    const dirsB = digitEntries.map((_, i) => (i % 2 === 0 ? -1 : 1));
    const distA = digitEntries.reduce((sum, e, i) => sum + (dirsA[i] > 0 ? e.upSteps : e.downSteps), 0);
    const distB = digitEntries.reduce((sum, e, i) => sum + (dirsB[i] > 0 ? e.upSteps : e.downSteps), 0);
    dirs = distB > distA ? dirsB : dirsA;
  }

  digitEntries.forEach((entry, i) => {
    const delay = flashy ? i * MSD_TEMP_ODOMETER_STAGGER_MS : 0;
    rollOdometerReel(entry.reel, entry.targetVal, delay, dirs[i]);
  });
}

function updateTempOdometer(tempValue, { flashy = false } = {}) {
  const container = document.getElementById('msdTempOdometer');
  if (!container) return;
  lastDisplayedTempStr = String(Math.round(tempValue));
  updateOdometerContainer(container, tempValue, { flashy });
}

function pulseTempRefreshCue() {
  const displayEl = document.getElementById('msdTempDisplay');
  if (!displayEl) return;
  displayEl.classList.remove('is-refreshing');
  void displayEl.offsetWidth;
  displayEl.classList.add('is-refreshing');
}

let windHideTimerId        = null;
let windStartupRollTimerId = null;
let hasRolledWindOnStartup = false;
let pendingStartupWindMph  = null;
let pendingStartupWindDeg  = 0;
let currentWindStemDeg     = 0;

function animateWindStemTo(stemEl, targetDeg, { fromZero = false, durationMs = 1100 } = {}) {
  if (!stemEl) return;
  const cleanTarget = ((targetDeg % 360) + 360) % 360;
  let startDeg = fromZero ? 0 : currentWindStemDeg;
  let endDeg   = cleanTarget;

  if (!fromZero) {
    // Shortest-arc rotation for live in-app direction updates
    let delta = ((cleanTarget - (startDeg % 360)) + 540) % 360 - 180;
    endDeg = startDeg + delta;
  } else if (cleanTarget === 0) {
    // Full 360° sweep if the target itself happens to be due North (0°)
    endDeg = 360;
  }

  currentWindStemDeg = endDeg;

  if (stemEl._stemAnim) {
    stemEl._stemAnim.cancel();
    stemEl._stemAnim = null;
  }

  const fromT = `translateX(-50%) rotate(${startDeg}deg)`;
  const toT   = `translateX(-50%) rotate(${endDeg}deg)`;

  if (typeof stemEl.animate === 'function') {
    const anim = stemEl.animate(
      [{ transform: fromT }, { transform: toT }],
      {
        duration: durationMs,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      }
    );
    stemEl._stemAnim = anim;
    anim.onfinish = () => {
      stemEl.style.transform = `translateX(-50%) rotate(${cleanTarget}deg)`;
      currentWindStemDeg = cleanTarget;
      anim.cancel();
      if (stemEl._stemAnim === anim) stemEl._stemAnim = null;
    };
  } else {
    stemEl.style.transform = `translateX(-50%) rotate(${cleanTarget}deg)`;
    currentWindStemDeg = cleanTarget;
  }
}

function updateWindPopupCell(windSpeed, windGust = null, windDeg = 0) {
  const cellEl  = document.getElementById('msdCellWind');
  const valEl   = document.getElementById('msdWindValue');
  const stemEl  = document.getElementById('msdWindStem');
  const titleEl = document.getElementById('msdWindTitle');
  if (!cellEl) return;

  const hasValidSpeed = typeof windSpeed === 'number' && !Number.isNaN(windSpeed);
  const roundedSpeed  = hasValidSpeed ? Math.round(windSpeed) : 0;
  const shouldShow    = hasValidSpeed && roundedSpeed >= MSD_WIND_POPUP_THRESHOLD_MPH;
  const cleanDeg      = typeof windDeg === 'number' && !Number.isNaN(windDeg) ? windDeg : 0;

  if (shouldShow) {
    if (windHideTimerId) {
      clearTimeout(windHideTimerId);
      windHideTimerId = null;
    }

    const wasHidden = cellEl.classList.contains('is-hidden');

    // Title is 'mph' unless gusts are >= 5 mph higher than sustained wind -> 'XX mph Gusts'
    if (titleEl) {
      const hasGust = typeof windGust === 'number' && !Number.isNaN(windGust);
      const roundedGust = hasGust ? Math.round(windGust) : 0;
      if (hasGust && (roundedGust - roundedSpeed) >= MSD_WIND_GUST_DELTA_MPH) {
        titleEl.textContent = `${roundedGust} mph Gusts`;
      } else {
        titleEl.textContent = 'mph';
      }
    }

    if (wasHidden) {
      cellEl.classList.remove('is-hidden');
      cellEl.setAttribute('aria-hidden', 'false');
      void cellEl.offsetWidth; // Force reflow so opacity fades gradually 0 -> 1
      cellEl.classList.add('is-visible');
    } else {
      cellEl.classList.add('is-visible');
    }

    // Odometer roll + 360° wind stem sweep: synced on startup / popup reveal, incremental thereafter
    if (valEl) {
      if (!hasRolledWindOnStartup) {
        pendingStartupWindMph = roundedSpeed;
        pendingStartupWindDeg = cleanDeg;
        if (valEl.children.length === 0) {
          buildOdometerSlots(valEl, String(roundedSpeed).split(''));
        }
        if (stemEl) {
          stemEl.style.transform = 'translateX(-50%) rotate(0deg)';
          currentWindStemDeg = 0;
        }
        if (!windStartupRollTimerId) {
          const delayMs = hasRolledTempOnStartup ? 120 : MSD_STARTUP_HOLD_MS + 200;
          windStartupRollTimerId = setTimeout(() => {
            hasRolledWindOnStartup = true;
            windStartupRollTimerId = null;
            updateOdometerContainer(valEl, pendingStartupWindMph, { flashy: true });
            animateWindStemTo(stemEl, pendingStartupWindDeg, { fromZero: true, durationMs: 1200 });
          }, delayMs);
        }
      } else if (wasHidden) {
        // Re-appearing spontaneously mid-session: fresh flashy roll from 00 + stem sweep from 0°
        buildOdometerSlots(valEl, String(roundedSpeed).split(''));
        valEl.dataset.lastValue = '';
        if (stemEl) {
          stemEl.style.transform = 'translateX(-50%) rotate(0deg)';
          currentWindStemDeg = 0;
        }
        setTimeout(() => {
          updateOdometerContainer(valEl, roundedSpeed, { flashy: true });
          animateWindStemTo(stemEl, cleanDeg, { fromZero: true, durationMs: 1200 });
        }, 120);
      } else {
        updateOdometerContainer(valEl, roundedSpeed, { flashy: false });
        animateWindStemTo(stemEl, cleanDeg, { fromZero: false, durationMs: 800 });
      }
    }
  } else {
    if (!cellEl.classList.contains('is-hidden')) {
      cellEl.classList.remove('is-visible');
      cellEl.setAttribute('aria-hidden', 'true');
      if (windHideTimerId) clearTimeout(windHideTimerId);
      windHideTimerId = setTimeout(() => {
        cellEl.classList.add('is-hidden');
        windHideTimerId = null;
      }, 680);
    }
  }
}

// Console helper for live popup testing: e.g. testWindPopup(28, 45, 215) or testWindPopup(10) to dismiss
if (typeof window !== 'undefined') {
  window.testWindPopup = (speed, gust = null, deg = 215) => {
    updateWindPopupCell(speed, gust, deg);
    console.log(`💨 MSD Wind Popup Test: speed=${speed} mph, gust=${gust}, deg=${deg}°`);
  };
}

let latestTulsaTemp = null;
let latestTulsaRawData = null;
let weatherBannersController = null;
let tulsaRainController = null;
let sunMoonFillersController = null;
let weatherDepictionsController = null;

function handleTulsaWeatherUpdate(weather) {
  if (!weather) return;
  if (weather?.rawData) {
    latestTulsaRawData = weather.rawData;
  }
  latestTulsaMoonData = {
    moonPhase: weather.moonPhase,
    moonrise: weather.moonrise,
    moonset: weather.moonset
  };
  updateDateMoonPhase(new Date());

  // Update edge-to-edge 8-day & 24-hour Weather Depictions strip (parked just off-camera at top)
  if (weather?.rawData && weatherDepictionsController?.updateFromOneCall) {
    weatherDepictionsController.updateFromOneCall(weather.rawData);
  }

  // Update temporary 1x1 Sun/Moon gap-filler popups (Sunrise -> Sunset -> Moonrise -> Moonset)
  if (weather?.rawData && sunMoonFillersController?.updateFromOneCall) {
    sunMoonFillersController.updateFromOneCall(weather.rawData);
  }

  // Update spontaneous Imminent Rain popup cell (next 8 hours — 0 extra API asks)
  if (weather?.rawData && tulsaRainController?.updateFromOneCall) {
    tulsaRainController.updateFromOneCall(weather.rawData);
  }

  // Update spontaneous Weather Alert Banner popup cells (bottom of grid)
  if (weather?.rawData && weatherBannersController?.updateFromOneCall) {
    weatherBannersController.updateFromOneCall(weather.rawData);
  }

  // Update spontaneous Wind popup cell (live Tulsa data unless MSD_WIND_TEST_MODE is active)
  if (MSD_WIND_TEST_MODE) {
    updateWindPopupCell(MSD_WIND_TEST_SPEED, MSD_WIND_TEST_GUST, MSD_WIND_TEST_DEG);
  } else {
    updateWindPopupCell(weather.windSpeed, weather.windGust, weather.windDeg);
  }

  if (typeof weather.temp === 'number') {
    latestTulsaTemp = weather.temp;
    if (!hasRolledTempOnStartup) {
      pendingStartupTemp = weather.temp;
      // Pre-mount parked '00' slots so the browser paints them cleanly before the startup roll
      const container = document.getElementById('msdTempOdometer');
      if (container && container.children.length === 0) {
        buildOdometerSlots(container, String(Math.round(weather.temp)).split(''));
      }
      if (!startupOdoTimerId) {
        startupOdoTimerId = setTimeout(() => {
          hasRolledTempOnStartup = true;
          updateTempOdometer(pendingStartupTemp, { flashy: true });
        }, MSD_STARTUP_HOLD_MS + 200);
      }
    } else {
      updateTempOdometer(weather.temp, { flashy: false });
      if (weather.source === 'manual' || weather.source === 'live') {
        pulseTempRefreshCue();
      }
    }
  }
}

function initMsdDashboard() {
  applyFixedWeatherBackground();

  // Module 14: Temporary 1x1 Sun/Moon Gap-Filler Popup Cells (Sunrise -> Sunset -> Moonrise -> Moonset)
  sunMoonFillersController = initSunMoonFillersModule({
    enabled: MSD_GAP_FILLERS_ENABLED,
    weatherAppUrl: MSD_WEATHER_APP_URL,
    loopSec: MSD_SUNMOON_LOOP_SEC,
    speedMult: MSD_SUNMOON_SPEED,
    loopPauseSec: MSD_SUNMOON_LOOP_PAUSE_SEC,
    sunVisibleRadiusFrac: MSD_SUNMOON_SUN_VISIBLE_R,
    sunUseMovie: MSD_SUNMOON_SUN_USE_MOVIE,
    staggerPasses: MSD_SUNMOON_STAGGER_PASSES,
    orbOverTimeChance: MSD_SUNMOON_ORB_OVER_TIME_CHANCE,
    desktopOrbHeight: DESKTOP_SUNMOON_ORB_HEIGHT,
    mobileOrbHeight: MOBILE_SUNMOON_ORB_HEIGHT,
    desktopSunOffsetX: DESKTOP_SUNMOON_SUN_OFFSET_X,
    mobileSunOffsetX: MOBILE_SUNMOON_SUN_OFFSET_X,
    desktopMoonOffsetX: DESKTOP_SUNMOON_MOON_OFFSET_X,
    mobileMoonOffsetX: MOBILE_SUNMOON_MOON_OFFSET_X,
    sunInnerScale: DESKTOP_SUN_INNER_SCALE,
    sunOpacity: MSD_SUNMOON_SUN_OPACITY,
    moonOpacity: MSD_SUNMOON_MOON_OPACITY,
    moonDiscMatch: MSD_SUNMOON_MOON_DISC_MATCH,
    moonColor: MSD_SUNMOON_MOON_COLOR,
    moonImageOffset: MSD_DATE_MOON_IMAGE_OFFSET,
    destinyScaleEnabled: MSD_SUNMOON_DESTINY_SCALE_ENABLED,
    startMinScale: MSD_SUNMOON_START_MIN_SCALE,
    startMaxScale: MSD_SUNMOON_START_MAX_SCALE,
    destinyMinScale: MSD_SUNMOON_DESTINY_MIN_SCALE,
    destinyMaxScale: MSD_SUNMOON_DESTINY_MAX_SCALE,
    smallBias: MSD_SUNMOON_SMALL_BIAS,
    startStaggerSec: MSD_SUNMOON_START_STAGGER_SEC,
    starsEnabled: MSD_SUNMOON_STARS_ENABLED,
    starDensity: MSD_SUNMOON_STAR_DENSITY,
    moonPhaseStarsEnabled: MSD_SUNMOON_MOON_PHASE_STARS_ENABLED,
    moonNewStarDensity: MSD_SUNMOON_MOON_NEW_STAR_DENSITY,
    moonFullStarDensity: MSD_SUNMOON_MOON_FULL_STAR_DENSITY,
    starMinAlpha: MSD_SUNMOON_STAR_MIN_ALPHA,
    starMaxAlpha: MSD_SUNMOON_STAR_MAX_ALPHA,
    starSpeedRatio: MSD_SUNMOON_STAR_SPEED_RATIO,
    sunMaskInnerFrac: MSD_SUNMOON_SUN_MASK_INNER,
    sunMaskOuterFrac: MSD_SUNMOON_SUN_MASK_OUTER,
    moonMaskRadiusFrac: MSD_SUNMOON_MOON_MASK_RADIUS,
    desktopStarMinSize: DESKTOP_SUNMOON_STAR_MIN_SIZE,
    desktopStarMaxSize: DESKTOP_SUNMOON_STAR_MAX_SIZE,
    mobileStarMinSize: MOBILE_SUNMOON_STAR_MIN_SIZE,
    mobileStarMaxSize: MOBILE_SUNMOON_STAR_MAX_SIZE,
    imminentRedEnabled: MSD_IMMINENT_RED_ENABLED && MSD_IMMINENT_RED_ON_SUN_MOON,
    imminentWindowMin: MSD_IMMINENT_RED_WINDOW_MIN,
    moduleBgTint: MSD_MODULE_BG
  });

  // Module 10: Spontaneous Weather Alert Banner Popup Cells (bottom of grid)
  weatherBannersController = initWeatherBannersModule({
    enabled: MSD_WEATHER_BANNERS_ENABLED,
    testMode: MSD_WEATHER_BANNERS_TEST_MODE,
    weatherAppUrl: MSD_WEATHER_APP_URL,
    imminentRedEnabled: MSD_IMMINENT_RED_ENABLED && MSD_IMMINENT_RED_ON_BANNERS,
    imminentWindowMin: MSD_IMMINENT_RED_WINDOW_MIN,
    onLayoutChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });

  const tulsaWeatherController = initTulsaTempHighlight({
    fallbackColor: MSD_HIGHLIGHT_FALLBACK_COLOR,
    hoverTempOffset: MSD_HOVER_TEMP_OFFSET_DEG,
    refreshIntervalMs: MSD_TULSA_REFRESH_MIN * 60 * 1000,
    onUpdate: handleTulsaWeatherUpdate
  });
  initCurrentCellSelection();

  // Clicking the Temperature cell goes directly to your Weather app in the same tab
  const tempModuleEl = document.getElementById('msdModuleTemp');
  if (tempModuleEl) {
    tempModuleEl.title = 'Open Weather App';
    tempModuleEl.addEventListener('click', () => {
      window.location.href = MSD_WEATHER_APP_URL;
    });
  }

  updateVersionModule();
  updateDateModule();
  updateTimeModule();
  startClockSecondSweep();

  // Enforce a rigid standard 1x1 cell row height on desktop (>= 1024px) by measuring
  // the permanent Slot 1 VERSION cell, AND run a general-purpose constraint-aware
  // desktop grid packer that obeys all placement & adjacency rulings while choosing
  // horizontal OR vertical adjacency for paired cells to eliminate avoidable gaps.
  const gridEl = document.getElementById('msdGrid');
  const standardCellEl = document.getElementById('msdCellVersion');

  let isPackingGrid = false;
  let gridPackObserver = null;

  const setGapFillerVisible = (fillerEl, show) => {
    if (!fillerEl) return;
    if (show) {
      const wasHidden = fillerEl.classList.contains('is-hidden');
      fillerEl.classList.remove('is-hidden');
      fillerEl.setAttribute('aria-hidden', 'false');
      if (wasHidden) {
        void fillerEl.offsetWidth;
        fillerEl.classList.add('is-visible');
        requestAnimationFrame(() => sunMoonFillersController?.refreshTitles?.());
      } else {
        fillerEl.classList.add('is-visible');
        sunMoonFillersController?.kickAnimation?.();
      }
    } else {
      fillerEl.classList.remove('is-visible');
      fillerEl.classList.add('is-hidden');
      fillerEl.setAttribute('aria-hidden', 'true');
      fillerEl.style.removeProperty('grid-column');
      fillerEl.style.removeProperty('grid-row');
    }
  };

  // ── 4-Way Cell Motion Controls (N / E / S / W Triangles in VERSION Cell) ───
  const NUDGE_QUEUE_KEY = 'msd_cell_nudge_queue_v1';
  let nudgeQueue = [];
  try {
    const rawQueue = localStorage.getItem(NUDGE_QUEUE_KEY);
    if (rawQueue) {
      const parsed = JSON.parse(rawQueue);
      if (Array.isArray(parsed)) {
        nudgeQueue = parsed.filter(
          (item) => item && typeof item.cellId === 'string' && ['N', 'E', 'S', 'W'].includes(item.dir)
        );
      }
    }
  } catch (_) {}

  const saveNudgeQueue = () => {
    try {
      localStorage.setItem(NUDGE_QUEUE_KEY, JSON.stringify(nudgeQueue));
    } catch (_) {}
  };

  let armedNudgeDir = null;
  const setArmedNudgeDir = (dir) => {
    armedNudgeDir = dir && ['N', 'E', 'S', 'W'].includes(dir) ? dir : null;
    if (gridEl) {
      gridEl.classList.toggle('is-nudge-armed', Boolean(armedNudgeDir));
    }
    document.querySelectorAll('.msd-version-tri').forEach((btn) => {
      btn.classList.toggle('is-armed', btn.dataset.nudgeDir === armedNudgeDir);
    });
  };

  document.querySelectorAll('.msd-version-tri').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const dir = btn.dataset.nudgeDir;
      setArmedNudgeDir(armedNudgeDir === dir ? null : dir);
    });
  });

  ['msdVersionValue', 'msdFillerVersionValue'].forEach((id) => {
    const vEl = document.getElementById(id);
    if (vEl) {
      vEl.addEventListener('dblclick', (e) => {
        if (nudgeQueue.length === 0) return;
        e.stopPropagation();
        nudgeQueue = [];
        saveNudgeQueue();
        setArmedNudgeDir(null);
        packMsdDesktopGrid();
      });
    }
  });

  if (gridEl) {
    gridEl.addEventListener(
      'click',
      (e) => {
        if (!armedNudgeDir) return;
        if (e.target.closest('.msd-version-tri')) return;
        const targetCell = e.target.closest('.msd-cell');
        if (
          !targetCell ||
          targetCell.id === 'msdCellVersion' ||
          targetCell.id === 'msdCellFillerVersion' ||
          !targetCell.id
        ) {
          setArmedNudgeDir(null);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        const dir = armedNudgeDir;
        setArmedNudgeDir(null);
        nudgeQueue.push({ cellId: targetCell.id, dir });
        saveNudgeQueue();
        packMsdDesktopGrid();
      },
      true
    );
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && armedNudgeDir) {
      setArmedNudgeDir(null);
    }
  });

  document.addEventListener('click', (e) => {
    if (!armedNudgeDir) return;
    if (!e.target.closest('#msdGrid')) {
      setArmedNudgeDir(null);
    }
  });

  const packMsdDesktopGrid = () => {
    if (!gridEl || isPackingGrid) return;
    isPackingGrid = true;
    try {
      const allGridCells = Array.from(gridEl.children).filter((el) => el.classList.contains('msd-cell'));
      const versionFillerEl = document.getElementById('msdCellFillerVersion');
      const sunMoonFillerCells = [
        document.getElementById('msdCellFillerSunrise'),
        document.getElementById('msdCellFillerSunset'),
        document.getElementById('msdCellFillerMoonrise'),
        document.getElementById('msdCellFillerMoonset')
      ].filter(Boolean)
        // Nearest upcoming event first (rank stamped by sun-moon-fillers.js); default order until ranked
        .sort((x, y) => Number(x.dataset.fillRank ?? 99) - Number(y.dataset.fillRank ?? 99));
      // 1st-place filler preference: duplicate Version cell (with 4-way nudge triangles), then Sun/Moon fillers
      const fillerCells = [versionFillerEl, ...sunMoonFillerCells].filter(Boolean);
      const cells = allGridCells.filter((el) => !el.classList.contains('msd-cell-gap-filler'));
      const isVisible = (el) =>
        el && !el.classList.contains('is-hidden') && el.style.display !== 'none';

      // Mobile (< 1024px): clear explicit desktop grid coordinates so 2-wide flows naturally,
      // and enable 0..4 temporary Sun/Moon fillers to complete a clean 2xN rectangle!
      if (window.innerWidth < 1024) {
        allGridCells.forEach((el) => {
          el.style.removeProperty('grid-column');
          el.style.removeProperty('grid-row');
        });
        const mobCols = Math.max(1, parseInt(MOBILE_GRID_COLS, 10) || 2);
        const mobOcc = new Set();
        const mobFree = (r, c, w, h) => {
          if (c < 1 || c + w - 1 > mobCols || r < 1) return false;
          for (let dr = 0; dr < h; dr++) {
            for (let dc = 0; dc < w; dc++) {
              if (mobOcc.has(`${r + dr},${c + dc}`)) return false;
            }
          }
          return true;
        };
        let mobMaxRow = 0;
        for (const el of cells) {
          if (!isVisible(el)) continue;
          let mw = 1;
          let mh = 1;
          if (el.id === 'msdCellComic') {
            mw = el.classList.contains('is-comic-1x2') ? 1 : mobCols;
            mh = 2;
          } else if (
            el.classList.contains('is-expanded-2x2') ||
            el.classList.contains('is-expanded-3x3') ||
            el.classList.contains('is-expanded-4x4')
          ) {
            mw = mobCols;
            mh = 1;
          }
          let placedMob = false;
          for (let r = 1; r < 120 && !placedMob; r++) {
            for (let c = 1; c <= mobCols - mw + 1; c++) {
              if (mobFree(r, c, mw, mh)) {
                for (let dr = 0; dr < mh; dr++) {
                  for (let dc = 0; dc < mw; dc++) {
                    mobOcc.add(`${r + dr},${c + dc}`);
                    if (r + dr > mobMaxRow) mobMaxRow = r + dr;
                  }
                }
                placedMob = true;
                break;
              }
            }
          }
        }
        let mobOpenSlots = 0;
        if (MSD_GAP_FILLERS_ENABLED && mobMaxRow >= 1) {
          for (let r = 1; r <= mobMaxRow; r++) {
            for (let c = 1; c <= mobCols; c++) {
              if (!mobOcc.has(`${r},${c}`)) mobOpenSlots++;
            }
          }
        }
        const mobNeed = Math.min(fillerCells.length, mobOpenSlots);
        fillerCells.forEach((fEl, idx) => setGapFillerVisible(fEl, idx < mobNeed));
        return;
      }

      const COLS = Math.max(1, parseInt(DESKTOP_GRID_COLS, 10) || 4);
      const COMIC_ROWS = Math.max(1, parseInt(DESKTOP_COMIC_ROW_SPAN, 10) || 4);

      const occ = new Map(); // key `${r},${c}` -> true (1-indexed rows & cols)
      const isFree = (r, c, w = 1, h = 1) => {
        if (c < 1 || c + w - 1 > COLS || r < 1) return false;
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            if (occ.has(`${r + dr},${c + dc}`)) return false;
          }
        }
        return true;
      };
      const occupy = (r, c, w = 1, h = 1) => {
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            occ.set(`${r + dr},${c + dc}`, true);
          }
        }
      };
      const placeCell = (el, r, c, w = 1, h = 1) => {
        occupy(r, c, w, h);
        el.style.gridColumn = w > 1 ? `${c} / span ${w}` : `${c}`;
        el.style.gridRow = h > 1 ? `${r} / span ${h}` : `${r}`;
        if (w === 1 && h === 1) {
          el.dataset.baseRow = String(r);
          el.dataset.baseCol = String(c);
        }
      };
      const findFirstFit = (w = 1, h = 1, startRow = 1) => {
        for (let r = startRow; r < 60; r++) {
          for (let c = 1; c <= COLS - w + 1; c++) {
            if (isFree(r, c, w, h)) return { r, c };
          }
        }
        return { r: startRow, c: 1 };
      };
      // Place a pair of cells (A + B) using whichever orientation (horizontal or vertical)
      // fills the earliest available grid position with zero avoidable gaps.
      const placeAdaptivePair = (elA, wA, hA, elB, wB, hB, preferVerticalFirst = false) => {
        const candidates = [];
        for (let r = 1; r < 60; r++) {
          for (let c = 1; c <= COLS; c++) {
            // Option H: A at (r, c), B immediately to the right at (r, c + wA)
            const canH =
              isFree(r, c, wA, hA) &&
              isFree(r, c + wA, wB, hB);
            // Option V: A at (r, c), B immediately below at (r + hA, c)
            const canV =
              isFree(r, c, wA, hA) &&
              isFree(r + hA, c, wB, hB);

            if (canH && canV) {
              candidates.push({
                r,
                c,
                orient: preferVerticalFirst ? 'v' : 'h'
              });
              break;
            } else if (canH) {
              candidates.push({ r, c, orient: 'h' });
              break;
            } else if (canV) {
              candidates.push({ r, c, orient: 'v' });
              break;
            }
          }
          if (candidates.length > 0) break;
        }
        let best = candidates[0] || { r: 1, c: 1, orient: 'h' };

        // Smooth-bottom pass: among all top-backed spots for the pair, prefer the one that adds the
        // fewest rows, then leaves the fewest open holes (so fewer Sun/Moon fillers are needed).
        // Ties keep the earliest position (original behavior).
        const hasSupport = (r, c, w) => {
          if (r <= 1) return true;
          for (let dc = 0; dc < w; dc++) if (!occ.has(`${r - 1},${c + dc}`)) return false;
          return true;
        };
        let currentMaxRow = 0;
        for (const key of occ.keys()) currentMaxRow = Math.max(currentMaxRow, parseInt(key, 10) || 0);
        let bestScore = null;
        for (let r = 1; r < 60; r++) {
          for (let c = 1; c <= COLS; c++) {
            for (const orient of ['h', 'v']) {
              const bR = orient === 'h' ? r : r + hA;
              const bC = orient === 'h' ? c + wA : c;
              if (!isFree(r, c, wA, hA) || !hasSupport(r, c, wA)) continue;
              if (!isFree(bR, bC, wB, hB)) continue;
              // B must not overlap A and must be supported (directly or by A above it)
              if (orient === 'h' && !hasSupport(bR, bC, wB)) continue;
              const maxRow = Math.max(currentMaxRow, r + hA - 1, bR + hB - 1);
              const holes = maxRow * COLS - occ.size - wA * hA - wB * hB;
              const score = [maxRow, holes, r, c, orient === (preferVerticalFirst ? 'v' : 'h') ? 0 : 1];
              let better = !bestScore;
              if (bestScore) {
                for (let i = 0; i < score.length; i++) {
                  if (score[i] !== bestScore[i]) { better = score[i] < bestScore[i]; break; }
                }
              }
              if (better) {
                bestScore = score;
                best = { r, c, orient };
              }
            }
          }
          if (bestScore && r > bestScore[0]) break;
        }
        placeCell(elA, best.r, best.c, wA, hA);
        if (best.orient === 'h') {
          placeCell(elB, best.r, best.c + wA, wB, hB);
        } else {
          placeCell(elB, best.r + hA, best.c, wB, hB);
        }
      };

      const placed = new Set();

      // 1. Pinned Ruling: VERSION is ALWAYS permanently locked at (Row 1, Col 1)
      const versionEl = document.getElementById('msdCellVersion');
      if (isVisible(versionEl)) {
        placeCell(versionEl, 1, 1, 1, 1);
        placed.add(versionEl);
      }

      const comicEl         = document.getElementById('msdCellComic');
      const comicCtrlEl     = document.getElementById('msdCellComicCtrl');
      const getComicDims    = (el) => {
        if (!el) return { w: 2, h: COMIC_ROWS };
        if (el.classList.contains('is-comic-1x2')) return { w: 1, h: 2 };
        if (el.classList.contains('is-comic-3x6')) return { w: Math.min(3, COLS), h: 6 };
        if (el.classList.contains('is-comic-4x8')) return { w: Math.min(4, COLS), h: 8 };
        return { w: Math.min(2, COLS), h: COMIC_ROWS };
      };
      const { w: comicW, h: comicH } = getComicDims(comicEl);
      const isComic1x2      = comicW === 1 && comicH === 2;
      const isComic2x4      = comicW === 2 && comicH === COMIC_ROWS;
      const movieEl         = document.getElementById('msdCellMovie');
      const amc20El   = document.getElementById('msdCellAmc20');
      const sunEl     = document.getElementById('msdCellSun');
      const marsEl    = document.getElementById('msdCellMars');
      const watchEl   = document.getElementById('msdCellWatch');
      const iphoneEl  = document.getElementById('msdCellIphone');
      const skycamAEl = document.getElementById('msdCellSkycamA');
      const skycamBEl = document.getElementById('msdCellSkycamB');
      const dateEl       = document.getElementById('msdCellDate');
      const timeEl       = document.getElementById('msdCellTime');
      const tempEl       = document.getElementById('msdCellTemp');
      const windEl       = document.getElementById('msdCellWind');
      const tulsaSnowEl  = document.getElementById('msdCellTulsaSnow');
      const dopplerEl    = document.getElementById('msdCellDoppler');
      const tulsaRainEls = [
        document.getElementById('msdCellTulsaRain'),
        document.getElementById('msdCellTulsaRain2'),
        document.getElementById('msdCellTulsaRain3'),
        document.getElementById('msdCellTulsaRain4')
      ].filter((el) => el && isVisible(el) && !placed.has(el));
      const tcCamEl      = document.getElementById('msdCellTcCam');
      const tcSnowEl     = document.getElementById('msdCellTcWeather');
      const tcFrzEl      = document.getElementById('msdCellTcFreezingRain');
      const natureEl     = document.getElementById('msdCellNature');
      const natureCtrlEl = document.getElementById('msdCellNatureCtrl');
      const visibleYtEls = cells.filter((el) => Boolean(el.dataset.ytCh) && isVisible(el));
      const getCamSpan = (el) => {
        if (!el) return 1;
        if (el.classList.contains('is-expanded-4x4')) return Math.min(4, COLS);
        if (el.classList.contains('is-expanded-3x3')) return Math.min(3, COLS);
        if (el.classList.contains('is-expanded-2x2')) return Math.min(2, COLS);
        return 1;
      };

      const placeDateAndTimePair = () => {
        const dVis = isVisible(dateEl) && !placed.has(dateEl);
        const tVis = isVisible(timeEl) && !placed.has(timeEl);
        if (dVis && tVis) {
          placeAdaptivePair(dateEl, 1, 1, timeEl, 1, 1, false);
          placed.add(dateEl);
          placed.add(timeEl);
        } else if (dVis) {
          const dp = findFirstFit(1, 1, 1);
          placeCell(dateEl, dp.r, dp.c, 1, 1);
          placed.add(dateEl);
        } else if (tVis) {
          const tp = findFirstFit(1, 1, 1);
          placeCell(timeEl, tp.r, tp.c, 1, 1);
          placed.add(timeEl);
        }
      };

      // Pre-evaluate active Tulsa Weather cells (0–4 Row-2 horizontal rain panel + Doppler/Snow/Banners)
      const tulsaBannerCells = cells.filter(
        (el) =>
          !placed.has(el) &&
          isVisible(el) &&
          el.classList.contains('msd-cell-weather-banner') &&
          el.dataset.assocGroup === 'tulsaWeather'
      );
      const windBannerCells = tulsaBannerCells.filter((el) => el.dataset.isWindBanner === '1');
      const otherTulsaBanners = tulsaBannerCells.filter((el) => el.dataset.isWindBanner !== '1');
      const visibleWindGroup = [
        ...(isVisible(windEl) && !placed.has(windEl) ? [windEl] : []),
        ...windBannerCells
      ];
      const extraTulsaWx = [dopplerEl, tulsaSnowEl, ...otherTulsaBanners].filter(
        (el) => el && isVisible(el) && !placed.has(el)
      );
      const tulsaWxCoords = [];

      // 1b. Permanently lock Row 1 mainstays (VERSION 1,1 | DATE 1,2 | TIME 1,3 | TULSA TEMP 1,4,
      //     or Wind + Tulsa Temp + Date/Time on windy days) + any 0–4 Row-2 Rain Mini-Panel / calm Doppler
      //     BEFORE expanded cameras, covers, partners, or controllers ever run!
      if (MSD_TULSA_WX_LOCK_TOP_RIGHT && COLS === 4) {
        if (visibleWindGroup.length > 0) {
          for (const wCell of visibleWindGroup) {
            const wp = findFirstFit(1, 1, 1);
            placeCell(wCell, wp.r, wp.c, 1, 1);
            placed.add(wCell);
            tulsaWxCoords.push(wp);
          }
          if (isVisible(tempEl) && !placed.has(tempEl)) {
            let tempPos = null;
            for (const { r: wr, c: wc } of tulsaWxCoords) {
              const adj = [
                { r: wr,     c: wc + 1 },
                { r: wr + 1, c: wc     },
                { r: wr,     c: wc - 1 }
              ].find((p) => isFree(p.r, p.c, 1, 1) && (p.r === 1 || occ.has(`${p.r - 1},${p.c}`)));
              if (adj) {
                tempPos = adj;
                break;
              }
            }
            if (!tempPos) tempPos = findFirstFit(1, 1, 1);
            placeCell(tempEl, tempPos.r, tempPos.c, 1, 1);
            placed.add(tempEl);
            tulsaWxCoords.push(tempPos);
          }
          placeDateAndTimePair();
        } else if (isVisible(tempEl)) {
          placeDateAndTimePair();
          const tPos = isFree(1, 4, 1, 1) ? { r: 1, c: 4 } : findFirstFit(1, 1, 1);
          placeCell(tempEl, tPos.r, tPos.c, 1, 1);
          placed.add(tempEl);
          tulsaWxCoords.push(tPos);
        }

        if (tulsaRainEls.length > 0) {
          const rainCount = Math.min(COLS, tulsaRainEls.length);
          let chosenRainSpan = null;

          for (let rTry = 2; rTry <= 4 && !chosenRainSpan; rTry++) {
            const spanCandidates = [];
            for (let cStart = 1; cStart <= COLS - rainCount + 1; cStart++) {
              if (!isFree(rTry, cStart, rainCount, 1)) continue;
              let touchesWxAbove = 0;
              for (let dc = 0; dc < rainCount; dc++) {
                const col = cStart + dc;
                if (tulsaWxCoords.some((p) => p.r === rTry - 1 && p.c === col)) {
                  touchesWxAbove = 1;
                  break;
                }
              }
              // Check if placing [cStart .. cStart+rainCount-1] on Row 2 still leaves a 2-wide slot for Comic Cover
              let leaves2Wide = 0;
              for (let cc = 1; cc <= COLS - 1; cc++) {
                const c1Busy = (cc >= cStart && cc < cStart + rainCount) || occ.has(`${rTry},${cc}`);
                const c2Busy = (cc + 1 >= cStart && cc + 1 < cStart + rainCount) || occ.has(`${rTry},${cc + 1}`);
                if (!c1Busy && !c2Busy) {
                  leaves2Wide = 1;
                  break;
                }
              }
              spanCandidates.push({ r: rTry, cStart, touchesWxAbove, leaves2Wide });
            }
            if (spanCandidates.length > 0) {
              spanCandidates.sort(
                (a, b) =>
                  (b.touchesWxAbove - a.touchesWxAbove) ||
                  (b.leaves2Wide - a.leaves2Wide) ||
                  (b.cStart - a.cStart)
              );
              chosenRainSpan = spanCandidates[0];
            }
          }

          if (chosenRainSpan) {
            for (let i = 0; i < rainCount; i++) {
              const rCell = tulsaRainEls[i];
              const rc = chosenRainSpan.cStart + i;
              placeCell(rCell, chosenRainSpan.r, rc, 1, 1);
              placed.add(rCell);
              tulsaWxCoords.push({ r: chosenRainSpan.r, c: rc });
            }
          } else {
            // Fallback if Row 2..4 didn't have a single contiguous span: place remaining rain cells into extraTulsaWx
            extraTulsaWx.unshift(...tulsaRainEls);
          }
        } else if (tulsaWxCoords.length > 0 && visibleWindGroup.length === 0 && extraTulsaWx.length > 0) {
          const primaryAnchor = tulsaWxCoords[tulsaWxCoords.length - 1];
          const primaryPopup = extraTulsaWx.shift();
          if (primaryPopup && isFree(primaryAnchor.r + 1, primaryAnchor.c, 1, 1)) {
            const dPos = { r: primaryAnchor.r + 1, c: primaryAnchor.c };
            placeCell(primaryPopup, dPos.r, dPos.c, 1, 1);
            placed.add(primaryPopup);
            tulsaWxCoords.push(dPos);
          } else if (primaryPopup) {
            extraTulsaWx.unshift(primaryPopup);
          }
        }
      }

      // Count remaining 1x1 cells (excluding VERSION, Comic Cover, and expanded cameras) so we
      // never leave an empty or 1-cell-only row (3-blank horizontal gap) above expanded cameras.
      const expandedCams = cells
        .filter((el) => !placed.has(el) && isVisible(el) && getCamSpan(el) > 1)
        .sort((a, b) => {
          const spanDiff = getCamSpan(b) - getCamSpan(a);
          if (spanDiff !== 0) return spanDiff;
          const rowA = parseInt(a.dataset.baseRow || '5', 10) || 5;
          const rowB = parseInt(b.dataset.baseRow || '5', 10) || 5;
          return rowA - rowB;
        });
      const expandedCamSet = new Set(expandedCams);
      const count2x2Cams = expandedCams.filter((c) => getCamSpan(c) === 2).length;
      const hasLargeCam = expandedCams.some((c) => getCamSpan(c) >= 3);
      const single2x2WithTopRightTulsa =
        tulsaWxCoords.some((p) => p.r === 2 && p.c === 4) &&
        isFree(2, 1, 2, 1) &&
        expandedCams.length === 1 &&
        getCamSpan(expandedCams[0]) === 2 &&
        isVisible(comicEl) &&
        isComic2x4;
      const alreadyPlaced1x1Count = placed.size;
      const camsPushComicDown = !isComic1x2 && isVisible(comicEl) && (hasLargeCam || count2x2Cams >= 2);
      const count3x3Cams = expandedCams.filter((c) => getCamSpan(c) === 3).length;
      const sidePocketCapacity = camsPushComicDown
        ? (COLS - comicW) * comicH + count3x3Cams * (COLS - 3) * 3
        : 0;
      const totalUnplaced1x1 = cells
        .filter(
          (el) =>
            !placed.has(el) &&
            isVisible(el) &&
            !(el === comicEl && !isComic1x2) &&
            !expandedCamSet.has(el)
        )
        .reduce(
          (sum, el) =>
            sum + (el === comicEl && isComic1x2 ? 2 : 1),
          0
        );
      const count1x1AboveCams = camsPushComicDown
        ? Math.max(0, totalUnplaced1x1 - sidePocketCapacity)
        : cells
            .filter(
              (el) =>
                !placed.has(el) &&
                isVisible(el) &&
                !(el === comicEl && !isComic1x2) &&
                !(el === comicCtrlEl && isVisible(comicEl) && comicW === COLS) &&
                !(el === natureCtrlEl && expandedCamSet.has(natureEl)) &&
                !expandedCamSet.has(el)
            )
            .reduce(
              (sum, el) =>
                sum + (el === comicEl && isComic1x2 ? 2 : 1),
              0
            );
      const fullTopRows = Math.floor((alreadyPlaced1x1Count + count1x1AboveCams) / COLS);
      const maxCompactStartRow = Math.max(2, fullTopRows + 1);

      // Upward-growth anchor placement for expanded 2x2 / 3x3 cameras:
      // Placed BEFORE Comic Cover so the camera ALWAYS grows upward from its clicked 1x1 base cell
      // (topRow = baseRow - (span - 1)), clamped to maxCompactStartRow so no 3-blank horizontal
      // gap can form above it. On a 4-col desktop grid, 2x2 cameras always snap to left half
      // (Cols 1-2) or right half (Cols 3-4) before ever using the middle (Cols 2-3).
      const findUpwardAnchoredFit = (el, span) => {
        const defaultBaseByCam = {
          msdCellTcCam:   { r: 6, c: 1 },
          msdCellSkycamA: { r: 6, c: 3 },
          msdCellSkycamB: { r: 6, c: 4 },
          msdCellNature:  { r: 7, c: 1 }
        };
        const defBase = defaultBaseByCam[el?.id] || { r: 5, c: 1 };
        const baseRow = parseInt(el.dataset.baseRow || String(defBase.r), 10) || defBase.r;
        const baseCol = parseInt(el.dataset.baseCol || String(defBase.c), 10) || defBase.c;
        const rawIdealRow = Math.max(2, baseRow - (span - 1));
        const idealRow = single2x2WithTopRightTulsa
          ? Math.max(3, Math.min(rawIdealRow, maxCompactStartRow))
          : Math.max(2, Math.min(rawIdealRow, maxCompactStartRow));
        const idealCol = Math.max(1, Math.min(COLS - span + 1, baseCol));

        let colOrder = [];
        if (span === 2 && COLS === 4) {
          colOrder = single2x2WithTopRightTulsa
            ? [3, 1, 2]
            : (baseCol <= 2 ? [1, 3, 2] : [3, 1, 2]);
        } else {
          for (let c = 1; c <= COLS - span + 1; c++) colOrder.push(c);
          colOrder.sort((a, b) => Math.abs(a - idealCol) - Math.abs(b - idealCol));
        }

        const rowOrder = [idealRow];
        for (let delta = 1; delta < 40; delta++) {
          if (idealRow + delta < 60) rowOrder.push(idealRow + delta);
          if (idealRow - delta >= 2) rowOrder.push(idealRow - delta);
        }

        for (const r of rowOrder) {
          for (const c of colOrder) {
            if (isFree(r, c, span, span)) return { r, c };
          }
        }
        return findFirstFit(span, span, 2);
      };

      // 2. Place any expanded (2x2 or 3x3) live cameras first so they grow upward predictably.
      //    When a second 2x2 camera is expanded, snap it into the open complementary 2x2 quad
      //    beside an existing 2x2 camera (forming a solid 4-col twin 2x2 wall with zero gaps!).
      const placed2x2Rows = [];
      for (const camEl of expandedCams) {
        const span = getCamSpan(camEl);
        let pos = null;
        if (span === 2 && placed2x2Rows.length > 0) {
          for (const row2 of placed2x2Rows) {
            if (isFree(row2, 3, 2, 2)) {
              pos = { r: row2, c: 3 };
              break;
            }
            if (isFree(row2, 1, 2, 2)) {
              pos = { r: row2, c: 1 };
              break;
            }
          }
        }
        if (!pos) pos = findUpwardAnchoredFit(camEl, span);
        placeCell(camEl, pos.r, pos.c, span, span);
        if (span === 2) placed2x2Rows.push(pos.r);
        placed.add(camEl);
      }

      // 3. Place Comic Cover (2x4) using smart anti-gap yield priority:
      //    P1: Centered at (Row 2, Cols 2..3) — permanent default whenever no expanded cam clashes
      //    P2: Shift right (Row 2, Cols 3..4) or left (Row 2, Cols 1..2) on Row 2
      //    P3: Scan downward from Row 3+, preferring centered (Cols 2..3) on a row, then left
      //        (Cols 1..2) or right (Cols 3..4) on that SAME row before dropping lower — so it
      //        slides straight up into any open 2x4 half beside a 3rd 2x2 camera with zero gaps!
      if (isVisible(comicEl) && !isComic1x2) {
        let comicPos = null;
        if (comicW === 2) {
          const row2Cols = [2, 3, 1];
          for (const c of row2Cols) {
            if (isFree(2, c, 2, comicH)) {
              comicPos = { r: 2, c };
              break;
            }
          }
          if (!comicPos) {
            const lowerCols = [2, 1, 3];
            for (let r = 3; r < 60 && !comicPos; r++) {
              for (const c of lowerCols) {
                if (isFree(r, c, 2, comicH)) {
                  comicPos = { r, c };
                  break;
                }
              }
            }
          }
        } else if (comicW === 3) {
          for (let r = 2; r < 60 && !comicPos; r++) {
            for (const c of [1, 2]) {
              if (isFree(r, c, 3, comicH)) {
                comicPos = { r, c };
                break;
              }
            }
          }
        }
        if (!comicPos) comicPos = findFirstFit(comicW, comicH, 2);
        placeCell(comicEl, comicPos.r, comicPos.c, comicW, comicH);
        placed.add(comicEl);
      }

      // If one Tulsa SkyCam is expanded and its 1x1 partner isn't placed yet, keep partner adjacent
      const placePartnerAdjacent = (bigEl, partnerEl) => {
        if (!bigEl || !partnerEl || placed.has(partnerEl) || !isVisible(partnerEl)) return;
        const s1 = getCamSpan(bigEl);
        const r1 = parseInt(String(bigEl.style.gridRow).split('/')[0], 10) || 1;
        const c1 = parseInt(String(bigEl.style.gridColumn).split('/')[0], 10) || 1;
        const adjCandidates = [
          { r: r1,          c: c1 + s1 },
          { r: r1 + s1 - 1, c: c1 + s1 },
          { r: r1,          c: c1 - 1  },
          { r: r1 + s1 - 1, c: c1 - 1  },
          { r: r1 + s1,     c: c1      },
          { r: r1 + s1,     c: c1 + 1  },
          { r: r1 - 1,      c: c1      },
          { r: r1 - 1,      c: c1 + 1  }
        ];
        const adj = adjCandidates.find((p) => p.r >= 2 && isFree(p.r, p.c, 1, 1));
        if (adj) {
          placeCell(partnerEl, adj.r, adj.c, 1, 1);
          placed.add(partnerEl);
        }
      };
      if (placed.has(skycamAEl) && !placed.has(skycamBEl)) placePartnerAdjacent(skycamAEl, skycamBEl);
      if (placed.has(skycamBEl) && !placed.has(skycamAEl)) placePartnerAdjacent(skycamBEl, skycamAEl);

      // If Traverse City Cam is expanded (2x2/3x3/4x4), tuck any active TC Snow / Freezing Rain popups right beside it
      if (placed.has(tcCamEl)) {
        if (isVisible(tcSnowEl) && !placed.has(tcSnowEl)) placePartnerAdjacent(tcCamEl, tcSnowEl);
        if (isVisible(tcFrzEl) && !placed.has(tcFrzEl)) placePartnerAdjacent(tcCamEl, tcFrzEl);
      }

      // 3b. High-Priority Adjacent Lock for Expanded World Video + #msdCellNatureCtrl:
      //     Runs BEFORE #msdCellComicCtrl because an expanded 2x2/3x3/4x4 World Cam on Row 2
      //     may have only ONE open adjacent slot (e.g. r4:c4 beside 2x4 Comic), whereas 2x4 Comic
      //     has 8 side slots. Prefers top-backed Left/Right first, then Y-Down, then Y-Up, and
      //     prefers the outer edge column (Col 4 / Col 1) on Y-Down/Y-Up so adjacent 2x1 pairs stay intact!
      if (placed.has(natureEl) && isVisible(natureCtrlEl) && !placed.has(natureCtrlEl)) {
        const natSpan = getCamSpan(natureEl);
        const natR = parseInt(String(natureEl.style.gridRow).split('/')[0], 10) || 2;
        const natC = parseInt(String(natureEl.style.gridColumn).split('/')[0], 10) || 1;
        let worldCtrlPos = null;

        const lrCandidates = [];
        if (natSpan < COLS) {
          for (let r = natR; r < natR + natSpan; r++) {
            for (const sc of [natC + natSpan, natC - 1]) {
              if (sc >= 1 && sc <= COLS && isFree(r, sc, 1, 1)) {
                const backed = r <= 2 || occ.has(`${r - 1},${sc}`) ? 1 : 0;
                lrCandidates.push({ r, c: sc, backed });
              }
            }
          }
          lrCandidates.sort((a, b) => (b.backed - a.backed) || (a.r - b.r));
        }

        const spanCols = [];
        for (let sc = natC; sc < natC + natSpan; sc++) spanCols.push(sc);
        // Prefer outer grid edge column (Col 4 on right half, Col 1 on left half) so remaining row slots stay contiguous
        if (natC + natSpan - 1 === COLS && natC > 1) {
          spanCols.reverse();
        }

        // 1) X-First: Left / Right (prefer top-backed first, then top row of the expanded World Cam
        //    so #msdCellNatureCtrl hugs beside the video instead of dropping into an orphan bottom row
        //    just because loose cells above Column 3/4 haven't packed yet).
        if (lrCandidates.length > 0) {
          worldCtrlPos = { r: lrCandidates[0].r, c: lrCandidates[0].c };
        }
        // 2) Y-Down fallback (directly below #msdCellNature)
        if (!worldCtrlPos) {
          const belowR = natR + natSpan;
          for (const sc of spanCols) {
            if (isFree(belowR, sc, 1, 1)) {
              worldCtrlPos = { r: belowR, c: sc };
              break;
            }
          }
        }
        // 3) Y-Up fallback (directly above #msdCellNature — strictly Row >= 2 so Row 1 mainstays are never displaced)
        if (!worldCtrlPos && natR > 2) {
          const aboveR = natR - 1;
          for (const sc of spanCols) {
            if (isFree(aboveR, sc, 1, 1)) {
              worldCtrlPos = { r: aboveR, c: sc };
              break;
            }
          }
        }

        if (worldCtrlPos) {
          placeCell(natureCtrlEl, worldCtrlPos.r, worldCtrlPos.c, 1, 1);
          placed.add(natureCtrlEl);
        }
      }

      // 3c. High-Priority Side-Caption Lock for Comic Controller (#msdCellComicCtrl):
      //     Whenever Comic Cover shifts below Row 2 (e.g. under a 3x3 or twin 2x2 cameras),
      //     place #msdCellComicCtrl directly to the RIGHT or LEFT of Comic Cover BEFORE
      //     loose 1x1 cells fill the top — preferring a top-backed side slot first.
      if (!isComic1x2 && isVisible(comicEl) && isVisible(comicCtrlEl) && !placed.has(comicCtrlEl)) {
        const comicR = parseInt(String(comicEl.style.gridRow).split('/')[0], 10) || 2;
        const comicC = parseInt(String(comicEl.style.gridColumn).split('/')[0], 10) || 2;
        if (comicR > 2 || comicW >= 3 || (comicR === 2 && comicC !== 2)) {
          let sidePos = null;
          if (comicW < COLS) {
            for (let r = comicR; r < comicR + comicH && !sidePos; r++) {
              const rightC = comicC + comicW;
              const leftC  = comicC - 1;
              const canR = rightC <= COLS && isFree(r, rightC, 1, 1);
              const canL = leftC >= 1 && isFree(r, leftC, 1, 1);
              if (canR && canL) {
                const rightOpenAbove = !occ.has(`${r - 1},${rightC}`);
                const leftOpenAbove  = !occ.has(`${r - 1},${leftC}`);
                if (rightOpenAbove && !leftOpenAbove) {
                  sidePos = { r, c: rightC };
                } else if (leftOpenAbove && !rightOpenAbove) {
                  sidePos = { r, c: leftC };
                } else {
                  sidePos = { r, c: extraTulsaWx.length > 0 ? leftC : rightC };
                }
              } else if (canR) {
                sidePos = { r, c: rightC };
              } else if (canL) {
                sidePos = { r, c: leftC };
              }
            }
          }
          // Y-Down / Y-Up fallback before giving up if both Left & Right are blocked (e.g. 4x8)
          if (!sidePos) {
            const belowR = comicR + comicH;
            for (let c = comicC; c < comicC + comicW && !sidePos; c++) {
              if (isFree(belowR, c, 1, 1)) sidePos = { r: belowR, c };
            }
            if (!sidePos && comicR > 2) {
              for (let c = comicC; c < comicC + comicW && !sidePos; c++) {
                if (isFree(comicR - 1, c, 1, 1)) sidePos = { r: comicR - 1, c };
              }
            }
          }
          if (sidePos) {
            placeCell(comicCtrlEl, sidePos.r, sidePos.c, 1, 1);
            placed.add(comicCtrlEl);
          }
        }
      }

      // 3d. Connected Y-Series YouTube Cluster Around Any Expanded (2x2/3x3/4x4) Y Cell:
      //     When 1+ Y-series cells are expanded, seed ytClusterCoords from their occupied footprint
      //     and grow all remaining 1x1 Y-series cells directly adjacent (top-backed orthogonal chain)
      //     so the entire active Y-series stays visually connected!
      const ytClusterCoords = [];
      for (const yEl of visibleYtEls) {
        if (!placed.has(yEl)) continue;
        const ySpan = getCamSpan(yEl);
        const yR = parseInt(String(yEl.style.gridRow).split('/')[0], 10) || 1;
        const yC = parseInt(String(yEl.style.gridColumn).split('/')[0], 10) || 1;
        for (let dr = 0; dr < ySpan; dr++) {
          for (let dc = 0; dc < ySpan; dc++) {
            ytClusterCoords.push({ r: yR + dr, c: yC + dc });
          }
        }
      }
      if (ytClusterCoords.length > 0) {
        const unplacedYtBesideExpanded = visibleYtEls.filter((el) => !placed.has(el));
        for (const yEl of unplacedYtBesideExpanded) {
          const adjCands = [];
          const seen = new Set();
          for (const { r: sr, c: sc } of ytClusterCoords) {
            for (const np of [
              { r: sr,     c: sc + 1 },
              { r: sr,     c: sc - 1 },
              { r: sr + 1, c: sc     },
              { r: sr - 1, c: sc     }
            ]) {
              const key = `${np.r},${np.c}`;
              if (seen.has(key)) continue;
              seen.add(key);
              if (
                np.r >= 2 &&
                np.c >= 1 &&
                np.c <= COLS &&
                isFree(np.r, np.c, 1, 1) &&
                (np.r <= 2 || occ.has(`${np.r - 1},${np.c}`))
              ) {
                adjCands.push(np);
              }
            }
          }
          if (adjCands.length > 0) {
            adjCands.sort((a, b) => (a.r - b.r) || (a.c - b.c));
            const best = adjCands[0];
            placeCell(yEl, best.r, best.c, 1, 1);
            placed.add(yEl);
            ytClusterCoords.push(best);
          }
        }
      }

      // 3e. Connected Tulsa Weather Single-Cell Polyomino Cluster & Date+Time Pair:
      //     - Categorically associates all Tulsa weather cells (#msdCellTemp, #msdCellWind,
      //       #msdCellDoppler, #msdCellTulsaRain..4, #msdCellTulsaSnow, and Tulsa .msd-cell-weather-banner popups),
      //       excluding Date & Time.
      //     - Grows odd 1x1 connected patterns (vertical ribbons, L-corners, doglegs) off
      //       Row 1 / Row 2 Rain Panel strictly into top-backed slots so zero trapped gaps ever form!
      if (!MSD_TULSA_WX_LOCK_TOP_RIGHT) {
        // Snap-back escape hatch: only place Row 1 naturally, let Rain/Doppler/banners flow loosely
        if (visibleWindGroup.length > 0) {
          for (const wCell of visibleWindGroup) {
            if (!placed.has(wCell)) {
              const wp = findFirstFit(1, 1, 1);
              placeCell(wCell, wp.r, wp.c, 1, 1);
              placed.add(wCell);
            }
          }
        }
        placeDateAndTimePair();
        if (isVisible(tempEl) && !placed.has(tempEl)) {
          const tempPos = findFirstFit(1, 1, 1);
          placeCell(tempEl, tempPos.r, tempPos.c, 1, 1);
          placed.add(tempEl);
        }
        extraTulsaWx.length = 0;
      } else if (visibleWindGroup.length > 0) {
        // Rule #9: Wind + Wind banners sit immediately after VERSION (Row 1, Col 2+),
        // joined directly by Tulsa Temp so the entire Tulsa Weather cluster connects!
        for (const wCell of visibleWindGroup) {
          if (!placed.has(wCell)) {
            const wp = findFirstFit(1, 1, 1);
            placeCell(wCell, wp.r, wp.c, 1, 1);
            placed.add(wCell);
            tulsaWxCoords.push(wp);
          }
        }
        if (isVisible(tempEl) && !placed.has(tempEl)) {
          let tempPos = null;
          for (const { r: wr, c: wc } of tulsaWxCoords) {
            const adj = [
              { r: wr,     c: wc + 1 },
              { r: wr + 1, c: wc     },
              { r: wr,     c: wc - 1 }
            ].find((p) => isFree(p.r, p.c, 1, 1) && (p.r === 1 || occ.has(`${p.r - 1},${p.c}`)));
            if (adj) {
              tempPos = adj;
              break;
            }
          }
          if (!tempPos) tempPos = findFirstFit(1, 1, 1);
          placeCell(tempEl, tempPos.r, tempPos.c, 1, 1);
          placed.add(tempEl);
          tulsaWxCoords.push(tempPos);
        }
        placeDateAndTimePair();
      } else {
        // Standard calm layout: VERSION (1,1) | DATE (1,2) | TIME (1,3) | TULSA TEMP (1,4)
        placeDateAndTimePair();
        if (isVisible(tempEl) && !placed.has(tempEl)) {
          const tempPos = findFirstFit(1, 1, 1);
          placeCell(tempEl, tempPos.r, tempPos.c, 1, 1);
          placed.add(tempEl);
          tulsaWxCoords.push(tempPos);
        }
      }

      // If Comic is centered at (Row 2, Cols 2..3) and extra Tulsa weather popups want to
      // cascade down Col 4 right under Tulsa Temp (1, 4), tuck COMICS on the left at (2, 1)
      // so Col 4 stays open for the connected Tulsa Weather chain!
      if (
        extraTulsaWx.length > 0 &&
        isVisible(comicEl) &&
        placed.has(comicEl) &&
        isComic2x4 &&
        isVisible(comicCtrlEl) &&
        !placed.has(comicCtrlEl)
      ) {
        const cR = parseInt(String(comicEl.style.gridRow).split('/')[0], 10) || 2;
        const cC = parseInt(String(comicEl.style.gridColumn).split('/')[0], 10) || 2;
        if (cR === 2 && cC === 2 && isFree(2, 1, 1, 1)) {
          placeCell(comicCtrlEl, 2, 1, 1, 1);
          placed.add(comicCtrlEl);
        }
      }

      // Grow odd 1x1 connected single-cell patterns off tulsaWxCoords into top-backed slots (zero trapped gaps!)
      const unplacedTulsaWx = [];
      for (const wxEl of extraTulsaWx) {
        const candidates = [];
        for (const { r: wr, c: wc } of tulsaWxCoords) {
          const dirs = [
            { r: wr + 1, c: wc     },
            { r: wr,     c: wc - 1 },
            { r: wr,     c: wc + 1 },
            { r: wr - 1, c: wc     }
          ];
          for (const p of dirs) {
            if (isFree(p.r, p.c, 1, 1) && (p.r === 1 || occ.has(`${p.r - 1},${p.c}`))) {
              candidates.push(p);
            }
          }
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => (a.r - b.r) || (b.c - a.c));
          const best = candidates[0];
          placeCell(wxEl, best.r, best.c, 1, 1);
          placed.add(wxEl);
          tulsaWxCoords.push(best);
        } else {
          unplacedTulsaWx.push(wxEl);
        }
      }

      // If (1, 4) was sealed off underneath by an expanded block at (2, 4), group all remaining
      // Tulsa weather popups into one connected top-backed 1x1 sub-cluster without leaving gaps!
      if (unplacedTulsaWx.length > 0) {
        const remainingNonWx1x1 = cells.filter(
          (el) =>
            !placed.has(el) &&
            isVisible(el) &&
            !unplacedTulsaWx.includes(el) &&
            !(el === comicEl && isComic1x2)
        ).length;

        // Simulate whether starting at (sr, sc) can grow N connected top-backed 1x1 cells
        const measureConnectedCapacity = (sr, sc, needed) => {
          const simOcc = new Set(occ.keys());
          if (!isFree(sr, sc, 1, 1) || !(sr <= 2 || simOcc.has(`${sr - 1},${sc}`))) return 0;
          const picked = [{ r: sr, c: sc }];
          simOcc.add(`${sr},${sc}`);
          while (picked.length < needed) {
            let next = null;
            for (const { r: pr, c: pc } of picked) {
              for (const np of [
                { r: pr,     c: pc + 1 },
                { r: pr + 1, c: pc     },
                { r: pr,     c: pc - 1 },
                { r: pr - 1, c: pc     }
              ]) {
                if (
                  np.r >= 1 &&
                  np.c >= 1 &&
                  np.c <= COLS &&
                  !simOcc.has(`${np.r},${np.c}`) &&
                  (np.r === 1 || simOcc.has(`${np.r - 1},${np.c}`))
                ) {
                  if (!next || np.r < next.r || (np.r === next.r && np.c < next.c)) {
                    next = np;
                  }
                }
              }
            }
            if (!next) break;
            picked.push(next);
            simOcc.add(`${next.r},${next.c}`);
          }
          return picked.length;
        };

        let subSeed = null;
        let skippedFreeAbove = 0;
        for (let r = 2; r < 50 && !subSeed; r++) {
          for (let c = 1; c <= COLS; c++) {
            if (!isFree(r, c, 1, 1)) continue;
            if (skippedFreeAbove <= remainingNonWx1x1) {
              const cap = measureConnectedCapacity(r, c, unplacedTulsaWx.length);
              if (cap >= unplacedTulsaWx.length) {
                subSeed = { r, c };
                break;
              }
            }
            skippedFreeAbove++;
          }
        }
        if (!subSeed) subSeed = findFirstFit(1, 1, 1);

        const subCoords = [];
        for (let i = 0; i < unplacedTulsaWx.length; i++) {
          const wxEl = unplacedTulsaWx[i];
          let pos = null;
          if (i === 0) {
            pos = subSeed;
          } else {
            const cands = [];
            for (const { r: sr, c: sc } of subCoords) {
              for (const np of [
                { r: sr,     c: sc + 1 },
                { r: sr + 1, c: sc     },
                { r: sr,     c: sc - 1 },
                { r: sr - 1, c: sc     }
              ]) {
                if (isFree(np.r, np.c, 1, 1) && (np.r === 1 || occ.has(`${np.r - 1},${np.c}`))) {
                  cands.push(np);
                }
              }
            }
            cands.sort((a, b) => (a.r - b.r) || (a.c - b.c));
            pos = cands[0] || findFirstFit(1, 1, 1);
          }
          placeCell(wxEl, pos.r, pos.c, 1, 1);
          placed.add(wxEl);
          subCoords.push(pos);
        }
      }

      // Traverse City 1x1 Neighbor Guarantee: keep visible 1x1 TC cells (#msdCellTcCam,
      // #msdCellTcWeather, #msdCellTcFreezingRain) paired together as neighbors!
      const visibleTc1x1 = [tcCamEl, tcSnowEl, tcFrzEl].filter(
        (x) => x && isVisible(x) && !placed.has(x)
      );
      const tcGroupSet = new Set(visibleTc1x1.length >= 2 ? visibleTc1x1 : []);

      // Y-Series 1x1 Connected Cluster Guarantee: keep all active 1x1 YouTube popup cells
      // (Y1, Y2, Y3, ...) orthogonally connected to each other with zero trapped top gaps!
      const visibleYt1x1 = visibleYtEls.filter((x) => !placed.has(x));
      const ytGroupSet = new Set(visibleYt1x1.length >= 2 ? visibleYt1x1 : []);

      const loose1x1Placements = [];
      for (const el of cells) {
        if (placed.has(el) || !isVisible(el)) continue;

        // 1x2 Compact Comic Cover Cell + Side-Adjacent #msdCellComicCtrl Proximity Pair
        if (el === comicEl && isComic1x2) {
          let paired = false;
          if (isVisible(comicCtrlEl) && !placed.has(comicCtrlEl)) {
            for (let r = 2; r < 60 && !paired; r++) {
              for (const c of [2, 3, 1, 4]) {
                if (!isFree(r, c, 1, 2)) continue;
                const sideOpts = [
                  { sr: r,     sc: c - 1 },
                  { sr: r,     sc: c + 1 },
                  { sr: r + 1, sc: c - 1 },
                  { sr: r + 1, sc: c + 1 }
                ].filter((p) => p.sc >= 1 && p.sc <= COLS && isFree(p.sr, p.sc, 1, 1));
                if (sideOpts.length > 0) {
                  sideOpts.sort((a, b) => {
                    const backA = a.sr <= 2 || occ.has(`${a.sr - 1},${a.sc}`) ? 1 : 0;
                    const backB = b.sr <= 2 || occ.has(`${b.sr - 1},${b.sc}`) ? 1 : 0;
                    return backB - backA || a.sr - b.sr;
                  });
                  const bestSide = sideOpts[0];
                  placeCell(comicEl, r, c, 1, 2);
                  placed.add(comicEl);
                  placeCell(comicCtrlEl, bestSide.sr, bestSide.sc, 1, 1);
                  placed.add(comicCtrlEl);
                  paired = true;
                  break;
                }
              }
            }
          }
          if (!paired) {
            const cPos = findFirstFit(1, 2, 2);
            placeCell(comicEl, cPos.r, cPos.c, 1, 2);
            placed.add(comicEl);
          }
          continue;
        }

        if (tcGroupSet.has(el)) {
          if (el === visibleTc1x1[0]) {
            placeAdaptivePair(visibleTc1x1[0], 1, 1, visibleTc1x1[1], 1, 1, false);
            placed.add(visibleTc1x1[0]);
            placed.add(visibleTc1x1[1]);
            // If TC Snow and/or Freezing Rain are also active alongside TC Cam + TC Temp, tuck them right beside the pair
            for (let ti = 2; ti < visibleTc1x1.length; ti++) {
              const extraTc = visibleTc1x1[ti];
              if (!extraTc || placed.has(extraTc)) continue;
              for (let prev = ti - 1; prev >= 0 && !placed.has(extraTc); prev--) {
                placePartnerAdjacent(visibleTc1x1[prev], extraTc);
              }
            }
          }
          if (placed.has(el)) continue;
        }

        if (ytGroupSet.has(el)) {
          if (el === visibleYt1x1[0]) {
            const neededYt = visibleYt1x1.length;
            const remainingOther1x1 = cells.filter(
              (other) =>
                !placed.has(other) &&
                isVisible(other) &&
                !ytGroupSet.has(other) &&
                !(other === comicEl && isComic1x2)
            ).length;
            const maxSkippableHoles = remainingOther1x1 + (MSD_GAP_FILLERS_ENABLED ? fillerCells.length : 0);

            const measureYtConnectedCap = (sr, sc, targetCount) => {
              const simOcc = new Set(occ.keys());
              if (!isFree(sr, sc, 1, 1) || !(sr <= 2 || simOcc.has(`${sr - 1},${sc}`))) return 0;
              const picked = [{ r: sr, c: sc }];
              simOcc.add(`${sr},${sc}`);
              while (picked.length < targetCount) {
                let next = null;
                for (const { r: pr, c: pc } of picked) {
                  for (const np of [
                    { r: pr,     c: pc + 1 },
                    { r: pr,     c: pc - 1 },
                    { r: pr + 1, c: pc     },
                    { r: pr - 1, c: pc     }
                  ]) {
                    if (
                      np.r >= 1 &&
                      np.c >= 1 &&
                      np.c <= COLS &&
                      !simOcc.has(`${np.r},${np.c}`) &&
                      (np.r <= 2 || simOcc.has(`${np.r - 1},${np.c}`))
                    ) {
                      if (!next || np.r < next.r || (np.r === next.r && np.c < next.c)) {
                        next = np;
                      }
                    }
                  }
                }
                if (!next) break;
                picked.push(next);
                simOcc.add(`${next.r},${next.c}`);
              }
              return picked.length;
            };

            let ytSeed = null;
            let skippedHoles = 0;
            for (let r = 1; r < 55 && !ytSeed; r++) {
              for (let c = 1; c <= COLS; c++) {
                if (!isFree(r, c, 1, 1)) continue;
                if (skippedHoles <= maxSkippableHoles) {
                  if (measureYtConnectedCap(r, c, neededYt) >= neededYt) {
                    ytSeed = { r, c };
                    break;
                  }
                }
                skippedHoles++;
              }
            }
            if (!ytSeed) ytSeed = findFirstFit(1, 1, 1);

            const ytPlacedCoords = [];
            for (let yi = 0; yi < neededYt; yi++) {
              const yCell = visibleYt1x1[yi];
              let pos = null;
              if (yi === 0) {
                pos = ytSeed;
              } else {
                const cands = [];
                const seen = new Set();
                for (const { r: sr, c: sc } of ytPlacedCoords) {
                  for (const np of [
                    { r: sr,     c: sc + 1 },
                    { r: sr,     c: sc - 1 },
                    { r: sr + 1, c: sc     },
                    { r: sr - 1, c: sc     }
                  ]) {
                    const key = `${np.r},${np.c}`;
                    if (seen.has(key)) continue;
                    seen.add(key);
                    if (
                      np.r >= 1 &&
                      np.c >= 1 &&
                      np.c <= COLS &&
                      isFree(np.r, np.c, 1, 1) &&
                      (np.r <= 2 || occ.has(`${np.r - 1},${np.c}`))
                    ) {
                      const sameRowBonus = np.r === sr ? 1 : 0;
                      cands.push({ r: np.r, c: np.c, sameRowBonus });
                    }
                  }
                }
                cands.sort((a, b) => (a.r - b.r) || (b.sameRowBonus - a.sameRowBonus) || (a.c - b.c));
                pos = cands[0] || findFirstFit(1, 1, 1);
              }
              placeCell(yCell, pos.r, pos.c, 1, 1);
              placed.add(yCell);
              ytPlacedCoords.push({ r: pos.r, c: pos.c });
            }
          }
          if (placed.has(el)) continue;
        }

        if (el === movieEl && isVisible(amc20El) && !placed.has(amc20El)) {
          placeAdaptivePair(movieEl, 1, 1, amc20El, 1, 1, false);
          placed.add(movieEl);
          placed.add(amc20El);
          continue;
        }
        if (el === amc20El && isVisible(movieEl) && !placed.has(movieEl)) {
          continue; // Placed together with movieEl
        }

        if (el === watchEl && isVisible(iphoneEl) && !placed.has(iphoneEl)) {
          placeAdaptivePair(watchEl, 1, 1, iphoneEl, 1, 1, false);
          placed.add(watchEl);
          placed.add(iphoneEl);
          const wR = parseInt(String(watchEl.style.gridRow).split('/')[0], 10) || 1;
          const wC = parseInt(String(watchEl.style.gridColumn).split('/')[0], 10) || 1;
          const iR = parseInt(String(iphoneEl.style.gridRow).split('/')[0], 10) || 1;
          const iC = parseInt(String(iphoneEl.style.gridColumn).split('/')[0], 10) || 1;
          loose1x1Placements.push({ el: watchEl, r: wR, c: wC });
          loose1x1Placements.push({ el: iphoneEl, r: iR, c: iC });
          continue;
        }
        if (el === iphoneEl && isVisible(watchEl) && !placed.has(watchEl)) {
          continue; // Placed together with watchEl
        }

        // Space pair: Sun (LAST 12 HRS) + Mars Now sit orthogonally adjacent (any of the 4 sides)
        if (el === sunEl && isVisible(marsEl) && !placed.has(marsEl) && getCamSpan(marsEl) === 1) {
          placeAdaptivePair(sunEl, 1, 1, marsEl, 1, 1, false);
          placed.add(sunEl);
          placed.add(marsEl);
          continue;
        }
        if (el === marsEl && isVisible(sunEl) && !placed.has(sunEl) && getCamSpan(marsEl) === 1) {
          continue; // Placed together with sunEl
        }

        if (el === skycamAEl && isVisible(skycamBEl) && !placed.has(skycamBEl)) {
          placeAdaptivePair(skycamAEl, 1, 1, skycamBEl, 1, 1, false);
          placed.add(skycamAEl);
          placed.add(skycamBEl);
          continue;
        }
                if (el === skycamBEl && isVisible(skycamAEl) && !placed.has(skycamAEl)) {
          continue; // Placed together with skycamAEl
        }

        if (el === natureEl && isVisible(natureCtrlEl) && !placed.has(natureCtrlEl)) {
          placeAdaptivePair(natureEl, 1, 1, natureCtrlEl, 1, 1, false);
          placed.add(natureEl);
          placed.add(natureCtrlEl);
          continue;
        }
        if (el === natureCtrlEl && isVisible(natureEl) && !placed.has(natureEl)) {
          continue; // Placed together with natureEl
        }

        const pos = findFirstFit(1, 1, 1);
        placeCell(el, pos.r, pos.c, 1, 1);
        placed.add(el);
        loose1x1Placements.push({ el, r: pos.r, c: pos.c });
      }

      // 4. Hug-Neighbor Polish Pass: if a loose 1x1 cell sits on a row (>= 2) with an empty
      //    interior gap between it and another occupied cell on that same row (e.g. [WATCH][ ][COMIC]),
      //    slide it horizontally to hug its neighbor so no interior blank is trapped.
      for (const item of loose1x1Placements) {
        const { el, r, c } = item;
        if (r < 2) continue;
        const hasLeft  = c > 1 && occ.has(`${r},${c - 1}`);
        const hasRight = c < COLS && occ.has(`${r},${c + 1}`);
        if (hasLeft || hasRight) continue;

        const candidates = [];
        for (let tc = 1; tc <= COLS; tc++) {
          if (tc === c || occ.has(`${r},${tc}`)) continue;
          const adjLeft  = tc > 1 && tc - 1 !== c && occ.has(`${r},${tc - 1}`);
          const adjRight = tc < COLS && tc + 1 !== c && occ.has(`${r},${tc + 1}`);
          if (adjLeft || adjRight) {
            const hasAbove = occ.has(`${r - 1},${tc}`) ? 1 : 0;
            candidates.push({ tc, dist: Math.abs(tc - c), hasAbove });
          }
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => (b.hasAbove - a.hasAbove) || (a.dist - b.dist));
          const bestC = candidates[0].tc;
          occ.delete(`${r},${c}`);
          placeCell(el, r, bestC, 1, 1);
          item.c = bestC;
        }
      }

      // 5. Comic Controller Affinity Pass (Desktop only — mobile may place above/below):
      //    Fallback safety net if Comic Cover is on Row 2 and #msdCellComicCtrl ended up
      //    separated from it — swap cleanly (1x1 <-> 1x1) with a loose 1x1 cell flanking it.
      if (isVisible(comicEl) && isVisible(comicCtrlEl)) {
        const comicR = parseInt(String(comicEl.style.gridRow).split('/')[0], 10) || 2;
        const comicC = parseInt(String(comicEl.style.gridColumn).split('/')[0], 10) || 2;
        const isBesideComic = (r, c) =>
          comicW < COLS &&
          r >= comicR &&
          r < comicR + comicH &&
          (c === comicC - 1 || c === comicC + comicW);
        const isAboveBelowComic = (r, c) =>
          c >= comicC &&
          c < comicC + comicW &&
          (r === comicR - 1 || r === comicR + comicH);
        const ctrlItem = loose1x1Placements.find((item) => item.el === comicCtrlEl);
        if (ctrlItem && !isBesideComic(ctrlItem.r, ctrlItem.c) && !isAboveBelowComic(ctrlItem.r, ctrlItem.c)) {
          let swapCandidates = loose1x1Placements
            .filter((item) => item.el !== comicCtrlEl && item.r >= 2 && isBesideComic(item.r, item.c))
            .sort((a, b) => b.r - a.r);
          if (swapCandidates.length === 0) {
            swapCandidates = loose1x1Placements
              .filter((item) => item.el !== comicCtrlEl && item.r >= 2 && isAboveBelowComic(item.r, item.c))
              .sort((a, b) => b.r - a.r);
          }
          if (swapCandidates.length > 0) {
            const target = swapCandidates[0];
            const oldCtrlR = ctrlItem.r;
            const oldCtrlC = ctrlItem.c;
            const oldTgtR  = target.r;
            const oldTgtC  = target.c;
            placeCell(comicCtrlEl, oldTgtR, oldTgtC, 1, 1);
            placeCell(target.el, oldCtrlR, oldCtrlC, 1, 1);
            ctrlItem.r = oldTgtR;
            ctrlItem.c = oldTgtC;
            target.r = oldCtrlR;
            target.c = oldCtrlC;
          }
        }

        // 5b. Anti-Trapped-1x1-Pocket Polish: if #msdCellComicCtrl sits beside Comic Cover
        //     with an empty 1x1 cell trapped directly above it (e.g. between TIA and COMICS),
        //     and the opposite side of Comic Cover on that same row is free AND backed by an
        //     occupied cell directly above it, flip COMICS to that side so zero 1x1 pocket is trapped!
        const finalCtrlR = parseInt(String(comicCtrlEl.style.gridRow).split('/')[0], 10) || 0;
        const finalCtrlC = parseInt(String(comicCtrlEl.style.gridColumn).split('/')[0], 10) || 0;
        if (finalCtrlR > 2 && comicW < COLS && isBesideComic(finalCtrlR, finalCtrlC)) {
          const trappedEmptyAbove = !occ.has(`${finalCtrlR - 1},${finalCtrlC}`);
          if (trappedEmptyAbove) {
            const altC = finalCtrlC === comicC + comicW ? comicC - 1 : comicC + comicW;
            if (
              altC >= 1 &&
              altC <= COLS &&
              !occ.has(`${finalCtrlR},${altC}`) &&
              occ.has(`${finalCtrlR - 1},${altC}`)
            ) {
              occ.delete(`${finalCtrlR},${finalCtrlC}`);
              placeCell(comicCtrlEl, finalCtrlR, altC, 1, 1);
            }
          }
        }

        // 5b-comic-1x3: When Comic is in 1x2 mode, also fill any open top-backed 1x3 vertical pocket higher up
        if (isComic1x2 && placed.has(comicEl) && placed.has(comicCtrlEl)) {
          const curCR    = parseInt(String(comicEl.style.gridRow).split('/')[0], 10) || 2;
          const curCC    = parseInt(String(comicEl.style.gridColumn).split('/')[0], 10) || 1;
          const curCtrlR = parseInt(String(comicCtrlEl.style.gridRow).split('/')[0], 10) || 2;
          const curCtrlC = parseInt(String(comicCtrlEl.style.gridColumn).split('/')[0], 10) || 1;
          const curBot   = Math.max(curCR + 1, curCtrlR);

          occ.delete(`${curCR},${curCC}`);
          occ.delete(`${curCR + 1},${curCC}`);
          occ.delete(`${curCtrlR},${curCtrlC}`);

          let bestComic1x3 = null;
          for (let rr = 2; rr + 2 < curBot && !bestComic1x3; rr++) {
            for (const col of [4, 1, 2, 3]) {
              if (isFree(rr, col, 1, 3) && (rr <= 2 || occ.has(`${rr - 1},${col}`))) {
                bestComic1x3 = { r: rr, c: col };
                break;
              }
            }
          }

          if (bestComic1x3) {
            placeCell(comicEl, bestComic1x3.r, bestComic1x3.c, 1, 2);
            placeCell(comicCtrlEl, bestComic1x3.r + 2, bestComic1x3.c, 1, 1);
            if (ctrlItem) {
              ctrlItem.r = bestComic1x3.r + 2;
              ctrlItem.c = bestComic1x3.c;
            }
          } else {
            occupy(curCR, curCC, 1, 2);
            occupy(curCtrlR, curCtrlC, 1, 1);
          }
        }
      }

      // 5c. World Controller Side-Caption Affinity Pass (Desktop only — mobile stacks cleanly):
      //     Prefer #msdCellNatureCtrl left or right of #msdCellNature, and always consider Y-Up / Y-Down
      //     before giving up (without displacing #msdCellComicCtrl).
      if (isVisible(natureEl) && isVisible(natureCtrlEl)) {
        const natSpan = getCamSpan(natureEl);
        const natR = parseInt(String(natureEl.style.gridRow).split('/')[0], 10) || 1;
        const natC = parseInt(String(natureEl.style.gridColumn).split('/')[0], 10) || 1;
        const isBesideNature = (r, c) =>
          natSpan < COLS &&
          r >= natR &&
          r < natR + natSpan &&
          (c === natC - 1 || c === natC + natSpan);
        const isAdjAboveBelowNature = (r, c) =>
          c >= natC &&
          c < natC + natSpan &&
          (r === natR - 1 || r === natR + natSpan);

        const natCtrlItem = loose1x1Placements.find((item) => item.el === natureCtrlEl);
        if (natCtrlItem && !isBesideNature(natCtrlItem.r, natCtrlItem.c)) {
          // 1st choice: swap cleanly (1x1 <-> 1x1, zero new gaps) with a loose cell beside World Cam
          let swapCandidates = loose1x1Placements
            .filter(
              (item) =>
                item.el !== natureCtrlEl &&
                item.el !== comicCtrlEl &&
                item.r >= 2 &&
                isBesideNature(item.r, item.c)
            )
            .sort((a, b) => a.r - b.r);

          // 2nd choice (e.g. when World Cam is 4x4 or flanked by Comic Cover): swap with an adjacent above/below cell
          if (swapCandidates.length === 0 && !isAdjAboveBelowNature(natCtrlItem.r, natCtrlItem.c)) {
            swapCandidates = loose1x1Placements
              .filter(
                (item) =>
                  item.el !== natureCtrlEl &&
                  item.el !== comicCtrlEl &&
                  item.r >= 2 &&
                  isAdjAboveBelowNature(item.r, item.c)
              )
              .sort((a, b) => b.r - a.r);
          }

          if (swapCandidates.length > 0) {
            const target = swapCandidates[0];
            const oldCtrlR = natCtrlItem.r;
            const oldCtrlC = natCtrlItem.c;
            const oldTgtR  = target.r;
            const oldTgtC  = target.c;
            placeCell(natureCtrlEl, oldTgtR, oldTgtC, 1, 1);
            placeCell(target.el, oldCtrlR, oldCtrlC, 1, 1);
            natCtrlItem.r = oldTgtR;
            natCtrlItem.c = oldTgtC;
            target.r = oldCtrlR;
            target.c = oldCtrlC;
          }
        }
      }

      // 5d. Device Battery Pair Adjacency Pass (#msdCellWatch + #msdCellIphone):
      //     If a controller affinity swap (5 / 5c) displaced Watch or iPhone/iPad
      //     (e.g. WORLD controller claiming the top slot of a column and stranding Doppler
      //     between iPhone/iPad and Watch), reunite the two battery cells via a clean 1x1 <-> 1x1
      //     swap without touching any controller cells.
      if (isVisible(watchEl) && isVisible(iphoneEl)) {
        const getRC = (el) => ({
          r: parseInt(String(el.style.gridRow).split('/')[0], 10) || 1,
          c: parseInt(String(el.style.gridColumn).split('/')[0], 10) || 1
        });
        const wPos = getRC(watchEl);
        const iPos = getRC(iphoneEl);
        const isOrthoAdj = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
        if (!isOrthoAdj(wPos, iPos)) {
          const protectedEls = new Set([watchEl, iphoneEl, comicCtrlEl, natureCtrlEl]);
          const firstIsWatch = wPos.r < iPos.r || (wPos.r === iPos.r && wPos.c <= iPos.c);
          const attempts = firstIsWatch
            ? [
                { anchorPos: wPos, moverEl: iphoneEl, moverPos: iPos },
                { anchorPos: iPos, moverEl: watchEl,  moverPos: wPos }
              ]
            : [
                { anchorPos: iPos, moverEl: watchEl,  moverPos: wPos },
                { anchorPos: wPos, moverEl: iphoneEl, moverPos: iPos }
              ];
          for (const { anchorPos, moverEl, moverPos } of attempts) {
            const adjSwap = loose1x1Placements
              .filter((it) => !protectedEls.has(it.el) && it.r >= 2 && isOrthoAdj(it, anchorPos))
              .sort((a, b) => a.r - b.r)[0];
            if (adjSwap) {
              const tgtR = adjSwap.r;
              const tgtC = adjSwap.c;
              const moverItem = loose1x1Placements.find((it) => it.el === moverEl);
              placeCell(moverEl, tgtR, tgtC, 1, 1);
              placeCell(adjSwap.el, moverPos.r, moverPos.c, 1, 1);
              if (moverItem) {
                moverItem.r = tgtR;
                moverItem.c = tgtC;
              }
              adjSwap.r = moverPos.r;
              adjSwap.c = moverPos.c;
              break;
            }
          }
        }
      }
      // 5e. Pending 4-Way Nudge Queue (N / E / S / W 1-cell motion requests from VERSION cell):
      //     Applies every possible request in order; impossible requests are merely ignored
      //     (staying in nudgeQueue so a later valid request or layout shift can still unlock them).
      if (nudgeQueue.length > 0) {
        const parseSpan = (val) => {
          const s = String(val || '').trim();
          const parts = s.split('/');
          const start = parseInt(parts[0], 10) || 1;
          const m = parts[1] ? parts[1].match(/span\s+(\d+)/i) : null;
          const span = m ? parseInt(m[1], 10) || 1 : 1;
          return { start, span };
        };
        const cellAt = new Map();
        const posMap = new Map();
        for (const el of cells) {
          if (!isVisible(el)) continue;
          const { start: r, span: h } = parseSpan(el.style.gridRow);
          const { start: c, span: w } = parseSpan(el.style.gridColumn);
          posMap.set(el, { r, c, w, h });
          for (let dr = 0; dr < h; dr++) {
            for (let dc = 0; dc < w; dc++) {
              cellAt.set(`${r + dr},${c + dc}`, el);
            }
          }
        }

        for (const req of nudgeQueue) {
          const el = document.getElementById(req.cellId);
          if (!el || !isVisible(el) || el === versionEl) continue;
          const cur = posMap.get(el);
          if (!cur) continue;

          const dr = req.dir === 'N' ? -1 : req.dir === 'S' ? 1 : 0;
          const dc = req.dir === 'W' ? -1 : req.dir === 'E' ? 1 : 0;
          const tr = cur.r + dr;
          const tc = cur.c + dc;
          if (tr < 1 || tc < 1 || tc + cur.w - 1 > COLS) continue;

          const oldSet = new Set();
          for (let ir = 0; ir < cur.h; ir++) {
            for (let ic = 0; ic < cur.w; ic++) {
              oldSet.add(`${cur.r + ir},${cur.c + ic}`);
            }
          }
          const newSet = new Set();
          for (let ir = 0; ir < cur.h; ir++) {
            for (let ic = 0; ic < cur.w; ic++) {
              newSet.add(`${tr + ir},${tc + ic}`);
            }
          }

          let blocked = false;
          const displacedSet = new Set();
          for (const key of newSet) {
            if (oldSet.has(key)) continue;
            const occupant = cellAt.get(key);
            if (!occupant) continue;
            if (occupant === versionEl) {
              blocked = true;
              break;
            }
            const occPos = posMap.get(occupant);
            if (!occPos || occPos.w > 1 || occPos.h > 1) {
              blocked = true;
              break;
            }
            displacedSet.add(occupant);
          }
          if (blocked) continue;

          const vacatedCoords = [];
          for (const key of oldSet) {
            if (newSet.has(key)) continue;
            const [vr, vc] = key.split(',').map(Number);
            vacatedCoords.push({ r: vr, c: vc });
          }
          const displaced = Array.from(displacedSet);
          if (displaced.length > vacatedCoords.length) continue;

          // Clear old positions from cellAt
          for (const key of oldSet) cellAt.delete(key);
          for (const dEl of displaced) {
            const dPos = posMap.get(dEl);
            if (dPos) cellAt.delete(`${dPos.r},${dPos.c}`);
          }

          // Commit moved cell + displaced 1x1 neighbors
          posMap.set(el, { r: tr, c: tc, w: cur.w, h: cur.h });
          for (const key of newSet) cellAt.set(key, el);
          el.style.gridColumn = cur.w > 1 ? `${tc} / span ${cur.w}` : `${tc}`;
          el.style.gridRow = cur.h > 1 ? `${tr} / span ${cur.h}` : `${tr}`;
          if (cur.w === 1 && cur.h === 1) {
            el.dataset.baseRow = String(tr);
            el.dataset.baseCol = String(tc);
          }

          displaced.forEach((dEl, idx) => {
            const spot = vacatedCoords[idx];
            posMap.set(dEl, { r: spot.r, c: spot.c, w: 1, h: 1 });
            cellAt.set(`${spot.r},${spot.c}`, dEl);
            dEl.style.gridColumn = `${spot.c}`;
            dEl.style.gridRow = `${spot.r}`;
            dEl.dataset.baseRow = String(spot.r);
            dEl.dataset.baseCol = String(spot.c);
          });
        }

        occ.clear();
        for (const key of cellAt.keys()) {
          occ.set(key, true);
        }
      }

      // 6. Temporary 1x1 Gap-Filler Pass (Next Sunrise -> Next Sunset -> Next Moonrise -> Next Moonset):
      //    Plug any remaining open 1x1 coordinate(s) inside 1..maxOccupiedRow so the grid forms a
      //    complete 4xN rectangle (e.g. 4x10, 4x11, 4x12) with zero leftover 1x1 gaps; hide unused fillers.
      let maxOccupiedRow = 0;
      for (const key of occ.keys()) {
        const r = parseInt(key.split(',')[0], 10) || 0;
        if (r > maxOccupiedRow) maxOccupiedRow = r;
      }
      const openGapSlots = [];
      if (MSD_GAP_FILLERS_ENABLED && maxOccupiedRow >= 1) {
        for (let r = 1; r <= maxOccupiedRow; r++) {
          for (let c = 1; c <= COLS; c++) {
            if (!occ.has(`${r},${c}`)) {
              openGapSlots.push({ r, c });
            }
          }
        }
      }
      const neededFillers = Math.min(fillerCells.length, openGapSlots.length);
      if (versionFillerEl && neededFillers > 0 && fillerCells[0] === versionFillerEl) {
        // Place the 1st-place duplicate Version filler in the bottom-most open slot (bottom row whenever possible)
        const bottomSlot = openGapSlots[openGapSlots.length - 1];
        setGapFillerVisible(versionFillerEl, true);
        placeCell(versionFillerEl, bottomSlot.r, bottomSlot.c, 1, 1);

        const remainingSlots = openGapSlots.slice(0, openGapSlots.length - 1);
        for (let i = 1; i < fillerCells.length; i++) {
          const fEl = fillerCells[i];
          if (i - 1 < remainingSlots.length && i < neededFillers) {
            const slot = remainingSlots[i - 1];
            setGapFillerVisible(fEl, true);
            placeCell(fEl, slot.r, slot.c, 1, 1);
          } else {
            setGapFillerVisible(fEl, false);
          }
        }
      } else {
        for (let i = 0; i < fillerCells.length; i++) {
          const fEl = fillerCells[i];
          if (i < neededFillers) {
            const slot = openGapSlots[i];
            setGapFillerVisible(fEl, true);
            placeCell(fEl, slot.r, slot.c, 1, 1);
          } else {
            setGapFillerVisible(fEl, false);
          }
        }
      }
    } finally {
      if (gridPackObserver) gridPackObserver.takeRecords();
      isPackingGrid = false;
      requestAnimationFrame(syncAllControllerTimerDots);
    }
  };

  const syncStandardRowHeight = () => {
    if (!gridEl || !standardCellEl) return;
    if (window.innerWidth < 1024) {
      gridEl.style.removeProperty('--msd-standard-row-h');
      packMsdDesktopGrid();
      return;
    }
    const h = standardCellEl.getBoundingClientRect().height;
    if (h > 20) {
      gridEl.style.setProperty('--msd-standard-row-h', `${h.toFixed(2)}px`);
    }
    packMsdDesktopGrid();
  };
  requestAnimationFrame(syncStandardRowHeight);
  window.addEventListener('resize', syncStandardRowHeight);
  if (typeof ResizeObserver === 'function' && standardCellEl) {
    const stdRowObserver = new ResizeObserver(syncStandardRowHeight);
    stdRowObserver.observe(standardCellEl);
  }
  if (typeof MutationObserver === 'function' && gridEl) {
    gridPackObserver = new MutationObserver((mutations) => {
      if (isPackingGrid) return;
      const relevant = mutations.some(
        (m) =>
          (m.type === 'childList' && m.target === gridEl) ||
          (m.type === 'attributes' && m.target && m.target.parentNode === gridEl)
      );
      if (relevant) {
        requestAnimationFrame(packMsdDesktopGrid);
      }
    });
    gridPackObserver.observe(gridEl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }

  // Module 5: Live NOAA GOES-19 SUVI Sun Sizzle movie (Retina Canvas2D `lighten` over synced page gradient)
  const sunSizzleController = initSunSizzleModule({
    enabled: MSD_SUN_SIZZLE_ENABLED,
    band: MSD_SUN_SIZZLE_BAND,
    playbackMode: MSD_SUN_SIZZLE_PLAYBACK_MODE,
    pauseEndMs: MSD_SUN_SIZZLE_PAUSE_END_MS,
    autoRefreshMs: MSD_SUN_SIZZLE_AUTO_REFRESH_MIN * 60 * 1000,
    onAvailabilityChange: () => requestAnimationFrame(packMsdDesktopGrid),
    zoomStepPercent: MSD_SUN_ZOOM_STEP_PERCENT,
    zoomMaxSteps: MSD_SUN_ZOOM_MAX_STEPS,
    blendMode: MSD_SUN_BLEND_MODE,
    sunOpacity: parseFloat(MSD_SUN_OPACITY) || 1,
    bgColorTop: MSD_BG_COLOR_TOP,
    bgColorBottom: MSD_BG_COLOR_BOTTOM,
    moduleBgTint: MSD_MODULE_BG,
    hoverBgColor: MSD_SUN_HOVER_BG,
    desktop: {
      sunHeight: DESKTOP_SUN_HEIGHT,
      innerScale: DESKTOP_SUN_INNER_SCALE,
      resolution: DESKTOP_SUN_RESOLUTION,
      fetchLength: DESKTOP_SUN_FETCH_LENGTH,
      frameStep: DESKTOP_SUN_FRAME_STEP,
      frameCount: DESKTOP_SUN_FRAME_COUNT,
      fps: DESKTOP_SUN_FPS,
      crossfadeMs: DESKTOP_SUN_CROSSFADE_MS
    },
    mobile: {
      sunHeight: MOBILE_SUN_HEIGHT,
      innerScale: MOBILE_SUN_INNER_SCALE,
      resolution: MOBILE_SUN_RESOLUTION,
      fetchLength: MOBILE_SUN_FETCH_LENGTH,
      frameStep: MOBILE_SUN_FRAME_STEP,
      frameCount: MOBILE_SUN_FRAME_COUNT,
      fps: MOBILE_SUN_FPS,
      crossfadeMs: MOBILE_SUN_CROSSFADE_MS
    }
  });

  const sunModuleEl = document.getElementById('msdModuleSun');
  sunMoonFillersController?.attachSunSizzle?.(sunSizzleController);
  if (sunModuleEl && sunSizzleController?.refreshNow) {
    sunModuleEl.addEventListener('click', () => {
      sunSizzleController.refreshNow();
    });
  }

  // Strip any previous hard-reload cache-buster param from the URL bar
  try {
    const cleanUrl = new URL(window.location.href);
    if (cleanUrl.searchParams.has('_r')) {
      cleanUrl.searchParams.delete('_r');
      window.history.replaceState({}, '', cleanUrl.toString());
    }
  } catch (_) {}

  // Clicking the Version cell performs a cache-busting hard reload (keeps saved layout);
  // Shift+Click resets saved cell sizes back to factory defaults before reloading!
  const versionModuleEl = document.getElementById('msdModuleVersion');
  if (versionModuleEl) {
    versionModuleEl.title = 'Click: Hard reload (keeps layout) · Shift+Click: Reset cell sizes to defaults';
    versionModuleEl.addEventListener('click', async (e) => {
      if (e.shiftKey && MSD_SAVE_LAYOUT_STATE) {
        await resetSavedCellSizes();
      }
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch (_) {}
      const reloadUrl = new URL(window.location.href);
      reloadUrl.searchParams.set('_r', String(Date.now()));
      window.location.replace(reloadUrl.toString());
    });
  }

  // Module 6 & 7: Silver Age Comic Cover of the Day + Comic Controller Cell
  initComicCoverModule({
    enabled: MSD_COMIC_ENABLED,
    defaultVisible: MSD_COMIC_HERO_DEFAULT_ON,
    proxyUrl: MSD_COMIC_PROXY_URL,
    jsonUrl: MSD_COMIC_JSON_URL,
    sfMagEnabled: MSD_COMIC_SF_MAG_ENABLED,
    sfMagJsonUrl: MSD_COMIC_SF_MAG_JSON_URL,
    magazineIssueWeight: MSD_COMIC_MAGAZINE_ISSUE_WEIGHT,
    sfMagIssueWeight: MSD_COMIC_SF_MAG_ISSUE_WEIGHT,
    romanceIssueWeight: MSD_COMIC_ROMANCE_ISSUE_WEIGHT,
    westernIssueWeight: MSD_COMIC_WESTERN_ISSUE_WEIGHT,
    warIssueWeight: MSD_COMIC_WAR_ISSUE_WEIGHT,
    omniMaxYear: MSD_COMIC_OMNI_MAX_YEAR,
    autoAdvanceMs: MSD_COMIC_AUTO_ADVANCE_SEC * 1000,
    noDupHistorySize: MSD_COMIC_NO_DUP_HISTORY_SIZE,
    dcIssueWeight: MSD_COMIC_DC_ISSUE_WEIGHT,
    whitelistIssueWeight: MSD_COMIC_WHITELIST_ISSUE_WEIGHT,
    colorShiftDurationMs: MSD_COMIC_COLOR_SHIFT_MS,
    titleAnimEnabled: MSD_COMIC_TITLE_ANIM_ENABLED,
    titleAnimDurationMs: MSD_COMIC_TITLE_ANIM_MS,
    defaultDcImg: MSD_COMIC_DEFAULT_DC_IMG,
    defaultMarvelImg: MSD_COMIC_DEFAULT_MARVEL_IMG,
    persistLayout: MSD_SAVE_LAYOUT_STATE,
    onLayoutChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });

  // Module 8: Movies Hero Cell (horizontal hero movie from Movies app)
  initMovieHeroModule({
    enabled: MSD_MOVIE_HERO_ENABLED,
    moviesAppUrl: MSD_MOVIES_APP_URL,
    cycleIntervalMs: MSD_MOVIE_HERO_CYCLE_SEC * 1000,
    titleAnimEnabled: MSD_MOVIE_TITLE_ANIM_ENABLED,
    titleAnimDurationMs: MSD_MOVIE_TITLE_ANIM_MS
  });

  // Module 9: Amazfit Active Max Live Storage & Battery Bars Cell
  initWatchVitalsModule({
    enabled: MSD_WATCH_ENABLED,
    statusUrl: MSD_WATCH_STATUS_URL,
    refreshIntervalMs: MSD_WATCH_REFRESH_SEC * 1000,
    barOrientation: MSD_WATCH_BAR_ORIENTATION,
    barStyle: MSD_WATCH_BAR_STYLE,
    testMode: MSD_WATCH_TEST_MODE,
    testPayload: {
      batteryPct: 84,
      storageFreeBytes: 26628797235,
      storageTotalBytes: 34359738368,
      watchfaceBytes: 21495808,
      ramFreeBytes: 4404019,
      ramTotalBytes: 8388608
    }
  });

  // Module 9b: Dedicated iPhone Battery Cell (iphone-battery)
  initIphoneBatteryModule({
    enabled: MSD_IPHONE_ENABLED,
    statusUrl: MSD_IPHONE_STATUS_URL,
    refreshIntervalMs: MSD_IPHONE_REFRESH_SEC * 1000,
    criticalThreshold: MSD_IPHONE_CRIT_THRESHOLD,
    customBoltSvgUrl: MSD_IPHONE_CUSTOM_BOLT_SVG,
    testMode: MSD_IPHONE_TEST_MODE,
    testPayload: {
      batteryPct: 86,
      charging: true
    }
  });

  // Hydrate cross-device Sun + World mag/pan settings from GoDaddy PHP in parallel
  loadCloudViewPrefs();

  // Module 9c: Traverse City Snow-Spotter Cell (JCV toggle MSD_TC_SNOW_ALWAYS_SHOW: false = auto-popup on non-zero snow)
  const tcSnowCtrl = initTcWeatherModule({
    enabled: MSD_TC_WEATHER_ENABLED,
    alwaysShow: MSD_TC_SNOW_ALWAYS_SHOW,
    refreshIntervalMs: MSD_TC_WEATHER_REFRESH_MIN * 60 * 1000,
    onVisibilityChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });
  window.setMsdTcSnowAlwaysShow = (val) => tcSnowCtrl?.setAlwaysShow(val);

  // Module 9e: Tulsa Snow-Spotter Cell (JCV toggle MSD_TULSA_SNOW_ALWAYS_SHOW: false = auto-popup on non-zero snow)
  const tulsaSnowCtrl = initSnowWeatherCell({
    enabled: MSD_TULSA_SNOW_ENABLED,
    alwaysShow: MSD_TULSA_SNOW_ALWAYS_SHOW,
    useOneCallProxy: true,
    cellId: 'msdCellTulsaSnow',
    moduleId: 'msdModuleTulsaSnow',
    tempId: 'msdTulsaSnowTempVal',
    rateId: 'msdTulsaSnowRate',
    depthId: 'msdTulsaSnowDepth',
    titleId: 'msdTulsaSnowTitle',
    lat: 36.10336,
    lon: -95.92734,
    tz: 'America/Chicago',
    staticTitle: 'TULSA SNOW',
    cacheKey: 'msd_tulsa_snow_cache_v1',
    refreshIntervalMs: MSD_TULSA_SNOW_REFRESH_MIN * 60 * 1000,
    onVisibilityChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });
  window.setMsdTulsaSnowAlwaysShow = (val) => tulsaSnowCtrl?.setAlwaysShow(val);

  // Module 9f: Traverse City Freezing Rain Magenta Popup Cell (Auto-popup on current or future freezing rain / NWS ice alert)
  const tcFrzRainCtrl = initTcFreezingRainModule({
    enabled: MSD_TC_FREEZING_RAIN_ENABLED,
    testMode: MSD_TC_FREEZING_RAIN_TEST_MODE,
    lookaheadHours: MSD_TC_FREEZING_RAIN_HOURS,
    refreshIntervalMs: MSD_TC_FREEZING_RAIN_REFRESH_MIN * 60 * 1000,
    imminentRedEnabled: MSD_IMMINENT_RED_ENABLED && MSD_IMMINENT_RED_ON_FREEZING_RAIN,
    imminentWindowMin: MSD_IMMINENT_RED_WINDOW_MIN,
    onVisibilityChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });
  window.testMsdTcFreezingRain = (mode = 'now') => tcFrzRainCtrl?.setTestMode(mode);

  // Module 9d: Tulsa Doppler Radar Popup Cell (Weather 4.0 red/storm activity auto-popup; Click image: Still/Loop, Click title: Close/Far)
  const dopplerCtrl = initTulsaDopplerModule({
    enabled: MSD_DOPPLER_ENABLED,
    alwaysShow: MSD_DOPPLER_ALWAYS_SHOW,
    defaultRange: MSD_DOPPLER_DEFAULT_RANGE,
    defaultPlay: MSD_DOPPLER_DEFAULT_PLAY,
    closePixelThreshold: MSD_DOPPLER_CLOSE_THRESHOLD,
    farPixelThreshold: MSD_DOPPLER_FAR_THRESHOLD,
    refreshIntervalMs: MSD_DOPPLER_REFRESH_MIN * 60 * 1000,
    onVisibilityChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });
  window.setMsdDopplerAlwaysShow = (val) => dopplerCtrl?.setAlwaysShow(val);

  // Edge-to-edge 8-Day & 24-Hour Weather Depictions (parked just off-camera at top of page)
  weatherDepictionsController = initWeatherDepictionsModule({
    rootEl: document.getElementById('msdWeatherDepictions')
  });
  if (latestTulsaRawData && weatherDepictionsController?.updateFromOneCall) {
    weatherDepictionsController.updateFromOneCall(latestTulsaRawData);
  }

  // Module 9g: Spontaneous Tulsa Imminent Rain Popup Cell (Next 8 Hours — Weather 4.0 Side-Scroller BGs)
  const parsedFadeSec = parseFloat(MSD_FADE_DURATION);
  const fadeDurationMs = Number.isFinite(parsedFadeSec)
    ? (String(MSD_FADE_DURATION).includes('ms') ? parsedFadeSec : parsedFadeSec * 1000)
    : 650;
  tulsaRainController = initTulsaRainModule({
    enabled: MSD_TULSA_RAIN_ENABLED,
    maxCells: MSD_TULSA_RAIN_MAX_CELLS,
    testMode: MSD_TULSA_RAIN_TEST_MODE,
    testWhen: MSD_TULSA_RAIN_TEST_WHEN,
    testInches: MSD_TULSA_RAIN_TEST_INCHES,
    testPercent: MSD_TULSA_RAIN_TEST_PERCENT,
    testIntensity: MSD_TULSA_RAIN_TEST_INTENSITY,
    lookaheadHours: MSD_TULSA_RAIN_LOOKAHEAD_HRS,
    minInches: MSD_TULSA_RAIN_MIN_INCHES,
    moderateMinInches: MSD_TULSA_RAIN_MOD_MIN_INCHES,
    heavyMinInches: MSD_TULSA_RAIN_HEAVY_MIN_INCHES,
    titleMode: MSD_RAIN_TITLE_MODE,
    staticTitle: MSD_RAIN_STATIC_TITLE,
    weatherAppUrl: MSD_WEATHER_APP_URL,
    fadeDurationMs,
    refreshIntervalMs: MSD_TULSA_REFRESH_MIN * 60 * 1000,
    imminentRedEnabled: MSD_IMMINENT_RED_ENABLED && MSD_IMMINENT_RED_ON_RAIN,
    imminentWindowMin: MSD_IMMINENT_RED_WINDOW_MIN,
    onVisibilityChange: () => requestAnimationFrame(packMsdDesktopGrid)
  });
  if (latestTulsaRawData) {
    tulsaRainController.updateFromOneCall(latestTulsaRawData);
  }
  if (typeof window !== 'undefined') {
    // DevTools helper:
    //   testTulsaRainPopup(3)  -> preview 3 horizontal Row-2 squares (8:00pm .08", 9:00pm .31", 10:00pm .09")
    //   testTulsaRainPopup(4)  -> preview full 4-wide Row-2 rain panel
    //   testTulsaRainPopup(0) / testTulsaRainPopup(null) -> restore live forecast
    //   testTulsaRainPopup('Now', 0.18, 90) -> preview single custom square
    const samplePreset = [
      { when: '8:00pm',  inches: 0.08, percent: 85 },
      { when: '9:00pm',  inches: 0.31, percent: 95 },
      { when: '10:00pm', inches: 0.09, percent: 80 },
      { when: '11:00pm', inches: 0.16, percent: 75 }
    ];
    window.testTulsaRainPopup = (arg1 = 3, inches = 0.08, percent = 85, intensity = '') => {
      if (arg1 === null || arg1 === false || arg1 === 0) {
        tulsaRainController?.setTestSlots(null);
        console.log('🌧️ MSD Tulsa Rain Panel Test: restored live forecast');
        return;
      }
      if (typeof arg1 === 'number' && arg1 >= 1) {
        const count = Math.min(4, Math.round(arg1));
        const chosen = samplePreset.slice(0, count);
        tulsaRainController?.setTestSlots(chosen);
        console.log(`🌧️ MSD Tulsa Rain Panel Test: showing ${count} Row-2 cell(s)`, chosen);
        return;
      }
      if (Array.isArray(arg1)) {
        tulsaRainController?.setTestSlots(arg1);
        console.log(`🌧️ MSD Tulsa Rain Panel Test: showing ${Math.min(4, arg1.length)} custom Row-2 cell(s)`, arg1);
        return;
      }
      const single = [{ when: String(arg1), inches: Number(inches) || 0.08, percent: Number(percent) || 85, intensity }];
      tulsaRainController?.setTestSlots(single);
      console.log('🌧️ MSD Tulsa Rain Panel Test: showing 1 custom Row-2 cell', single[0]);
    };
  }

  // Module 10: AMC 20 (#1 Ranked Movie at AMC Southroads 20 Tulsa)
  initAmc20TopModule({
    enabled: MSD_AMC20_ENABLED,
    proxyUrl: MSD_AMC20_PROXY_URL,
    moviesAppUrl: MSD_MOVIES_APP_URL,
    plfWeight: MSD_AMC20_PLF_WEIGHT,
    refreshIntervalMs: MSD_AMC20_REFRESH_MIN * 60 * 1000
  });

  configureKenBurns({
    minScale: MSD_KB_MIN_SCALE,
    maxScale: MSD_KB_MAX_SCALE,
    desiredPan: MSD_KB_DESIRED_PAN,
    durationMs: MSD_KB_DURATION_MS,
    tiltProbability: MSD_KB_TILT_PROBABILITY,
    maxTilt: MSD_KB_MAX_TILT
  });

  // Module 17c: Local Pictures Gallery (img/pictures/ duplicate of PANELS with passive catalog refresh)
  // Always starts OFF on load/reset; only clicking the PANELS title toggles it on/off.
  const picturesCtrl = initPanelsModule({
    enabled: MSD_PICTURES_ENABLED,
    initialVisible: false,
    catalogUrl: './data/pictures.json',
    catalogKey: 'pictures',
    cellId: 'msdCellPictures',
    moduleId: 'msdModulePictures',
    imgAId: 'msdPicturesImgA',
    imgBId: 'msdPicturesImgB',
    titleId: 'msdPicturesTitle',
    timerDotId: 'msdPicturesTimerDot',
    titleText: MSD_PICTURES_TITLE,
    itemLabel: 'picture',
    recentStorageKey: 'msd_pictures_recent_v1',
    globalPrefix: 'msdPictures',
    catalogRefreshMs: MSD_PICTURES_CATALOG_REFRESH_MS,
    intensity: MSD_PICTURES_KB_INTENSITY,
    maxScaleCap: MSD_PICTURES_MAX_SCALE_CAP,
    sweepDurationMs: MSD_PICTURES_SWEEP_MS,
    cycleSec: MSD_PICTURES_CYCLE_SEC,
    dramaticChance: MSD_PICTURES_DRAMATIC_CHANCE
  });

  // Module 17b: Local Comic Panels Gallery (img/panels/ with orientation-aware heavy Ken Burns)
  // Already registered statically in EXPANDABLE_CAM_IDS below (avoid TDZ call before const declaration)
  // Clicking the PANELS title toggles the PICTURES cell on/off.
  initPanelsModule({
    enabled: MSD_PANELS_ENABLED,
    titleText: MSD_PANELS_TITLE,
    titleTooltip: 'Click to toggle PICTURES cell on/off',
    onTitleClick: () => {
      if (!picturesCtrl) return;
      picturesCtrl.setVisible(!picturesCtrl.isVisible());
      requestAnimationFrame(packMsdDesktopGrid);
    },
    intensity: MSD_PANELS_KB_INTENSITY,
    sweepDurationMs: MSD_PANELS_SWEEP_MS,
    cycleSec: MSD_PANELS_CYCLE_SEC,
    dramaticChance: MSD_PANELS_DRAMATIC_CHANCE
  });

  // Module 17: APOD (today + 2 random archive picks every 3 min)

  initApodModule({
    enabled: MSD_APOD_ENABLED,
    rotateMin: MSD_APOD_ROTATE_MIN,
    kenBurnsZoom: MSD_MARS_KEN_BURNS_ZOOM
  });

  window.addEventListener('msd:sunmoon-order', () => requestAnimationFrame(packMsdDesktopGrid));

  // Module 16: Mars Now (near-live NASA rover photos)
  initMarsNowModule({
    enabled: MSD_MARS_ENABLED,
    channels: MSD_MARS_CHANNELS,
    rotateSec: MSD_MARS_ROTATE_SEC,
    refreshMin: MSD_MARS_REFRESH_MIN,
    autoCycleMin: MSD_MARS_AUTO_CYCLE_MIN,
    perChannel: MSD_MARS_PHOTOS_PER_CHANNEL,
    kenBurnsZoom: MSD_MARS_KEN_BURNS_ZOOM
  });

  // Shared Power & Bandwidth Manager for all 3 live video feeds (DOWNTOWN, TULSA AIRPORT, WORLD CAM):
  //   - Tab hidden (visibilitychange)      -> unload all 3 video iframes immediately (0% CPU/GPU/bandwidth)
  //   - Window unfocused (blur)            -> unload after MSD_CAM_BLUR_SLEEP_SEC (default 45s)
  //   - Long-term idle (no mouse/key/tap)  -> unload after MSD_CAM_IDLE_SLEEP_MIN (default 30m)
  //   - Return / focus / mouse move / tap  -> instantly restore all 3 live streams with smooth fade-in
  const camPowerHooks = [];
  let camsSleeping = false;
  let blurSleepTimer = null;
  let lastUserActivityMs = Date.now();

  const sleepAllCameras = (reason = 'idle') => {
    if (camsSleeping) return;
    camsSleeping = true;
    camPowerHooks.forEach((h) => h.sleep(reason));
  };

  const wakeAllCameras = () => {
    if (blurSleepTimer) {
      clearTimeout(blurSleepTimer);
      blurSleepTimer = null;
    }
    lastUserActivityMs = Date.now();
    if (!camsSleeping) return;
    if (document.visibilityState !== 'visible') return;
    camsSleeping = false;
    camPowerHooks.forEach((h) => h.wake());
  };

  const markUserActive = () => {
    lastUserActivityMs = Date.now();
    if (camsSleeping && document.visibilityState === 'visible') {
      wakeAllCameras();
    }
  };

  const scheduleAwaySleep = (reason) => {
    if (MSD_CAM_BLUR_SLEEP_SEC > 0 && !camsSleeping && !blurSleepTimer) {
      blurSleepTimer = setTimeout(() => {
        blurSleepTimer = null;
        if (document.visibilityState === 'hidden' || !document.hasFocus()) {
          sleepAllCameras(reason);
        }
      }, MSD_CAM_BLUR_SLEEP_SEC * 1000);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      scheduleAwaySleep('hidden');
    } else {
      wakeAllCameras();
    }
  });

  window.addEventListener('blur', () => {
    scheduleAwaySleep('unfocused');
  });

  window.addEventListener('focus', wakeAllCameras);

  ['pointermove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, markUserActive, { passive: true });
  });

  if (MSD_CAM_IDLE_SLEEP_MIN > 0) {
    setInterval(() => {
      if (
        !camsSleeping &&
        document.visibilityState === 'visible' &&
        Date.now() - lastUserActivityMs >= MSD_CAM_IDLE_SLEEP_MIN * 60 * 1000
      ) {
        sleepAllCameras('idle');
      }
    }, 30000);
  }

  // Modules 11 & 12: Live Downtown Tulsa SkyCams (NewsOn6 / WetMet HD Streams)
  // WetMet signs each HLS stream token for 30 minutes (validminutes=30), so we proactively
  // refresh every 20 min while awake and unload completely when unfocused/idle.
  const mountSkycamCell = ({ enabled, cellId, frameId, titleId, uid, titleText, channels = null, switchBtnId = '', timerDotId = '', cycleMin = 0, refreshStaggerMs = 0 }) => {
    const cellEl = document.getElementById(cellId);
    const moduleEl = cellEl?.querySelector('.msd-module');
    const frameEl = document.getElementById(frameId);
    const titleEl = document.getElementById(titleId);
    const switchBtn = switchBtnId ? document.getElementById(switchBtnId) : null;
    const timerDotEl = timerDotId ? document.getElementById(timerDotId) : null;

    const channelList = Array.isArray(channels) && channels.length > 0
      ? channels.filter((c) => c && c.uid)
      : (uid ? [{ uid, title: titleText || 'SKYCAM', freezeImg: `img/${uid === MSD_SKYCAM_A_UID ? 'skycam-a' : 'skycam-b'}.jpg` }] : []);

    if (!enabled || channelList.length === 0) {
      if (cellEl) cellEl.style.display = 'none';
      return;
    }

    const CH_STORAGE_KEY = `msd_skycam_ch_${cellId}`;
    let chIdx = 0;
    if (channelList.length > 1) {
      try {
        const savedIdx = parseInt(localStorage.getItem(CH_STORAGE_KEY) || '0', 10);
        if (Number.isFinite(savedIdx) && savedIdx >= 0 && savedIdx < channelList.length) {
          chIdx = savedIdx;
        }
      } catch (_) {}
    }

    const getActiveChannel = () => channelList[chIdx] || channelList[0];

    const syncChannelUI = () => {
      const ch = getActiveChannel();
      if (titleEl && ch.title) {
        if (typeof window.msdFitCellTitle === 'function') {
          window.msdFitCellTitle(titleEl, { maxLines: 1, fullText: ch.title, rawText: ch.title });
        } else {
          titleEl.textContent = ch.title;
        }
        titleEl.style.cursor = 'pointer';
        titleEl.title = `Click to refresh ${ch.title} live stream`;
      }
      if (switchBtn) {
        if (channelList.length > 1) {
          const nextCh = channelList[(chIdx + 1) % channelList.length];
          switchBtn.hidden = false;
          switchBtn.textContent = `${chIdx + 1}/${channelList.length}`;
          switchBtn.title = `Switch to ${nextCh.title}`;
        } else {
          switchBtn.hidden = true;
        }
      }
    };
    syncChannelUI();
    if (!frameEl) return;

    let lastLoadedAt = 0;
    const reloadStream = () => {
      if (camsSleeping) return;
      const ch = getActiveChannel();
      lastLoadedAt = Date.now();
      moduleEl?.classList.remove('is-cam-sleeping');
      frameEl.classList.remove('is-loaded');
      frameEl.src = `https://api.wetmet.net/widgets/stream/frame.php?uid=${encodeURIComponent(ch.uid)}&_t=${lastLoadedAt}`;
    };

    const timerDot = timerDotEl
      ? createSubjectFacingTimerDot({ dotEl: timerDotEl, ctrlCellEl: cellEl, subjectCellEl: cellEl })
      : null;
    let cycleTimerId = null;

    const scheduleChannelCycle = () => {
      clearTimeout(cycleTimerId);
      if (channelList.length > 1 && cycleMin > 0 && !camsSleeping) {
        const waitMs = cycleMin * 60 * 1000;
        timerDot?.start(waitMs);
        cycleTimerId = setTimeout(() => {
          if (!camsSleeping && document.visibilityState === 'visible') {
            chIdx = (chIdx + 1) % channelList.length;
            try { localStorage.setItem(CH_STORAGE_KEY, String(chIdx)); } catch (_) {}
            syncChannelUI();
            reloadStream();
          }
          scheduleChannelCycle();
        }, waitMs);
      } else {
        timerDot?.stop();
      }
    };

    const sleepStream = () => {
      clearTimeout(cycleTimerId);
      timerDot?.stop();
      const ch = getActiveChannel();
      frameEl.classList.remove('is-loaded');
      frameEl.src = 'about:blank';
      moduleEl?.classList.add('is-cam-sleeping');
      moduleEl?.style.setProperty('--msd-freeze-img', `url("${ch.freezeImg || 'img/skycam-a.jpg'}")`);
    };

    if (switchBtn && channelList.length > 1) {
      switchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        chIdx = (chIdx + 1) % channelList.length;
        try { localStorage.setItem(CH_STORAGE_KEY, String(chIdx)); } catch (_) {}
        syncChannelUI();
        wakeAllCameras();
        reloadStream();
        scheduleChannelCycle();
      });
    }

    camPowerHooks.push({
      sleep: sleepStream,
      wake: () => {
        reloadStream();
        scheduleChannelCycle();
      }
    });

    frameEl.addEventListener('load', () => {
      if (!camsSleeping && frameEl.src && !frameEl.src.startsWith('about:blank')) {
        requestAnimationFrame(() => frameEl.classList.add('is-loaded'));
        setTimeout(() => moduleEl?.style.removeProperty('--msd-freeze-img'), 2000);
      }
    });

    if (document.visibilityState === 'visible') {
      reloadStream();
      scheduleChannelCycle();
    } else {
      sleepStream();
    }

    if (MSD_SKYCAM_REFRESH_MIN > 0) {
      const intervalMs = MSD_SKYCAM_REFRESH_MIN * 60 * 1000;
      const startRefreshLoop = () => {
        setInterval(() => {
          if (!camsSleeping && document.visibilityState === 'visible') {
            reloadStream();
          }
        }, intervalMs);
      };
      if (refreshStaggerMs > 0) {
        setTimeout(() => {
          if (!camsSleeping && document.visibilityState === 'visible') {
            reloadStream();
          }
          startRefreshLoop();
        }, Math.max(1000, intervalMs - refreshStaggerMs));
      } else {
        startRefreshLoop();
      }
    }

    window.addEventListener('online', () => {
      if (!camsSleeping && document.visibilityState === 'visible') {
        reloadStream();
      }
    });

    if (titleEl) {
      titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        reloadStream();
      });
    }
  };
  mountSkycamCell({
    enabled: MSD_SKYCAM_A_ENABLED,
    cellId: 'msdCellSkycamA',
    frameId: 'msdSkycamAFrame',
    titleId: 'msdSkycamATitle',
    switchBtnId: 'msdSkycamASwitchBtn',
    timerDotId: 'msdSkycamATimerDot',
    cycleMin: MSD_SKYCAM_A_CYCLE_MIN,
    channels: [
      { uid: MSD_SKYCAM_A_UID, title: MSD_SKYCAM_A_TITLE, freezeImg: 'img/skycam-a.jpg' },
      { uid: MSD_SKYCAM_B_UID, title: MSD_SKYCAM_B_TITLE, freezeImg: 'img/skycam-b.jpg' }
    ]
  });
  mountSkycamCell({
    enabled: MSD_SKYCAM_B_ENABLED,
    cellId: 'msdCellSkycamB',
    frameId: 'msdSkycamBFrame',
    titleId: 'msdSkycamBTitle',
    uid: MSD_SKYCAM_B_UID,
    titleText: MSD_SKYCAM_B_TITLE,
    refreshStaggerMs: 12000
  });

  // Module 9c-cam: Dedicated Traverse City Live Cam (YouTube 24/7 stream — auto-popup: hides when down, re-tests every 5 min)
  const mountYoutubeSkycamCell = ({
    enabled,
    cellId,
    frameId,
    titleId,
    youtubeId,
    titleText,
    tz = '',
    autoHideWhenDown = false,
    retryMin = 5,
    downCheckTimeoutMs = 6500,
    youtubeIds = null,
    cycleMin = 0,
    timerDotId = ''
  }) => {
    const cellEl     = document.getElementById(cellId);
    const moduleEl   = cellEl?.querySelector('.msd-module');
    const frameEl    = document.getElementById(frameId);
    const titleEl    = document.getElementById(titleId);
    const timerDotEl = timerDotId ? document.getElementById(timerDotId) : null;
    const camTimerDot = timerDotEl
      ? createSubjectFacingTimerDot({ dotEl: timerDotEl, ctrlCellEl: cellEl, subjectCellEl: cellEl, defaultSide: 'bottom' })
      : null;
    const streams = (Array.isArray(youtubeIds) && youtubeIds.length > 0 ? youtubeIds : (youtubeId ? [youtubeId] : []))
      .map((entry) =>
        typeof entry === 'string'
          ? { id: entry, label: titleText }
          : { id: entry?.id || '', label: entry?.label || titleText }
      )
      .filter((entry) => Boolean(entry.id));

    if (!enabled || streams.length === 0) {
      if (cellEl) {
        cellEl.classList.remove('is-visible');
        cellEl.classList.add('is-hidden');
        cellEl.style.display = 'none';
      }
      return;
    }

    let currentIdx = 0;
    const getActiveStream = () => streams[currentIdx % streams.length];

    const updateCamTitle = () => {
      const active = getActiveStream();
      const label = active?.label || titleText;
      if (!titleEl || !label) return;
      let fullLabel = label;
      let compactLabel = label;
      if (tz) {
        try {
          const clock = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          })
            .format(new Date())
            .toUpperCase();
          fullLabel = `${label} · ${clock}`;
          compactLabel = `${label} · ${clock.replace(/\s+(AM|PM)$/i, '$1')}`;
        } catch (_) {}
      }
      titleEl.style.cursor = 'pointer';
      titleEl.title = streams.length > 1
        ? `${fullLabel} — Click to switch camera`
        : `${fullLabel} — Click to refresh live stream`;
      if (typeof window.msdFitCellTitle === 'function') {
        window.msdFitCellTitle(titleEl, { maxLines: 1, rawText: compactLabel, fullText: fullLabel });
      } else {
        titleEl.textContent = fullLabel;
      }
    };

    updateCamTitle();
    requestAnimationFrame(updateCamTitle);
    if (tz) {
      setInterval(updateCamTitle, 15000);
    }
    if (!frameEl) return;

    const retryMs = Math.max(1, Number(retryMin) || 5) * 60 * 1000;
    const cycleMs = streams.length > 1 && Number(cycleMin) > 0 ? Number(cycleMin) * 60 * 1000 : 0;
    const watchdogMs = Math.max(2500, Number(downCheckTimeoutMs) || 6500);
    let currentLoadSeq = 0;
    let isStreamUp = !autoHideWhenDown;
    let hasLoggedDown = false;
    let lastCheckTs = 0;
    let receivedYtTelemetry = false;
    let hasConfirmedPlayable = false;
    let playWatchdogTimer = null;
    let revealFallbackTimer = null;
    let hideFadeTimer = null;
    let cycleTimer = null;
    const failedIndicesThisPass = new Set();

    const clearCycleTimer = () => {
      if (cycleTimer) {
        clearTimeout(cycleTimer);
        cycleTimer = null;
      }
      camTimerDot?.stop();
    };

    const scheduleNextCycle = () => {
      clearCycleTimer();
      if (!cycleMs || streams.length <= 1 || camsSleeping) return;
      camTimerDot?.start(cycleMs);
      cycleTimer = setTimeout(() => {
        cycleTimer = null;
        if (camsSleeping || document.visibilityState !== 'visible') return;
        failedIndicesThisPass.clear();
        currentIdx = (currentIdx + 1) % streams.length;
        updateCamTitle();
        checkAndLoadStream({ immediateHide: !isStreamUp });
      }, cycleMs);
    };

    const clearHealthTimers = () => {
      if (playWatchdogTimer) {
        clearTimeout(playWatchdogTimer);
        playWatchdogTimer = null;
      }
      if (revealFallbackTimer) {
        clearTimeout(revealFallbackTimer);
        revealFallbackTimer = null;
      }
    };

    const showCamCell = () => {
      if (!cellEl) return;
      if (hideFadeTimer) {
        clearTimeout(hideFadeTimer);
        hideFadeTimer = null;
      }
      const wasHidden = cellEl.classList.contains('is-hidden') || cellEl.style.display === 'none';
      cellEl.style.display = '';
      cellEl.classList.remove('is-hidden');
      if (wasHidden) {
        requestAnimationFrame(() => {
          cellEl.classList.add('is-visible');
          updateCamTitle();
          packMsdDesktopGrid();
        });
      } else {
        cellEl.classList.add('is-visible');
      }
    };

    const hideCamCell = ({ immediate = false } = {}) => {
      if (!cellEl) return;
      if (hideFadeTimer) {
        clearTimeout(hideFadeTimer);
        hideFadeTimer = null;
      }
      const alreadyHidden = cellEl.classList.contains('is-hidden') || cellEl.style.display === 'none';
      cellEl.classList.remove('is-visible');
      if (immediate || alreadyHidden) {
        cellEl.classList.add('is-hidden');
        requestAnimationFrame(packMsdDesktopGrid);
      } else {
        hideFadeTimer = setTimeout(() => {
          hideFadeTimer = null;
          if (!isStreamUp) {
            cellEl.classList.add('is-hidden');
            requestAnimationFrame(packMsdDesktopGrid);
          }
        }, 680);
      }
    };

    const sendYtCommand = (func, args = []) => {
      if (!frameEl?.contentWindow) return;
      try {
        frameEl.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func, args, id: `${frameId}Yt`, channel: 'widget' }),
          '*'
        );
      } catch (_) {}
    };

    const registerYtHealthListeners = () => {
      if (!frameEl?.contentWindow) return;
      try {
        frameEl.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: `${frameId}Yt`, channel: 'widget' }),
          '*'
        );
        sendYtCommand('addEventListener', ['onError']);
        sendYtCommand('addEventListener', ['onStateChange']);
      } catch (_) {}
    };

    const revealFrame = (seq) => {
      if (seq !== currentLoadSeq || camsSleeping || !isStreamUp) return;
      if (!frameEl.src || frameEl.src.startsWith('about:blank')) return;
      requestAnimationFrame(() => {
        if (seq === currentLoadSeq && !camsSleeping && isStreamUp) {
          frameEl.classList.add('is-loaded');
        }
      });
    };

    const markStreamDown = (reason = 'unavailable', seq = currentLoadSeq, { immediate = false } = {}) => {
      if (seq !== currentLoadSeq) return;
      const active = getActiveStream();
      failedIndicesThisPass.add(currentIdx);
      if (streams.length > 1 && failedIndicesThisPass.size < streams.length) {
        console.info(`📺 MSD ${active.label} (${active.id}) stream down (${reason}) — failing over to next TC camera`);
        currentIdx = (currentIdx + 1) % streams.length;
        updateCamTitle();
        checkAndLoadStream({ immediateHide: immediate });
        return;
      }
      currentLoadSeq++;
      clearHealthTimers();
      clearCycleTimer();
      const wasUp = isStreamUp;
      isStreamUp = false;
      frameEl.classList.remove('is-loaded');
      frameEl.src = 'about:blank';
      if (autoHideWhenDown) {
        hideCamCell({ immediate });
      }
      if (wasUp || !hasLoggedDown) {
        hasLoggedDown = true;
        console.info(`📺 MSD ${active.label} (${active.id}) stream down (${reason}) — hiding cell & retrying every ${retryMin}m`);
      }
    };

    const probeOembed = async (id = getActiveStream().id) => {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`;
      try {
        const res = await fetch(oembedUrl, { mode: 'cors', cache: 'no-store' });
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          return { ok: false, reason: `oEmbed HTTP ${res.status}` };
        }
        return { ok: true };
      } catch (_) {
        // Transient CORS/network hiccup: let iframe telemetry decide
        return { ok: true, uncertain: true };
      }
    };

    const loadIframe = (mySeq) => {
      if (mySeq !== currentLoadSeq || camsSleeping) return;
      const active = getActiveStream();
      failedIndicesThisPass.delete(currentIdx);
      isStreamUp = true;
      hasLoggedDown = false;
      receivedYtTelemetry = false;
      hasConfirmedPlayable = false;
      showCamCell();
      moduleEl?.classList.remove('is-cam-sleeping');
      frameEl.classList.remove('is-loaded');
      const originParam =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
          ? `&origin=${encodeURIComponent(window.location.origin)}`
          : '';
      frameEl.src =
        `https://www.youtube-nocookie.com/embed/${encodeURIComponent(active.id)}` +
        `?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&enablejsapi=1${originParam}`;
      scheduleNextCycle();

      if (autoHideWhenDown) {
        playWatchdogTimer = setTimeout(() => {
          playWatchdogTimer = null;
          if (
            mySeq === currentLoadSeq &&
            receivedYtTelemetry &&
            !hasConfirmedPlayable &&
            document.visibilityState === 'visible' &&
            !camsSleeping
          ) {
            markStreamDown('stuck unplayable', mySeq);
          }
        }, watchdogMs);
      }
    };

    const checkAndLoadStream = async ({ immediateHide = false } = {}) => {
      if (camsSleeping) return;
      const mySeq = ++currentLoadSeq;
      clearHealthTimers();
      lastCheckTs = Date.now();

      if (autoHideWhenDown) {
        const probe = await probeOembed();
        if (mySeq !== currentLoadSeq || camsSleeping) return;
        if (!probe.ok) {
          markStreamDown(probe.reason, mySeq, { immediate: immediateHide });
          return;
        }
      }
      loadIframe(mySeq);
    };

    const runPeriodicHealthCheck = async () => {
      if (!autoHideWhenDown || camsSleeping || document.visibilityState !== 'visible') return;
      lastCheckTs = Date.now();
      if (!isStreamUp) {
        // Stream is currently hidden/down — re-test to bring it back up!
        await checkAndLoadStream({ immediateHide: true });
        return;
      }
      // Stream is currently up — silent oEmbed health check without flickering the live video
      const mySeq = currentLoadSeq;
      const probe = await probeOembed();
      if (mySeq !== currentLoadSeq || camsSleeping || !isStreamUp) return;
      if (!probe.ok) {
        markStreamDown(probe.reason, mySeq);
      }
    };

    const sleepStream = () => {
      currentLoadSeq++;
      clearHealthTimers();
      clearCycleTimer();
      frameEl.classList.remove('is-loaded');
      frameEl.src = 'about:blank';
      moduleEl?.classList.add('is-cam-sleeping');
    };

    const wakeStream = () => {
      if (autoHideWhenDown && !isStreamUp) {
        if (!lastCheckTs || Date.now() - lastCheckTs >= retryMs) {
          checkAndLoadStream({ immediateHide: true });
        }
        return;
      }
      checkAndLoadStream();
    };

    camPowerHooks.push({ sleep: sleepStream, wake: wakeStream });

    window.addEventListener('message', (e) => {
      if (!autoHideWhenDown) return;
      if (!frameEl?.contentWindow || e.source !== frameEl.contentWindow) return;
      if (camsSleeping || !isStreamUp) return;
      let msg = null;
      try {
        msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch (_) {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      const seq = currentLoadSeq;

      if (msg.event === 'onError') {
        markStreamDown(`YouTube onError ${msg.info}`, seq);
        return;
      }

      if (msg.event === 'initialDelivery' || msg.event === 'infoDelivery') {
        receivedYtTelemetry = true;
        const vd = msg.info?.videoData;
        if (vd && (vd.isPlayable === false || Boolean(vd.errorCode))) {
          markStreamDown(vd.errorCode || 'videoData.isPlayable=false', seq);
          return;
        }
        const ps = msg.info?.playerState;
        if (ps === 1 || ps === 3 || ps === 2) {
          hasConfirmedPlayable = true;
          revealFrame(seq);
        } else if (ps === 0) {
          markStreamDown('live stream ended (state 0)', seq);
        }
        return;
      }

      if (msg.event === 'onStateChange') {
        receivedYtTelemetry = true;
        if (msg.info === 1 || msg.info === 3 || msg.info === 2) {
          hasConfirmedPlayable = true;
          revealFrame(seq);
        } else if (msg.info === 0) {
          markStreamDown('live stream ended (onStateChange 0)', seq);
        }
      }
    });

    frameEl.addEventListener('load', () => {
      if (!camsSleeping && isStreamUp && frameEl.src && !frameEl.src.startsWith('about:blank')) {
        const loadSeqSnapshot = currentLoadSeq;
        if (!autoHideWhenDown) {
          revealFrame(loadSeqSnapshot);
          return;
        }
        registerYtHealthListeners();
        setTimeout(() => {
          if (loadSeqSnapshot === currentLoadSeq) registerYtHealthListeners();
        }, 280);
        setTimeout(() => {
          if (loadSeqSnapshot === currentLoadSeq) registerYtHealthListeners();
        }, 800);
        // Smooth fallback reveal if postMessage hasn't rejected within 950ms
        revealFallbackTimer = setTimeout(() => {
          revealFallbackTimer = null;
          revealFrame(loadSeqSnapshot);
        }, 950);
      }
    });

    if (autoHideWhenDown) {
      // Start hidden on initial mount until fast oEmbed check confirms live (zero "Video unavailable" flash)
      hideCamCell({ immediate: true });
      setInterval(runPeriodicHealthCheck, retryMs);
    } else {
      showCamCell();
    }

    if (document.visibilityState === 'visible') {
      checkAndLoadStream({ immediateHide: true });
    } else {
      sleepStream();
    }

    window.addEventListener('online', () => {
      if (!camsSleeping && document.visibilityState === 'visible') {
        checkAndLoadStream({ immediateHide: !isStreamUp });
      }
    });

    if (titleEl) {
      titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        if (streams.length > 1) {
          failedIndicesThisPass.clear();
          currentIdx = (currentIdx + 1) % streams.length;
          updateCamTitle();
        }
        checkAndLoadStream();
      });
    }
  };

  const tcActiveYoutubeIds = MSD_TC_DOWNTOWN_FOCUS_MODE
    ? MSD_TC_CAM_YT_IDS.filter((c) => c.id === 'mbRCkg-G_vU')
    : MSD_TC_CAM_YT_IDS;
  const tcActiveYoutubeId = tcActiveYoutubeIds[0]?.id || MSD_TC_CAM_YT_ID;

  mountYoutubeSkycamCell({
    enabled: MSD_TC_CAM_ENABLED,
    cellId: 'msdCellTcCam',
    frameId: 'msdTcCamFrame',
    titleId: 'msdTcCamTitle',
    youtubeId: tcActiveYoutubeId,
    youtubeIds: tcActiveYoutubeIds,
    cycleMin: MSD_TC_DOWNTOWN_FOCUS_MODE ? 0 : MSD_TC_CAM_CYCLE_MIN,
    timerDotId: 'msdTcCamTimerDot',
    titleText: MSD_TC_DOWNTOWN_FOCUS_MODE ? 'TC DOWNTOWN' : MSD_TC_CAM_TITLE,
    tz: 'America/Detroit',
    autoHideWhenDown: MSD_TC_DOWNTOWN_FOCUS_MODE ? false : MSD_TC_CAM_AUTO_HIDE_DOWN,
    retryMin: MSD_TC_CAM_RETRY_MIN,
    downCheckTimeoutMs: MSD_TC_CAM_DOWN_CHECK_TIMEOUT_MS
  });

  // Temporary Traverse City Downtown Focus Mode: zoom/pan + corner "C" copy button
  if (MSD_TC_DOWNTOWN_FOCUS_MODE) {
    const tcModuleEl = document.getElementById('msdModuleTcCam');
    const tcFrameEl  = document.getElementById('msdTcCamFrame');
    const tcShieldEl = tcModuleEl?.querySelector('.msd-cam-click-shield');
    const tcCtrlsEl  = document.getElementById('msdTcFocusControls');
    const tcZoomIn   = document.getElementById('msdTcZoomIn');
    const tcZoomOut  = document.getElementById('msdTcZoomOut');
    const tcCopyBtn  = document.getElementById('msdTcCopyBtn');

    if (tcModuleEl && tcFrameEl && tcCtrlsEl) {
      tcCtrlsEl.hidden = false;
      tcModuleEl.classList.add('is-tc-focus-mode');

      const ZOOM_STEP_PCT = 25;
      const ZOOM_MAX_STEPS = 12; // Up to 4x magnification
      let zoomStep = 0;
      let panXPct = 0; // Percent of frame width
      let panYPct = 0; // Percent of frame height
      let isDragging = false;
      let dragMoved = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let dragStartPanX = 0;
      let dragStartPanY = 0;

      const getScale = () => 1 + zoomStep * (ZOOM_STEP_PCT / 100);

      const clampPan = () => {
        const s = getScale();
        const maxPan = Math.max(0, ((s - 1) / 2) * 100);
        panXPct = Math.max(-maxPan, Math.min(maxPan, panXPct));
        panYPct = Math.max(-maxPan, Math.min(maxPan, panYPct));
      };

      const applyTransform = () => {
        clampPan();
        const s = getScale();
        tcFrameEl.style.transformOrigin = 'center center';
        tcFrameEl.style.transform = zoomStep > 0
          ? `translate(${panXPct.toFixed(2)}%, ${panYPct.toFixed(2)}%) scale(${s.toFixed(3)})`
          : '';
        tcModuleEl.classList.toggle('is-tc-zoomed', zoomStep > 0);
        if (tcZoomOut) tcZoomOut.disabled = zoomStep <= 0;
        if (tcZoomIn) tcZoomIn.disabled = zoomStep >= ZOOM_MAX_STEPS;
      };

      tcZoomIn?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (zoomStep < ZOOM_MAX_STEPS) {
          zoomStep += 1;
          applyTransform();
        }
      });

      tcZoomOut?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (zoomStep > 0) {
          zoomStep -= 1;
          if (zoomStep === 0) {
            panXPct = 0;
            panYPct = 0;
          }
          applyTransform();
        }
      });

      // Drag to pan across the camera image while zoomed in
      if (tcShieldEl) {
        tcShieldEl.addEventListener('pointerdown', (e) => {
          if (zoomStep <= 0 || e.button !== 0) return;
          isDragging = true;
          dragMoved = false;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          dragStartPanX = panXPct;
          dragStartPanY = panYPct;
          tcShieldEl.setPointerCapture?.(e.pointerId);
          tcModuleEl.classList.add('is-tc-dragging');
        });

        tcShieldEl.addEventListener('pointermove', (e) => {
          if (!isDragging) return;
          const rect = tcModuleEl.getBoundingClientRect();
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
          if (rect.width > 0 && rect.height > 0) {
            panXPct = dragStartPanX + (dx / rect.width) * 100;
            panYPct = dragStartPanY + (dy / rect.height) * 100;
            applyTransform();
          }
        });

        const endDrag = (e) => {
          if (!isDragging) return;
          isDragging = false;
          tcModuleEl.classList.remove('is-tc-dragging');
          tcShieldEl.releasePointerCapture?.(e.pointerId);
        };
        tcShieldEl.addEventListener('pointerup', endDrag);
        tcShieldEl.addEventListener('pointercancel', endDrag);

        // Suppress normal cell expand/shrink right after panning so dragging stays effortless
        tcShieldEl.addEventListener('click', (e) => {
          if (dragMoved) {
            e.preventDefault();
            e.stopPropagation();
            dragMoved = false;
          }
        }, true);
      }

      // Corner "C" button: capture & copy the live TC camera area to clipboard
      // (Uses getDisplayMedia because YouTube iframes are cross-origin.)
      const flashCopyState = (label, ok = true) => {
        if (!tcCopyBtn) return;
        tcCopyBtn.textContent = label;
        tcCopyBtn.classList.toggle('is-copy-ok', ok);
        tcCopyBtn.classList.toggle('is-copy-err', !ok);
        setTimeout(() => {
          tcCopyBtn.textContent = 'C';
          tcCopyBtn.classList.remove('is-copy-ok', 'is-copy-err');
        }, 1600);
      };

      tcCopyBtn?.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!navigator.mediaDevices?.getDisplayMedia) {
          flashCopyState('!', false);
          return;
        }
        let stream = null;
        try {
          // Temporarily hide the buttons so they don't appear in the snapshot
          tcCtrlsEl.style.visibility = 'hidden';
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: { preferCurrentTab: true },
            audio: false
          });
          const track = stream.getVideoTracks()[0];
          const video = document.createElement('video');
          video.srcObject = stream;
          video.muted = true;
          await video.play();
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

          const rect = tcModuleEl.getBoundingClientRect();
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          const scaleX = vw / window.innerWidth;
          const scaleY = vh / window.innerHeight;
          const sx = Math.max(0, Math.round(rect.left * scaleX));
          const sy = Math.max(0, Math.round(rect.top * scaleY));
          const sw = Math.max(1, Math.min(vw - sx, Math.round(rect.width * scaleX)));
          const sh = Math.max(1, Math.min(vh - sy, Math.round(rect.height * scaleY)));

          const canvas = document.createElement('canvas');
          canvas.width = sw;
          canvas.height = sh;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);

          track?.stop();
          stream = null;
          tcCtrlsEl.style.visibility = '';

          const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          if (!blob) throw new Error('Failed to encode PNG');

          if (navigator.clipboard?.write && typeof ClipboardItem === 'function') {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            flashCopyState('✓', true);
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `tc-downtown-${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
            flashCopyState('↓', true);
          }
        } catch {
          if (stream) stream.getTracks().forEach((t) => t.stop());
          tcCtrlsEl.style.visibility = '';
          flashCopyState('!', false);
        }
      });

      // Expose quick runtime helper for inspecting or resetting zoom/pan
      window.msdTcFocusReset = () => {
        zoomStep = 0;
        panXPct = 0;
        panYPct = 0;
        applyTransform();
      };
    }
  }

  // Module 9c-corner: Shrunken Traverse City Temp Odometer in Upper-Right Third of TC Cam (Masks Local Ad — 0 OneCall Asks!)
  const initTcCornerTempOverlay = () => {
    const cornerEl  = document.getElementById('msdTcCornerTemp');
    const displayEl = document.getElementById('msdTcTempDisplay');
    const odoEl     = document.getElementById('msdTcTempOdometer');
    const titleEl   = document.getElementById('msdTcCamTitle');
    if (!cornerEl || !displayEl || !odoEl) return;

    if (!MSD_TC_TEMP_ENABLED) {
      cornerEl.style.display = 'none';
      return;
    }

    const TC_TEMP_CACHE_KEY = 'msd_tc_temp_wind_cache_v1';
    let hasRolledStartup = false;
    let pendingStartupVal = null;
    let startupRollTimer = null;

    const applyTcTemp = (tempVal, { manual = false } = {}) => {
      if (typeof tempVal !== 'number' || Number.isNaN(tempVal)) return;
      const rounded = Math.round(tempVal);
      const color = tempToColor(rounded) || '#ffffff';
      displayEl.style.setProperty('--msd-temp-color', color);
      cornerEl.classList.add('is-loaded');

      if (!hasRolledStartup) {
        pendingStartupVal = rounded;
        if (odoEl.children.length === 0) {
          buildOdometerSlots(odoEl, String(rounded).split(''));
        }
        if (!startupRollTimer) {
          startupRollTimer = setTimeout(() => {
            hasRolledStartup = true;
            startupRollTimer = null;
            updateOdometerContainer(odoEl, pendingStartupVal, { flashy: true });
          }, MSD_STARTUP_HOLD_MS + 220);
        }
      } else {
        updateOdometerContainer(odoEl, rounded, { flashy: manual });
      }
    };

    const fetchTcCornerTemp = async ({ manual = false } = {}) => {
      if (manual) {
        displayEl.classList.remove('is-refreshing');
        void displayEl.offsetWidth;
        displayEl.classList.add('is-refreshing');
      }
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=44.7631&longitude=-85.6206` +
          `&current=temperature_2m&temperature_unit=fahrenheit&timezone=America%2FDetroit&_t=${Date.now()}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        const t = json?.current?.temperature_2m;
        if (typeof t !== 'number') return;
        try {
          localStorage.setItem(TC_TEMP_CACHE_KEY, JSON.stringify({ temp: t, ts: Date.now() }));
        } catch (_) {}
        applyTcTemp(t, { manual });
      } catch (_) {}
    };

    try {
      const cached = JSON.parse(localStorage.getItem(TC_TEMP_CACHE_KEY) || 'null');
      if (cached && typeof cached.temp === 'number') {
        applyTcTemp(cached.temp, { manual: false });
      }
    } catch (_) {}

    fetchTcCornerTemp({ manual: false });
    if (MSD_TC_TEMP_REFRESH_MIN > 0) {
      setInterval(() => {
        if (document.visibilityState === 'visible') fetchTcCornerTemp({ manual: false });
      }, MSD_TC_TEMP_REFRESH_MIN * 60 * 1000);
    }

    if (titleEl) {
      titleEl.style.cursor = 'pointer';
      titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
        fetchTcCornerTemp({ manual: true });
      });
    }
  };
  initTcCornerTempOverlay();

  // Independent single-click cycle for all expandable video/camera cells:
  //   Desktop (>= 1024px): 1x1 -> 2x2 -> 3x3 -> 4x4 -> 1x1 (if 2+ min elapsed in 2x2/3x3, click returns directly to 1x1)
  //   Mobile  (<  1024px): 1x1 -> 2x2 -> 1x1 (2x2 max on mobile; no 3x3 or 4x4)
  const EXPANDABLE_CAM_IDS = [
    'msdCellSkycamA',
    'msdCellSkycamB',
    'msdCellTcCam',
    'msdCellNature',
    'msdCellMars',
    'msdCellApod',
    'msdCellPanels',
    'msdCellPictures'
  ];
  const registerExpandableCell = (cellId) => {
    if (!cellId) return;
    if (!EXPANDABLE_CAM_IDS.includes(cellId)) {
      EXPANDABLE_CAM_IDS.push(cellId);
    }
    if (MSD_SAVE_LAYOUT_STATE) {
      const savedCams = getLayoutPrefs().cams || {};
      const savedMode = Number(savedCams[cellId]);
      if (Number.isFinite(savedMode) && savedMode >= 1 && savedMode <= 4) {
        setCameraExpandMode(cellId, Math.round(savedMode), { persist: false, repack: false });
      }
    }
  };
  const camExpandedEnteredAt = new Map();
  const getCameraExpandMode = (cellId) => {
    const el = document.getElementById(cellId);
    if (!el) return 1;
    if (el.classList.contains('is-expanded-4x4')) return 4;
    if (el.classList.contains('is-expanded-3x3')) return 3;
    if (el.classList.contains('is-expanded-2x2')) return 2;
    return 1;
  };
  const setCameraExpandMode = (cellId, mode, { persist = true, repack = true } = {}) => {
    const target = document.getElementById(cellId);
    if (!target) return;
    target.classList.toggle('is-expanded-2x2', mode === 2);
    target.classList.toggle('is-expanded-3x3', mode === 3);
    target.classList.toggle('is-expanded-4x4', mode === 4);
    if (mode === 2 || mode === 3) {
      camExpandedEnteredAt.set(cellId, persist ? Date.now() : 0);
    } else {
      camExpandedEnteredAt.delete(cellId);
    }
    if (persist && MSD_SAVE_LAYOUT_STATE) {
      saveLayoutPrefs({ cams: { [cellId]: mode } });
    }
    if (repack) {
      requestAnimationFrame(packMsdDesktopGrid);
    }
  };
  if (MSD_SAVE_LAYOUT_STATE) {
    const savedCams = getLayoutPrefs().cams || {};
    EXPANDABLE_CAM_IDS.forEach((cellId) => {
      const savedMode = Number(savedCams[cellId]);
      if (Number.isFinite(savedMode) && savedMode >= 1 && savedMode <= 4) {
        setCameraExpandMode(cellId, Math.round(savedMode), { persist: false, repack: false });
      }
    });
    onLayoutPrefsSync((cloudLayout) => {
      const nextCams = cloudLayout?.cams;
      if (!nextCams) return;
      let changed = false;
      EXPANDABLE_CAM_IDS.forEach((cellId) => {
        const m = Number(nextCams[cellId]);
        if (Number.isFinite(m) && m >= 1 && m <= 4 && Math.round(m) !== getCameraExpandMode(cellId)) {
          setCameraExpandMode(cellId, Math.round(m), { persist: false, repack: false });
          changed = true;
        }
      });
      if (changed) {
        requestAnimationFrame(packMsdDesktopGrid);
      }
    });
  }
  const cycleExpandableCellSize = (cellId, { ignoreTimeout = false } = {}) => {
    const cellEl = document.getElementById(cellId);
    if (!cellEl) return;
    const isDesktop = window.innerWidth >= 1024;
    const is2x2 = cellEl.classList.contains('is-expanded-2x2');
    const is3x3 = cellEl.classList.contains('is-expanded-3x3');
    const is4x4 = cellEl.classList.contains('is-expanded-4x4');

    const enteredAt = camExpandedEnteredAt.get(cellId) || 0;
    const expiredTo1x1 =
      !ignoreTimeout &&
      MSD_CAM_2X2_RESET_MIN > 0 &&
      enteredAt > 0 &&
      Date.now() - enteredAt >= MSD_CAM_2X2_RESET_MIN * 60 * 1000;

    if (is4x4) {
      setCameraExpandMode(cellId, 1);
    } else if (is3x3) {
      setCameraExpandMode(cellId, !isDesktop || expiredTo1x1 ? 1 : 4);
    } else if (is2x2) {
      // World Cam defaults to 2x2, so clicking it at 2x2 on desktop always steps up to 3x3
      const shouldExpire2x2 = cellId !== 'msdCellNature' && expiredTo1x1;
      setCameraExpandMode(cellId, !isDesktop || shouldExpire2x2 ? 1 : 3);
    } else {
      setCameraExpandMode(cellId, 2);
    }
  };

  EXPANDABLE_CAM_IDS.forEach((cellId) => {
    const cellEl = document.getElementById(cellId);
    const shieldEl = cellEl?.querySelector('.msd-cam-click-shield');
    if (!shieldEl) return;

    shieldEl.removeAttribute('title');
    shieldEl.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleExpandableCellSize(cellId);
    });
  });

  // Home Arrangement: click DATE or TIME to return to the saved "default" cell arrangement
  // (comic size + every non-popup expandable cell size). Popup cells (Y1, Y2, ...) are left alone
  // so they simply appear on top of the home layout as usual.
  //   Click:        restore home arrangement
  //   Shift+Click:  save the CURRENT arrangement as the new home
  const HOME_ARRANGEMENT_KEY = 'msdHomeArrangement';
  const isPopupCell = (id) => Boolean(document.getElementById(id)?.dataset?.ytCh);
  const captureArrangement = () => {
    const cams = {};
    EXPANDABLE_CAM_IDS.forEach((id) => {
      if (!isPopupCell(id)) cams[id] = getCameraExpandMode(id);
    });
    return { comic: window.msdGetComicSize?.() || '2x4', cams };
  };
  const readHomeArrangement = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_ARRANGEMENT_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch (_) {}
    return { comic: '2x4', cams: { msdCellNature: 2 } }; // built-in default if none saved yet
  };
  const applyHomeArrangement = () => {
    const home = readHomeArrangement();
    if (picturesCtrl && picturesCtrl.isVisible()) {
      picturesCtrl.setVisible(false);
    }
    EXPANDABLE_CAM_IDS.forEach((id) => {
      if (isPopupCell(id)) return;
      const m = Number(home.cams?.[id]);
      setCameraExpandMode(id, Number.isFinite(m) && m >= 1 && m <= 4 ? Math.round(m) : 1, { repack: false });
    });
    if (home.comic && typeof window.msdSetComicSize === 'function') {
      window.msdSetComicSize(home.comic);
    }
    requestAnimationFrame(packMsdDesktopGrid);
  };
  ['msdModuleDate', 'msdModuleTime'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.cursor = 'pointer';
    el.title = 'Click: return to home arrangement · Shift+Click: save current arrangement as home';
    el.addEventListener('click', (e) => {
      if (e.shiftKey) {
        try { localStorage.setItem(HOME_ARRANGEMENT_KEY, JSON.stringify(captureArrangement())); } catch (_) {}
        document.querySelectorAll('#msdModuleDate, #msdModuleTime').forEach((m) => {
          m.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
        });
        return;
      }
      applyHomeArrangement();
    });
  });

  // Module 15: YouTube Popup Channel Series (Y1, Y2, ... in public/data/youtube-channels.json)
  initYoutubeChannelsSeries({
    enabled: MSD_YT_CHANNELS_ENABLED,
    jsonUrl: MSD_YT_CHANNELS_JSON_URL,
    proxyUrl: MSD_GMM_PROXY_URL,
    defaultTz: MSD_GMM_SCHEDULE_TZ,
    defaultRefreshMin: MSD_GMM_REFRESH_MIN,
    defaultMaxAgeHours: MSD_GMM_MAX_AGE_HOURS,
    showChInTitle: MSD_YT_SHOW_CH_IN_TITLE,
    showEpisodeWhenWide: MSD_GMM_SHOW_EPISODE_WHEN_WIDE,
    resetSizeOnDismiss: MSD_GMM_RESET_SIZE_ON_DISMISS,
    resumeEnabled: MSD_YT_RESUME_ENABLED,
    resumeRewindSec: MSD_YT_RESUME_REWIND_SEC,
    resumeMinSec: MSD_YT_RESUME_MIN_SEC,
    showThumbTime: MSD_YT_THUMB_TIME_ENABLED,
    thumbTimeSpanGrowth: MSD_YT_THUMB_SPAN_GROWTH,
    fadeDurationMs,
    persistLayout: MSD_SAVE_LAYOUT_STATE,
    channelOverrides: {
      Y1: {
        enabled: MSD_GMM_ENABLED,
        channelId: MSD_GMM_CHANNEL_ID,
        proxyUrl: MSD_GMM_PROXY_URL,
        tz: MSD_GMM_SCHEDULE_TZ,
        releaseHourLocal: MSD_GMM_RELEASE_HOUR_LOCAL,
        maxAgeHours: MSD_GMM_MAX_AGE_HOURS,
        refreshMin: MSD_GMM_REFRESH_MIN,
        title: MSD_GMM_TITLE_TEXT,
        showEpisodeWhenWide: MSD_GMM_SHOW_EPISODE_WHEN_WIDE,
        resetSizeOnDismiss: MSD_GMM_RESET_SIZE_ON_DISMISS,
        testMode: MSD_GMM_TEST_MODE,
        demoShortcutKey: 'g'
      },
      Y2: {
        enabled: MSD_FLAAWSOME_ENABLED,
        channelId: MSD_FLAAWSOME_CHANNEL_ID,
        proxyUrl: MSD_FLAAWSOME_PROXY_URL,
        tz: MSD_FLAAWSOME_SCHEDULE_TZ,
        releaseHourLocal: null,
        maxAgeHours: MSD_FLAAWSOME_MAX_AGE_HOURS,
        refreshMin: MSD_FLAAWSOME_REFRESH_MIN,
        peakRefreshMin: MSD_FLAAWSOME_PEAK_REFRESH_MIN,
        peakStartHour: MSD_FLAAWSOME_PEAK_START_HOUR,
        peakEndHour: MSD_FLAAWSOME_PEAK_END_HOUR,
        peakWeekdaysOnly: MSD_FLAAWSOME_PEAK_WEEKDAYS_ONLY,
        title: MSD_FLAAWSOME_TITLE_TEXT,
        showEpisodeWhenWide: MSD_FLAAWSOME_SHOW_EPISODE_WHEN_WIDE,
        resetSizeOnDismiss: MSD_FLAAWSOME_RESET_SIZE_ON_DISMISS,
        testMode: MSD_FLAAWSOME_TEST_MODE,
        demoShortcutKey: 'f'
      },
      Y3: {
        enabled: MSD_SABINE_ENABLED,
        channelId: MSD_SABINE_CHANNEL_ID,
        proxyUrl: MSD_SABINE_PROXY_URL,
        tz: MSD_SABINE_SCHEDULE_TZ,
        releaseHourLocal: null,
        maxAgeHours: MSD_SABINE_MAX_AGE_HOURS,
        refreshMin: MSD_SABINE_REFRESH_MIN,
        peakRefreshMin: MSD_SABINE_PEAK_REFRESH_MIN,
        peakStartHour: MSD_SABINE_PEAK_START_HOUR,
        peakEndHour: MSD_SABINE_PEAK_END_HOUR,
        peakWeekdaysOnly: MSD_SABINE_PEAK_WEEKDAYS_ONLY,
        title: MSD_SABINE_TITLE_TEXT,
        showEpisodeWhenWide: MSD_SABINE_SHOW_EPISODE_WHEN_WIDE,
        resetSizeOnDismiss: MSD_SABINE_RESET_SIZE_ON_DISMISS,
        testMode: MSD_SABINE_TEST_MODE,
        demoShortcutKey: 's'
      },
      Y4: {
        enabled: MSD_DAVE_CULLEN_ENABLED,
        channelId: MSD_DAVE_CULLEN_CHANNEL_ID,
        proxyUrl: MSD_DAVE_CULLEN_PROXY_URL,
        tz: MSD_DAVE_CULLEN_SCHEDULE_TZ,
        releaseHourLocal: null,
        maxAgeHours: MSD_DAVE_CULLEN_MAX_AGE_HOURS,
        refreshMin: MSD_DAVE_CULLEN_REFRESH_MIN,
        title: MSD_DAVE_CULLEN_TITLE_TEXT,
        showEpisodeWhenWide: MSD_DAVE_CULLEN_SHOW_EPISODE_WHEN_WIDE,
        resetSizeOnDismiss: MSD_DAVE_CULLEN_RESET_SIZE_ON_DISMISS,
        testMode: MSD_DAVE_CULLEN_TEST_MODE,
        demoShortcutKey: 'd'
      }
    },
    onRegisterExpandableCell: registerExpandableCell,
    onCycleCellSize: (cellId, opts) => cycleExpandableCellSize(cellId, opts),
    onResetCellSize: (cellId) => setCameraExpandMode(cellId, 1),
    onLayoutChange: () => requestAnimationFrame(packMsdDesktopGrid)
  }).then((ytSeries) => {
    if (typeof window !== 'undefined') {
      window.msdYtChannels = ytSeries;
      window.msdGmm = ytSeries.byCh.Y1;
      window.msdFlaawsome = ytSeries.byCh.Y2;
      window.msdSabine = ytSeries.byCh.Y3;
      window.msdDaveCullen = ytSeries.byCh.Y4;
      window.toggleYtDemo = (ch = 'Y1', force) => ytSeries?.toggleDemo?.(ch, force);
    }
  });

  // Rule #10: Universal 3-Level Line-Minimizing Cell Title Display System
  //   Level 1 (Normal default): ALL CAPS + wide default kerning (--msd-cell-title-kerning)
  //   Level 2 (Closer kerning, .is-fit-s1): ALL CAPS + closer fit kerning (--msd-cell-title-fit-kerning) — used ONLY IF it results in fewer lines
  //   Level 3 (Extreme Level, .is-fit-s1.is-fit-s2): Closer kerning + Upper/Lower Title Case (u/lc) — used ONLY IF it results in fewer lines
  const toTitleCaseText = (str) => {
    const minor = new Set(['of', 'the', 'and', 'in', 'on', 'at', 'to', 'for', 'a', 'an', 'vs', 'vs.', 'by', 'or', 'nor']);
    const keepUpper = new Set([
      'am', 'pm', 'tc', 'nyc', 'amc', 'nola', 'lv', 'fl', 'mi', 'ca', 'nv', 'ok', 'ny', 'tx', 'uk', 'us', 'usa',
      'mph', 'dc', 'sf', 'tv', 'ufo', 'fbi', 'cia', '3d', 'ii', 'iii', 'iv', 'vi', 'vii', 'viii', 'ix',
      'cdt', 'cst', 'edt', 'est', 'pdt', 'pst', 'mdt', 'mst', 'utc', 'gmt', 'dst', 'uv', 'hd', '4k'
    ]);
    const tokens = String(str || '').toLowerCase().split(/([ \t\r\n\u00A0]+)/);
    let forceCapNext = true;

    const capSegment = (seg, isMajorWord) => {
      if (!seg) return seg;
      const clockMatch = seg.match(/^(\d{1,2}(?::\d{2})?)(am|pm)([^a-z]*)$/i);
      if (clockMatch) {
        return `${clockMatch[1]}${clockMatch[2].toUpperCase()}${clockMatch[3]}`;
      }
      const stripped = seg.replace(/[^a-z0-9.]/g, '');
      if (keepUpper.has(stripped)) {
        return seg.toUpperCase();
      }
      if (!isMajorWord && minor.has(stripped)) {
        return seg;
      }
      return seg.replace(/^([^a-z]*)([a-z])/, (_, pre, ch) => pre + ch.toUpperCase());
    };

    return tokens
      .map((tok) => {
        if (!tok) return tok;
        if (/^[ \t\r\n\u00A0]+$/.test(tok)) {
          if (tok.includes('\n')) forceCapNext = true;
          return tok;
        }
        if (tok === '·' || tok === '—' || tok === '–' || tok === '-' || tok === '/') {
          forceCapNext = true;
          return tok;
        }
        const isStart = forceCapNext;
        const parts = tok.split('-');
        const formatted = parts
          .map((part, pIdx) => capSegment(part, isStart || pIdx > 0))
          .join('-');
        forceCapNext = /[:?!·—–/]$/.test(tok);
        return formatted;
      })
      .join('');
  };

  let isFittingTitleDom = false;
  const titleMeasureRange = typeof document !== 'undefined' && document.createRange ? document.createRange() : null;
  const observedTitleCells = new WeakSet();
  const observedTitleNodes = new WeakSet();
  const isTransientTitleClone = (el) =>
    Boolean(
      el &&
      (el.classList.contains('msd-comic-title-incoming') ||
        el.classList.contains('msd-movie-title-incoming'))
    );

  const titleFitResizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            const cell = entry.target;
            const w = Math.round(cell.getBoundingClientRect().width);
            if (w <= 0 || String(w) === cell.dataset.lastTitleFitW) continue;
            cell.dataset.lastTitleFitW = String(w);
            cell.querySelectorAll('.msd-cell-title').forEach((titleEl) => {
              if (isTransientTitleClone(titleEl)) return;
              const ml = parseInt(titleEl.dataset.fitMaxLines || '1', 10) || 1;
              fitCellTitleEscalation(titleEl, {
                maxLines: ml,
                rawText: titleEl.dataset.rawTitle ?? titleEl.textContent,
                fullText: titleEl.dataset.fullTitle || null,
                multiLineText: titleEl.dataset.multiLineTitle || null
              });
            });
          }
        })
      : null;

  const titleTextMutationObserver =
    typeof MutationObserver === 'function'
      ? new MutationObserver((mutations) => {
          if (isFittingTitleDom) return;
          const touched = new Set();
          for (const m of mutations) {
            const el = m.target?.nodeType === 1 ? m.target : m.target?.parentElement;
            const titleEl = el?.closest?.('.msd-cell-title');
            if (titleEl && !isTransientTitleClone(titleEl)) touched.add(titleEl);
          }
          touched.forEach((titleEl) => {
            const freshText = (titleEl.textContent || '').trim();
            const lostNobrSpan =
              titleEl.dataset.hadNobrSpan === '1' && !titleEl.querySelector('.msd-title-nobr');
            if (!freshText || (freshText === titleEl.dataset.lastFittedText && !lostNobrSpan)) return;
            const ml = parseInt(titleEl.dataset.fitMaxLines || '1', 10) || 1;
            fitCellTitleEscalation(titleEl, {
              maxLines: ml,
              rawText: titleEl.dataset.rawTitle && freshText === titleEl.dataset.lastFittedText
                ? titleEl.dataset.rawTitle
                : freshText,
              fullText: freshText === titleEl.dataset.lastFittedText ? (titleEl.dataset.fullTitle || null) : '',
              multiLineText: freshText === titleEl.dataset.lastFittedText ? (titleEl.dataset.multiLineTitle || null) : ''
            });
          });
        })
      : null;

  const fitCellTitleEscalation = (
    el,
    { maxLines = 1, rawText = null, fullText = null, multiLineText = null } = {}
  ) => {
    if (!el) return;
    const baseText = rawText !== null ? String(rawText) : (el.dataset.rawTitle || el.textContent || '');
    const completeText =
      fullText !== null
        ? String(fullText)
        : el.dataset.fullTitle
          ? String(el.dataset.fullTitle)
          : '';
    const altMultiLineText =
      multiLineText !== null
        ? String(multiLineText)
        : el.dataset.multiLineTitle
          ? String(el.dataset.multiLineTitle)
          : '';

    el.dataset.rawTitle = baseText;
    if (completeText) {
      el.dataset.fullTitle = completeText;
    } else if (fullText === '') {
      delete el.dataset.fullTitle;
    }
    if (altMultiLineText) {
      el.dataset.multiLineTitle = altMultiLineText;
    } else if (multiLineText === '') {
      delete el.dataset.multiLineTitle;
    }
    el.dataset.fitMaxLines = String(maxLines);

    const isClone = isTransientTitleClone(el);
    const parentCell = el.closest('.msd-cell') || el.parentElement;
    if (!isClone && titleFitResizeObserver && parentCell && !observedTitleCells.has(parentCell)) {
      observedTitleCells.add(parentCell);
      const initCellW = Math.round(parentCell.getBoundingClientRect().width);
      if (initCellW > 0) {
        parentCell.dataset.lastTitleFitW = String(initCellW);
      }
      titleFitResizeObserver.observe(parentCell);
    }
    if (!isClone && titleTextMutationObserver && !observedTitleNodes.has(el)) {
      observedTitleNodes.add(el);
      titleTextMutationObserver.observe(el, { childList: true, characterData: true, subtree: true });
    }

    const getLevelFormattedText = (level, text) =>
      level === 3 ? toTitleCaseText(text) : text;

    const applyDisplayLevel = (level, text) => {
      el.classList.remove('is-fit-s1', 'is-fit-s2', 'is-fit-s3', 'is-fit-ellipsis');
      el.dataset.hadNobrSpan = '0';
      const formatted = getLevelFormattedText(level, text);
      if (level === 2) {
        el.classList.add('is-fit-s1');
      } else if (level === 3) {
        el.classList.add('is-fit-s1', 'is-fit-s2');
      }
      el.textContent = formatted;
      return formatted;
    };

    // Parse all word-connecting dashes/hyphens (-, –, —) so we can wrap left+dash+right in
    // <span class="msd-title-nobr"> whenever doing so does NOT increase the rendered line count.
    const parseDashStructure = (str) => {
      const tokens = [];
      let totalDashes = 0;
      const unspacedOrder = [];
      const spacedOrder = [];
      const lineParts = String(str || '').split(/(\n)/);
      const compoundRe = /([^\s\-–—]+(?:[ \t]*[-–—][ \t]*[^\s\-–—]+)+)/g;
      const sepSplitRe = /([ \t]*[-–—][ \t]*)/;

      for (const lp of lineParts) {
        if (!lp) continue;
        if (lp === '\n') {
          tokens.push({ type: 'text', value: '\n' });
          continue;
        }
        let lastIdx = 0;
        compoundRe.lastIndex = 0;
        let m;
        while ((m = compoundRe.exec(lp)) !== null) {
          if (m.index > lastIdx) {
            tokens.push({ type: 'text', value: lp.slice(lastIdx, m.index) });
          }
          const pieces = m[0].split(sepSplitRe);
          const words = [];
          const seps = [];
          const dashIds = [];
          for (let i = 0; i < pieces.length; i++) {
            if (i % 2 === 0) {
              words.push(pieces[i]);
            } else {
              const sep = pieces[i];
              const dId = totalDashes++;
              seps.push(sep);
              dashIds.push(dId);
              if (/\s/.test(sep)) spacedOrder.push(dId);
              else unspacedOrder.push(dId);
            }
          }
          tokens.push({ type: 'compound', words, seps, dashIds });
          lastIdx = m.index + m[0].length;
        }
        if (lastIdx < lp.length) {
          tokens.push({ type: 'text', value: lp.slice(lastIdx) });
        }
      }

      return {
        tokens,
        totalDashes,
        dashOrder: [...unspacedOrder, ...spacedOrder]
      };
    };

    const renderDashLockedDom = (structure, lockedSet) => {
      const frag = document.createDocumentFragment();
      let hasSpan = false;

      for (const tok of structure.tokens) {
        if (tok.type === 'text') {
          frag.appendChild(document.createTextNode(tok.value));
          continue;
        }
        let curText = tok.words[0];
        let curHasLock = false;
        for (let k = 0; k < tok.seps.length; k++) {
          if (lockedSet.has(tok.dashIds[k])) {
            curText += tok.seps[k] + tok.words[k + 1];
            curHasLock = true;
          } else {
            if (curHasLock) {
              const sp = document.createElement('span');
              sp.className = 'msd-title-nobr';
              sp.textContent = curText;
              frag.appendChild(sp);
              hasSpan = true;
            } else {
              frag.appendChild(document.createTextNode(curText));
            }
            frag.appendChild(document.createTextNode(tok.seps[k]));
            curText = tok.words[k + 1];
            curHasLock = false;
          }
        }
        if (curHasLock) {
          const sp = document.createElement('span');
          sp.className = 'msd-title-nobr';
          sp.textContent = curText;
          frag.appendChild(sp);
          hasSpan = true;
        } else if (curText) {
          frag.appendChild(document.createTextNode(curText));
        }
      }

      el.replaceChildren(frag);
      el.dataset.hadNobrSpan = hasSpan ? '1' : '0';
    };

    // Exact line-count & line-width probe using DOM Range client rects under natural word wrapping:
    // measures how many visual lines the text actually needs at the active level (1, 2, or 3).
    const measureLineMetrics = () => {
      const prevWhiteSpace   = el.style.whiteSpace;
      const prevDisplay      = el.style.display;
      const prevClamp        = el.style.webkitLineClamp;
      const prevOverflow     = el.style.overflow;
      const prevTextOverflow = el.style.textOverflow;
      const prevOverflowWrap = el.style.overflowWrap;
      const prevWordBreak    = el.style.wordBreak;

      el.style.whiteSpace      = 'pre-line';
      el.style.display         = 'block';
      el.style.webkitLineClamp = 'unset';
      el.style.overflow        = 'visible';
      el.style.textOverflow    = 'clip';
      el.style.overflowWrap    = 'normal';
      el.style.wordBreak       = 'normal';

      let rawLines = 1;
      let effectiveLines = 1;
      let overflowPx = 0;

      try {
        const availW = el.getBoundingClientRect().width;
        if (availW <= 0) {
          return { measured: false, rawLines: 1, effectiveLines: 1, overflowPx: 0 };
        }
        const cs = getComputedStyle(el);
        const fontSize = parseFloat(cs.fontSize) || 14;
        const rowMergeTol = Math.max(4, fontSize * 0.45);

        let rects = [];
        if (titleMeasureRange) {
          titleMeasureRange.selectNodeContents(el);
          rects = Array.from(titleMeasureRange.getClientRects()).filter(
            (r) => r.width > 0.5 && r.height > 0.5
          );
        }

        if (rects.length > 0) {
          rects.sort((a, b) => a.top - b.top);
          const rows = [];
          for (const r of rects) {
            const midY = (r.top + r.bottom) * 0.5;
            const match = rows.find((row) => Math.abs(row.midY - midY) <= rowMergeTol);
            if (match) {
              match.left = Math.min(match.left, r.left);
              match.right = Math.max(match.right, r.right);
            } else {
              rows.push({ midY, left: r.left, right: r.right });
            }
          }
          rawLines = Math.max(1, rows.length);
          const maxRowW = rows.reduce((m, row) => Math.max(m, row.right - row.left), 0);
          overflowPx = Math.max(0, maxRowW - availW - 1.25);
        } else {
          const lineH = parseFloat(cs.lineHeight) || fontSize * 1.35;
          rawLines = Math.max(1, Math.round(el.scrollHeight / Math.max(1, lineH)));
          overflowPx = Math.max(0, el.scrollWidth - availW - 1.5);
        }

        effectiveLines =
          overflowPx > 0
            ? rawLines + Math.max(1, Math.ceil(overflowPx / Math.max(1, availW)))
            : rawLines;
      } finally {
        el.style.whiteSpace      = prevWhiteSpace;
        el.style.display         = prevDisplay;
        el.style.webkitLineClamp = prevClamp;
        el.style.overflow        = prevOverflow;
        el.style.textOverflow    = prevTextOverflow;
        el.style.overflowWrap    = prevOverflowWrap;
        el.style.wordBreak       = prevWordBreak;
      }

      return { measured: true, rawLines, effectiveLines, overflowPx };
    };

    const pickBestThreeLevelFit = (text) => {
      // Level 1: Normal default (ALL CAPS + wide default kerning)
      applyDisplayLevel(1, text);
      const m1 = measureLineMetrics();
      if (!m1.measured) {
        return { measured: false, level: 1, ...m1 };
      }

      let bestLevel = 1;
      let best = m1;

      if (best.effectiveLines > 1) {
        // Level 2: Closer kerning (ALL CAPS) — choose ONLY IF it yields fewer lines
        applyDisplayLevel(2, text);
        const m2 = measureLineMetrics();
        if (
          m2.effectiveLines < best.effectiveLines ||
          (m2.rawLines < best.rawLines && m2.overflowPx <= best.overflowPx)
        ) {
          bestLevel = 2;
          best = m2;
        }

        if (best.effectiveLines > 1) {
          // Level 3: Extreme Level (Closer kerning + u/lc) — choose if it yields fewer lines,
          // OR if the title still overflows maxLines (u/lc fits more text before truncation)
          applyDisplayLevel(3, text);
          const m3 = measureLineMetrics();
          const reducesLines =
            m3.effectiveLines < best.effectiveLines ||
            (m3.rawLines < best.rawLines && m3.overflowPx <= best.overflowPx);
          const helpsOverflow =
            best.effectiveLines > maxLines &&
            m3.effectiveLines <= best.effectiveLines &&
            m3.rawLines <= best.rawLines &&
            m3.overflowPx <= best.overflowPx + 0.5;
          if (reducesLines || helpsOverflow) {
            bestLevel = 3;
            best = m3;
          }
        }
      }

      const finalFormatted = applyDisplayLevel(bestLevel, text);

      // No-Break-After-Dash Rule: when a title wraps onto 2+ lines and contains dashes/hyphens,
      // keep the words on both sides of each hyphen/dash together on the same line whenever doing
      // so does NOT increase the rendered line count!
      if (best.measured && best.rawLines > 1 && /[-–—]/.test(finalFormatted)) {
        const structure = parseDashStructure(finalFormatted);
        if (structure.totalDashes > 0) {
          const doesNotIncreaseLineCount = (m) =>
            m.measured &&
            m.effectiveLines <= best.effectiveLines &&
            m.rawLines <= best.rawLines &&
            m.overflowPx <= Math.max(0, best.overflowPx) + 0.5;

          const allSet = new Set(structure.dashOrder);
          renderDashLockedDom(structure, allSet);
          const mAll = measureLineMetrics();
          if (doesNotIncreaseLineCount(mAll)) {
            best = mAll;
          } else if (structure.totalDashes === 1) {
            applyDisplayLevel(bestLevel, text);
          } else {
            const keptSet = new Set();
            let bestLockedMetrics = best;
            for (const dId of structure.dashOrder) {
              const trySet = new Set(keptSet);
              trySet.add(dId);
              renderDashLockedDom(structure, trySet);
              const mTry = measureLineMetrics();
              if (doesNotIncreaseLineCount(mTry)) {
                keptSet.add(dId);
                bestLockedMetrics = mTry;
              }
            }
            if (keptSet.size > 0) {
              renderDashLockedDom(structure, keptSet);
              best = bestLockedMetrics;
            } else {
              applyDisplayLevel(bestLevel, text);
            }
          }
        }
      }

      return { measured: true, level: bestLevel, ...best };
    };

    isFittingTitleDom = true;
    let didMeasure = false;
    try {
      // 1) Full vs. Short Title Promotion: when fullText exists (e.g. "CLEARWATER BEACH, FL · 6:23 PM"),
      //    use fullText whenever it fits cleanly within maxLines at Level 1, 2, or 3!
      if (completeText && completeText !== baseText) {
        const fullRes = pickBestThreeLevelFit(completeText);
        if (!fullRes.measured) return;
        didMeasure = true;
        if (fullRes.effectiveLines <= maxLines) {
          return;
        }
      }

      // 2) Fit baseText across Level 1 -> Level 2 -> Level 3, minimizing line count
      let res = pickBestThreeLevelFit(baseText);
      if (!res.measured) return;
      didMeasure = true;

      // 3) Clean Multi-Line Phrase Break (e.g. Comic Cover "TITLE #N\nMAY 1977" or Weather Banner "UNTIL 11:45PM\nWEDNESDAY"):
      //    If single-line "TITLE #N · MAY 1977" fit on 1 line at Level 1, 2, or 3, keep that 1-line display!
      //    Only when 2+ lines are genuinely needed on a multi-line cell, switch to altMultiLineText so lines break cleanly without a dangling "·".
      if (maxLines > 1 && res.effectiveLines > 1 && altMultiLineText && altMultiLineText !== baseText) {
        res = pickBestThreeLevelFit(altMultiLineText);
      }

      // 4) Emergency safety net on single-line cells only if still overflowing after all 3 levels
      if (maxLines <= 1 && res.effectiveLines > 1) {
        el.classList.add('is-fit-ellipsis');
      }
    } finally {
      if (didMeasure) {
        el.dataset.lastFittedText = (el.textContent || '').trim();
      } else {
        delete el.dataset.lastFittedText;
      }
      if (titleTextMutationObserver) titleTextMutationObserver.takeRecords();
      isFittingTitleDom = false;
    }
  };

  const refitAllCellTitles = () => {
    document.querySelectorAll('.msd-cell-title').forEach((el) => {
      if (isTransientTitleClone(el)) return;
      const ml = parseInt(el.dataset.fitMaxLines || '1', 10) || 1;
      const raw = el.dataset.rawTitle !== undefined ? el.dataset.rawTitle : (el.textContent || '').trim();
      if (!raw) return;
      fitCellTitleEscalation(el, {
        maxLines: ml,
        rawText: raw,
        fullText: el.dataset.fullTitle || null,
        multiLineText: el.dataset.multiLineTitle || null
      });
    });
  };

  if (typeof window !== 'undefined') {
    window.msdFitCellTitle = fitCellTitleEscalation;
  }

  window.addEventListener('resize', refitAllCellTitles);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refitAllCellTitles).catch(() => {});
  }
  requestAnimationFrame(refitAllCellTitles);

  // Module 13 & 13b: Live Worldwide Street Cam + World Controller Cell (Default 2x2, Sound, History, Weighted Random)
  const initNatureCamCell = async () => {
    const cellEl       = document.getElementById('msdCellNature');
    const ctrlCellEl   = document.getElementById('msdCellNatureCtrl');
    const moduleEl     = cellEl?.querySelector('.msd-module');
    const frameEl      = document.getElementById('msdNatureFrame');
    const titleEl      = document.getElementById('msdNatureTitle');
    const heroToggle   = document.getElementById('msdNatureHeroToggle');
    const heroRow      = document.getElementById('msdNatureHeroToggleRow');
    const autoToggle   = document.getElementById('msdNatureAutoToggle');
    const autoRow      = document.getElementById('msdNatureAutoToggleRow');
    const autoLabelEl  = document.getElementById('msdNatureAutoLabel');
    const soundBtn     = document.getElementById('msdNatureSoundBtn');
    const copyBtn      = document.getElementById('msdNatureCopyBtn');
    const snooze24Btn  = document.getElementById('msdNatureSnooze24Btn');
    const prevBtn      = document.getElementById('msdNaturePrevBtn');
    const nextBtn      = document.getElementById('msdNatureNextBtn');
    const timerDotEl   = document.getElementById('msdNatureTimerDot');
    const viewTimerDotEl = document.getElementById('msdWorldViewTimerDot');
    const zoomInBtn    = document.getElementById('msdNatureZoomIn');
    const zoomOutBtn   = document.getElementById('msdNatureZoomOut');
    const resetZoomBtn = document.getElementById('msdNatureResetBtn');

    if (!MSD_NATURE_CAM_ENABLED) {
      if (cellEl) cellEl.style.display = 'none';
      if (ctrlCellEl) ctrlCellEl.style.display = 'none';
      return;
    }
    if (!frameEl) return;

    if (autoLabelEl) {
      const m = Number(MSD_NATURE_CAM_CYCLE_MIN) || 3;
      autoLabelEl.textContent = `${m} MINUTE`;
    }

    const RECENT_KEY    = 'msd_world_cam_recent_v1';
    const VISIBLE_KEY   = 'msd_world_cam_visible_v1';
    const AUTO_KEY      = 'msd_world_cam_auto_v1';
    const TEMP_DOWN_KEY   = 'msd_world_cam_temp_down_v1';
    const BLUE_SCREEN_KEY = 'msd_world_cam_bluescreen_v1';
    const SNOOZE_24_KEY   = 'msd_world_cam_snooze24_v1';
    const SNOOZE_24_MS  = 24 * 60 * 60 * 1000;

    let isWorldVisible = true;
    let isAutoHopOn    = MSD_NATURE_CAM_CYCLE_MIN > 0;
    try {
      if (localStorage.getItem(VISIBLE_KEY) === '0') isWorldVisible = false;
      if (localStorage.getItem(AUTO_KEY) === '0') isAutoHopOn = false;
      if (MSD_SAVE_LAYOUT_STATE) {
        const initLayout = getLayoutPrefs();
        if (initLayout.updatedAt > 0) {
          isWorldVisible = Boolean(initLayout.worldVisible);
          isAutoHopOn = Boolean(initLayout.worldAuto);
        }
      }
    } catch (_) {}
    if (!isWorldVisible && cellEl) {
      cellEl.style.display = 'none';
    }

    let pool = [...MSD_NATURE_CAMS_FALLBACK];
    try {
      const res = await fetch(`${MSD_NATURE_CAM_JSON_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json) && json.length > 0) {
          pool = json.filter((c) => c && c.id && c.title && c.enabled !== false);
        }
      }
    } catch (_) {}

    // Temporary ("for the nonce") cooldown map for YouTube streams showing 'Video unavailable'
    const tempDownUntilMap = new Map();
    try {
      const savedDown = JSON.parse(sessionStorage.getItem(TEMP_DOWN_KEY) || '{}');
      const nowInit = Date.now();
      if (savedDown && typeof savedDown === 'object') {
        Object.entries(savedDown).forEach(([id, exp]) => {
          if (Number(exp) > nowInit) tempDownUntilMap.set(String(id), Number(exp));
        });
      }
    } catch (_) {}

    const persistTempDownMap = () => {
      try {
        const nowMs = Date.now();
        const obj = {};
        tempDownUntilMap.forEach((exp, id) => {
          if (exp > nowMs) obj[id] = exp;
          else tempDownUntilMap.delete(id);
        });
        sessionStorage.setItem(TEMP_DOWN_KEY, JSON.stringify(obj));
      } catch (_) {}
    };

    const isCamTempDown = (camId, nowMs = Date.now()) => {
      if (!camId) return false;
      const exp = tempDownUntilMap.get(String(camId));
      if (!exp) return false;
      if (exp <= nowMs) {
        tempDownUntilMap.delete(String(camId));
        return false;
      }
      return true;
    };

    const markCamTempDown = (camId) => {
      if (!camId) return;
      const cooldownMs = Math.max(1, Number(MSD_WORLD_DOWN_COOLDOWN_MIN) || 30) * 60 * 1000;
      tempDownUntilMap.set(String(camId), Date.now() + cooldownMs);
      persistTempDownMap();
    };

    // Periodic 5-minute blue-screen ("We are experiencing technical difficulties") detector
    // for flagged live cams (e.g. BONDI BAR) via proxied YouTube live thumbnail pixel analysis.
    const blueScreenStateMap = new Map();
    const blueScreenInFlight = new Map();
    try {
      const savedBlue = JSON.parse(sessionStorage.getItem(BLUE_SCREEN_KEY) || '{}');
      if (savedBlue && typeof savedBlue === 'object') {
        Object.entries(savedBlue).forEach(([id, rec]) => {
          if (rec && typeof rec === 'object') {
            blueScreenStateMap.set(String(id), {
              down: Boolean(rec.down),
              checkedAt: Number(rec.checkedAt) || 0,
              blueRatio: Number(rec.blueRatio) || 0
            });
          }
        });
      }
    } catch (_) {}

    const persistBlueScreenMap = () => {
      try {
        const obj = {};
        blueScreenStateMap.forEach((rec, id) => {
          obj[id] = rec;
        });
        sessionStorage.setItem(BLUE_SCREEN_KEY, JSON.stringify(obj));
      } catch (_) {}
    };

    const isCamBlueScreenDown = (camId) => {
      if (!camId) return false;
      return Boolean(blueScreenStateMap.get(String(camId))?.down);
    };

    const analyzeImageForBlueScreen = (img) => {
      try {
        const sw = 48;
        const sh = 36;
        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return { isBlue: false, blueRatio: 0 };
        ctx.drawImage(img, 0, 0, sw, sh);
        const { data } = ctx.getImageData(0, 0, sw, sh);
        // Sample center area (x: 5%..95%, y: 15%..85%) to avoid YouTube 4:3 letterbox bars
        const x0 = Math.floor(sw * 0.05);
        const x1 = Math.ceil(sw * 0.95);
        const y0 = Math.floor(sh * 0.15);
        const y1 = Math.ceil(sh * 0.85);
        let total = 0;
        let blueCount = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const idx = (y * sw + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            total++;
            if (b >= 100 && b > r * 1.65 && b > g * 1.30) {
              blueCount++;
            }
          }
        }
        const blueRatio = total > 0 ? blueCount / total : 0;
        return { isBlue: blueRatio >= 0.60, blueRatio };
      } catch (_) {
        return { isBlue: false, blueRatio: 0 };
      }
    };

    // Persistent 24-hour manual channel snooze ("24" red circle button)
    let snooze24Map = {};
    try {
      const saved = JSON.parse(localStorage.getItem(SNOOZE_24_KEY) || '{}');
      if (saved && typeof saved === 'object') snooze24Map = saved;
    } catch (_) {}

    const persistSnooze24Map = () => {
      try {
        localStorage.setItem(SNOOZE_24_KEY, JSON.stringify(snooze24Map));
      } catch (_) {}
    };

    const isCamSnoozed24 = (camId, nowMs = Date.now()) => {
      if (!camId) return false;
      const rec = snooze24Map[String(camId)];
      if (!rec || !Number.isFinite(rec.until)) return false;
      return rec.until > nowMs;
    };

    const snoozeCam24 = (cam) => {
      if (!cam || !cam.id) return null;
      const id = String(cam.id);
      const prevCount = Number(snooze24Map[id]?.count) || 0;
      const nextCount = prevCount + 1;
      const until = Date.now() + SNOOZE_24_MS;
      snooze24Map[id] = {
        until,
        count: nextCount,
        ch: cam.ch ?? null,
        title: cam.title || id
      };
      persistSnooze24Map();
      console.log(
        `🚫 MSD World Cam Ch ${cam.ch || '?'} (${cam.title} · ${id}) snoozed for 24h (snoozed ${nextCount} time${nextCount === 1 ? '' : 's'} total)`
      );
      return snooze24Map[id];
    };

    // Handy DevTools readout to spot repeat offenders you may want to turn off permanently
    window.msdWorldSnoozed24 = () =>
      Object.entries(snooze24Map).map(([id, rec]) => ({
        id,
        ch: rec.ch,
        title: rec.title,
        snoozeCount: rec.count,
        active: rec.until > Date.now(),
        returnsAt: new Date(rec.until).toLocaleString()
      }));

    let recentIds = [];
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (Array.isArray(saved)) recentIds = saved.map(String);
    } catch (_) {}

    let isSoundOn      = false; // Always starts muted per browser autoplay policy
    let camHistory     = [];
    let historyIdx     = -1;
    let currentCam     = null;
    let autoTimerId    = null;
    let nextWorldSaveCloud = false;

    const sendYtCommand = (func, args = []) => {
      if (!frameEl?.contentWindow) return;
      try {
        frameEl.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func, args }),
          '*'
        );
      } catch (_) {}
    };

    const applySoundStateToIframe = () => {
      if (!currentCam || currentCam.type === 'wetmet') return;
      if (isSoundOn) {
        sendYtCommand('unMute');
        sendYtCommand('setVolume', [45]);
      } else {
        sendYtCommand('mute');
      }
    };

    const syncWorldCtrlUI = () => {
      if (heroToggle) {
        heroToggle.classList.toggle('is-on', isWorldVisible);
        heroToggle.setAttribute('aria-checked', String(isWorldVisible));
      }
      if (autoToggle) {
        autoToggle.classList.toggle('is-on', isAutoHopOn);
        autoToggle.setAttribute('aria-checked', String(isAutoHopOn));
      }
      if (soundBtn) {
        const canAudio = Boolean(isWorldVisible && currentCam && currentCam.type !== 'wetmet');
        soundBtn.disabled = !canAudio;
        soundBtn.classList.toggle('is-sound-on', isSoundOn && canAudio);
        soundBtn.setAttribute('aria-pressed', String(isSoundOn && canAudio));
        soundBtn.title = !canAudio
          ? 'Audio unavailable on silent Tulsa SkyCam'
          : isSoundOn
            ? 'Mute World Channel audio'
            : 'Unmute World Channel audio';
      }
      if (copyBtn) {
        const canCopy = Boolean(isWorldVisible && currentCam && currentCam.type !== 'wetmet');
        copyBtn.disabled = !canCopy;
        copyBtn.title = !canCopy
          ? 'Live frame grab available on YouTube World Channels'
          : `Copy live ${currentCam.title} frame to clipboard (auto-trims black/white bars)`;
      }
      if (snooze24Btn) {
        const canSnooze = Boolean(isWorldVisible && currentCam && currentCam.id);
        snooze24Btn.disabled = !canSnooze;
        snooze24Btn.title = !canSnooze
          ? 'Turn off current channel for 24 hours'
          : `Turn off Ch ${currentCam.ch || '?'} (${currentCam.title}) for 24 hours`;
      }
      if (prevBtn) prevBtn.disabled = !isWorldVisible || historyIdx <= 0;
      if (nextBtn) nextBtn.disabled = !isWorldVisible;
    };

    const worldTimerDot = createSubjectFacingTimerDot({
      dotEl: timerDotEl,
      ctrlCellEl,
      subjectCellEl: cellEl
    });

    const worldViewTimerDot = viewTimerDotEl
      ? createSubjectFacingTimerDot({
          dotEl: viewTimerDotEl,
          ctrlCellEl: cellEl,
          subjectCellEl: cellEl,
          defaultSide: 'bottom'
        })
      : null;

    const stopNatureTimerDot = () => {
      worldTimerDot.stop();
      worldViewTimerDot?.stop();
    };

    const resetTimerDot = () => {
      if (!isWorldVisible || !isAutoHopOn || MSD_NATURE_CAM_CYCLE_MIN <= 0 || camsSleeping) {
        worldTimerDot.stop();
        worldViewTimerDot?.stop();
        return;
      }
      const waitMs = MSD_NATURE_CAM_CYCLE_MIN * 60 * 1000;
      worldTimerDot.start(waitMs);
      worldViewTimerDot?.start(waitMs);
    };

    const scheduleAutoHop = () => {
      if (autoTimerId) {
        clearTimeout(autoTimerId);
        autoTimerId = null;
      }
      resetTimerDot();
      if (!isWorldVisible || !isAutoHopOn || MSD_NATURE_CAM_CYCLE_MIN <= 0 || camsSleeping) return;
      autoTimerId = setTimeout(() => {
        autoTimerId = null;
        if (!camsSleeping && isWorldVisible && isAutoHopOn && document.visibilityState === 'visible') {
          goNextRandomCam();
        }
      }, MSD_NATURE_CAM_CYCLE_MIN * 60 * 1000);
    };

    // NOAA Solar Position helper for "dayOnly": true World Channels:
    // Choosable from (local Sunrise - 60m) through (local Sunset + 60m); unchoosable during deep night!
    const computeSolarAltitudeDeg = (utcMs, latDeg, lonDeg) => {
      const jd  = utcMs / 86400000 + 2440587.5;
      const n   = jd - 2451545.0;
      const rad = Math.PI / 180;
      const L   = ((280.460 + 0.9856474 * n) % 360 + 360) % 360;
      const g   = (((357.528 + 0.9856003 * n) % 360 + 360) % 360) * rad;
      const lam = (((L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360 + 360) % 360) * rad;
      const eps = (23.439 - 0.0000004 * n) * rad;
      const sinDec = Math.max(-1, Math.min(1, Math.sin(eps) * Math.sin(lam)));
      const dec = Math.asin(sinDec);
      const ra  = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
      const gmstDeg = ((280.46061837 + 360.98564736629 * n) % 360 + 360) % 360;
      const lst = (((gmstDeg + lonDeg) % 360 + 360) % 360) * rad;
      const ha  = lst - ra;
      const lat = latDeg * rad;
      const sinAlt = Math.max(
        -1,
        Math.min(1, Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha))
      );
      return Math.asin(sinAlt) / rad;
    };

    const isWorldCamChoosableNow = (cam, nowMs = Date.now()) => {
      if (!cam) return false;
      if (isCamTempDown(cam.id, nowMs)) return false;
      if (isCamBlueScreenDown(cam.id)) return false;
      if (isCamSnoozed24(cam.id, nowMs)) return false;
      if (!cam.dayOnly) return true;
      const lat = Number(cam.lat);
      const lon = Number(cam.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return true;
      const bufMin = Math.max(0, Number(MSD_WORLD_DAY_ONLY_BUFFER_MIN) || 60);
      // Sample [-B, -0.5B, 0, +0.5B, +B]: true iff current time is within [Sunrise - B, Sunset + B]
      // (-0.833° is standard astronomical sunrise/sunset accounting for solar disc + refraction)
      const offsetsMin = [-bufMin, -bufMin * 0.5, 0, bufMin * 0.5, bufMin];
      for (const off of offsetsMin) {
        if (computeSolarAltitudeDeg(nowMs + off * 60000, lat, lon) >= -0.833) {
          return true;
        }
      }
      return false;
    };

    const pickRandomCam = () => {
      const nowMs = Date.now();
      const dayFiltered = pool.filter((c) => isWorldCamChoosableNow(c, nowMs));
      const activePool = dayFiltered.length > 0 ? dayFiltered : pool;
      const windowSize = Math.min(MSD_NATURE_CAM_NO_DUP_WINDOW, Math.max(1, activePool.length - 1));
      const blocked = new Set(recentIds.slice(-windowSize));
      let eligible = activePool.filter((c) => !blocked.has(c.id));
      if (eligible.length === 0) {
        recentIds = recentIds.slice(-1);
        eligible = activePool.filter((c) => !recentIds.includes(c.id));
        if (eligible.length === 0) eligible = activePool;
      }
      // Weighted random draw (supports optional "weight": 2 / 4 / 8 in world-cams.json)
      const totalWeight = eligible.reduce((sum, c) => sum + Math.max(0.1, Number(c.weight) || 1), 0);
      let roll = Math.random() * totalWeight;
      let chosen = eligible[eligible.length - 1];
      for (const c of eligible) {
        roll -= Math.max(0.1, Number(c.weight) || 1);
        if (roll <= 0) {
          chosen = c;
          break;
        }
      }
      recentIds.push(chosen.id);
      if (recentIds.length > pool.length) recentIds = recentIds.slice(-pool.length);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds)); } catch (_) {}
      return chosen;
    };

    const formatCamLocalTime = (tz, compact = false) => {
      if (!tz) return '';
      try {
        const now = new Date();
        if (compact) {
          return new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: 'numeric',
            hour12: true
          })
            .format(now)
            .replace(/\s+/g, '')
            .toUpperCase();
        }
        return new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        })
          .format(now)
          .toUpperCase();
      } catch (_) {
        return '';
      }
    };

    // ── Sun-Style Zoom (+ / −) & Drag-to-Pan Controls for World Video (Per-Channel Persistent) ──
    let natureZoomStep = 0;
    let naturePanXPct = 0;
    let naturePanYPct = 0;
    let hasUserAdjustedCurrentCam = false;
    let isNaturePointerDown = false;
    let didNatureDrag = false;
    let suppressNextNatureClick = false;
    let naturePointerId = null;
    let natureDragStartX = 0;
    let natureDragStartY = 0;
    let natureDragStartPanX = 0;
    let natureDragStartPanY = 0;

    const getNatureUserZoom = (step = natureZoomStep) =>
      1 + step * (MSD_NATURE_ZOOM_STEP_PERCENT / 100);

    const clampNaturePan = (nextXPct, nextYPct, step = natureZoomStep) => {
      if (step <= 0 || !moduleEl) return { x: 0, y: 0 };
      const scale = getNatureUserZoom(step);
      const maxPct = ((scale - 1) / (2 * scale)) * 100 * 1.15;
      return {
        x: Math.max(-maxPct, Math.min(maxPct, nextXPct)),
        y: Math.max(-maxPct, Math.min(maxPct, nextYPct))
      };
    };

    const applyNatureZoomAndPan = () => {
      const userScale = getNatureUserZoom(natureZoomStep);
      const clamped = clampNaturePan(naturePanXPct, naturePanYPct, natureZoomStep);
      naturePanXPct = clamped.x;
      naturePanYPct = clamped.y;

      frameEl.style.setProperty('--msd-nature-user-zoom', String(userScale));
      frameEl.style.setProperty('--msd-nature-pan-x', `${naturePanXPct.toFixed(3)}%`);
      frameEl.style.setProperty('--msd-nature-pan-y', `${naturePanYPct.toFixed(3)}%`);

      if (moduleEl) {
        moduleEl.classList.toggle('is-zoomed', natureZoomStep > 0);
      }
      if (zoomOutBtn) zoomOutBtn.disabled = natureZoomStep <= 0;
      if (zoomInBtn) zoomInBtn.disabled = natureZoomStep >= MSD_NATURE_ZOOM_MAX_STEPS;
      if (resetZoomBtn) resetZoomBtn.disabled = natureZoomStep <= 0;
      renderCurrentCamTitle();
    };

    const persistCurrentCamMagPan = () => {
      if (!currentCam?.id) return;
      saveWorldViewPref(currentCam.id, {
        step: natureZoomStep,
        panX: naturePanXPct,
        panY: naturePanYPct
      });
    };

    const restoreCamMagPan = (camId) => {
      const saved = getWorldViewPref(camId);
      natureZoomStep = Math.min(MSD_NATURE_ZOOM_MAX_STEPS, Math.max(0, saved.step || 0));
      naturePanXPct = natureZoomStep > 0 ? (saved.panX || 0) : 0;
      naturePanYPct = natureZoomStep > 0 ? (saved.panY || 0) : 0;
      applyNatureZoomAndPan();
    };

    const resetNatureZoom = () => {
      if (natureZoomStep === 0 && naturePanXPct === 0 && naturePanYPct === 0) return;
      hasUserAdjustedCurrentCam = true;
      natureZoomStep = 0;
      naturePanXPct = 0;
      naturePanYPct = 0;
      applyNatureZoomAndPan();
      persistCurrentCamMagPan();
    };

    // ── Live Local City Temperature Cache for All 55 World Video Channels (Open-Meteo, 0 OW Quota) ──
    const WORLD_TEMP_STORAGE_KEY = 'msd_world_cam_temps_v1';
    const worldCamTempCache = new Map(); // camId -> { temp: number, ts: number }
    const worldTempInFlight = new Set();

    try {
      const savedTemps = JSON.parse(localStorage.getItem(WORLD_TEMP_STORAGE_KEY) || '{}');
      const maxAgeMs = Math.max(1, Number(MSD_WORLD_TEMP_CACHE_MIN) || 15) * 60000;
      const nowMs = Date.now();
      if (savedTemps && typeof savedTemps === 'object') {
        Object.entries(savedTemps).forEach(([cid, entry]) => {
          if (entry && typeof entry.temp === 'number' && Number.isFinite(entry.temp) && nowMs - (entry.ts || 0) < maxAgeMs) {
            worldCamTempCache.set(cid, { temp: Math.round(entry.temp), ts: entry.ts });
          }
        });
      }
    } catch (_) {}

    const persistWorldTempCache = () => {
      try {
        const plain = {};
        worldCamTempCache.forEach((val, key) => {
          plain[key] = val;
        });
        localStorage.setItem(WORLD_TEMP_STORAGE_KEY, JSON.stringify(plain));
      } catch (_) {}
    };

    const getCachedWorldCamTemp = (cam) => {
      if (!MSD_WORLD_TEMP_ENABLED || !cam?.id) return null;
      const hit = worldCamTempCache.get(cam.id);
      if (!hit || typeof hit.temp !== 'number') return null;
      const maxAgeMs = Math.max(1, Number(MSD_WORLD_TEMP_CACHE_MIN) || 15) * 60000;
      if (Date.now() - hit.ts > maxAgeMs) return null;
      return hit.temp;
    };

    const ensureWorldCamTemp = async (cam) => {
      if (!MSD_WORLD_TEMP_ENABLED || !cam?.id) return;
      if (getCachedWorldCamTemp(cam) !== null) return;
      const lat = Number(cam.lat);
      const lon = Number(cam.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      if (worldTempInFlight.has(cam.id)) return;

      worldTempInFlight.add(cam.id);
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
          `&current=temperature_2m&temperature_unit=fahrenheit&_t=${Date.now()}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        const rawTemp = json?.current?.temperature_2m;
        if (typeof rawTemp !== 'number' || !Number.isFinite(rawTemp)) return;
        const rounded = Math.round(rawTemp);
        worldCamTempCache.set(cam.id, { temp: rounded, ts: Date.now() });
        persistWorldTempCache();
        if (currentCam?.id === cam.id) {
          renderCurrentCamTitle();
        }
      } catch (_) {
        // Silent fallback: title renders cleanly without degrees if offline
      } finally {
        worldTempInFlight.delete(cam.id);
      }
    };

    const renderCurrentCamTitle = () => {
      if (!titleEl || !currentCam) return;
      const fullClock  = formatCamLocalTime(currentCam.tz, false);
      const shortClock = formatCamLocalTime(currentCam.tz, true);
      const baseShort  = shortClock ? `${currentCam.title} · ${shortClock}` : currentCam.title;
      const baseFull   = currentCam.fullTitle || currentCam.title;
      const baseFullClock = fullClock ? `${baseFull} · ${fullClock}` : baseFull;

      const camTemp = getCachedWorldCamTemp(currentCam);
      const tempSuffix = typeof camTemp === 'number' ? `${MSD_WORLD_TEMP_SEP}${camTemp}°` : '';

      if (natureZoomStep > 0) {
        const pct = Math.round(getNatureUserZoom(natureZoomStep) * 100);
        const shortLabel = `${baseShort} · ${pct}%${tempSuffix}`;
        const fullLabel  = `${baseFullClock} · ${pct}%${tempSuffix}`;
        titleEl.classList.add('is-resettable');
        titleEl.style.cursor = 'pointer';
        titleEl.title = 'Click to reset World Video zoom to 100%';
        fitCellTitleEscalation(titleEl, {
          maxLines: 1,
          rawText: shortLabel,
          fullText: fullLabel
        });
        return;
      }

      const shortWithTemp = `${baseShort}${tempSuffix}`;
      const fullWithTemp  = `${baseFullClock}${tempSuffix}`;

      titleEl.classList.remove('is-resettable');
      titleEl.style.cursor = 'pointer';
      titleEl.title = `${fullWithTemp} — Click title for another random world street cam`;
      fitCellTitleEscalation(titleEl, {
        maxLines: 1,
        rawText: shortWithTemp,
        fullText: fullWithTemp
      });
    };

    let currentLoadSeq       = 0;
    let revealFallbackTimer  = null;
    let playWatchdogTimer    = null;
    let receivedYtTelemetry  = false;
    let hasConfirmedPlayable = false;
    let consecutiveAutoSkips = 0;

    const clearCamHealthTimers = () => {
      if (revealFallbackTimer) {
        clearTimeout(revealFallbackTimer);
        revealFallbackTimer = null;
      }
      if (playWatchdogTimer) {
        clearTimeout(playWatchdogTimer);
        playWatchdogTimer = null;
      }
    };

    const revealCurrentFrame = (seq = currentLoadSeq) => {
      if (seq !== currentLoadSeq || camsSleeping || !isWorldVisible) return;
      if (revealFallbackTimer) {
        clearTimeout(revealFallbackTimer);
        revealFallbackTimer = null;
      }
      requestAnimationFrame(() => {
        if (seq === currentLoadSeq && !camsSleeping && isWorldVisible) {
          frameEl.classList.add('is-loaded');
          setTimeout(() => moduleEl?.style.removeProperty('--msd-freeze-img'), 2000);
        }
      });
    };

    const skipUnavailableCurrentCam = (reason = 'unavailable', seq = currentLoadSeq) => {
      if (seq !== currentLoadSeq || !currentCam || camsSleeping || !isWorldVisible) return;
      const badCam = currentCam;
      clearCamHealthTimers();
      markCamTempDown(badCam.id);
      console.warn(
        `⏭️ MSD World Cam Ch ${badCam.ch || '?'} (${badCam.title} · ${badCam.id}) temporarily down (${reason}) — skipping for ${MSD_WORLD_DOWN_COOLDOWN_MIN}m`
      );
      if (historyIdx >= 0 && camHistory[historyIdx]?.id === badCam.id) {
        camHistory.splice(historyIdx, 1);
        historyIdx = camHistory.length - 1;
      }
      if (++consecutiveAutoSkips <= Math.min(10, Math.max(3, pool.length - 1))) {
        loadCam(pickRandomCam(), { pushHistory: true });
      } else {
        // Offline / captive-portal safety guard: stop spinning and reveal whatever is loaded
        consecutiveAutoSkips = 0;
        revealCurrentFrame(currentLoadSeq);
      }
    };

    const loadCam = (cam, { pushHistory = false } = {}) => {
      if (!cam) return;
      const mySeq = ++currentLoadSeq;
      clearCamHealthTimers();
      receivedYtTelemetry = false;
      hasConfirmedPlayable = false;
      currentCam = cam;
      if (MSD_SAVE_LAYOUT_STATE && cam?.id) {
        const sendCloud = nextWorldSaveCloud;
        nextWorldSaveCloud = false;
        saveLayoutPrefs({ worldCamId: cam.id }, { cloud: sendCloud });
      }
      hasUserAdjustedCurrentCam = false;
      if (moduleEl) moduleEl.classList.remove('is-dragging');
      restoreCamMagPan(cam.id);
      if (pushHistory) {
        if (historyIdx < camHistory.length - 1) {
          camHistory = camHistory.slice(0, historyIdx + 1);
        }
        camHistory.push(cam);
        if (camHistory.length > 50) camHistory = camHistory.slice(-50);
        historyIdx = camHistory.length - 1;
      }
      renderCurrentCamTitle();
      ensureWorldCamTemp(cam);
      syncWorldCtrlUI();
      if (camsSleeping || !isWorldVisible) return;
      moduleEl?.classList.remove('is-cam-sleeping');
      frameEl.classList.remove('is-loaded');
      frameEl.style.setProperty('--msd-nature-cam-zoom', String(Number(cam.zoom) || 1));
      const originParam =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
          ? `&origin=${encodeURIComponent(window.location.origin)}`
          : '';
      frameEl.src =
        cam.type === 'wetmet'
          ? `https://api.wetmet.net/widgets/stream/frame.php?uid=${encodeURIComponent(cam.id)}&_t=${Date.now()}`
          : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cam.id)}` +
            `?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&enablejsapi=1${originParam}`;

      // Fast pre-flight oEmbed check for deleted / private / 403 / 404 YouTube IDs
      if (cam.type !== 'wetmet') {
        if (cam.blueScreenCheck) {
          checkCamBlueScreen(cam);
        }
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${cam.id}`)}&format=json`;
        fetch(oembedUrl, { mode: 'cors' })
          .then((res) => {
            if (mySeq !== currentLoadSeq) return;
            if (res.status === 401 || res.status === 403 || res.status === 404) {
              skipUnavailableCurrentCam(`oEmbed HTTP ${res.status}`, mySeq);
            }
          })
          .catch(() => {});

        const watchdogMs = Math.max(2500, Number(MSD_WORLD_DOWN_CHECK_TIMEOUT_MS) || 6500);
        playWatchdogTimer = setTimeout(() => {
          playWatchdogTimer = null;
          if (
            mySeq === currentLoadSeq &&
            receivedYtTelemetry &&
            !hasConfirmedPlayable &&
            document.visibilityState === 'visible' &&
            !camsSleeping &&
            isWorldVisible
          ) {
            skipUnavailableCurrentCam('stuck unplayable', mySeq);
          }
        }, watchdogMs);
      }

      scheduleAutoHop();
    };

    const goNextRandomCam = () => {
      while (historyIdx < camHistory.length - 1) {
        historyIdx++;
        if (isWorldCamChoosableNow(camHistory[historyIdx])) {
          loadCam(camHistory[historyIdx], { pushHistory: false });
          return;
        }
      }
      loadCam(pickRandomCam(), { pushHistory: true });
    };

    const goPrevCam = () => {
      if (historyIdx > 0) {
        historyIdx--;
        loadCam(camHistory[historyIdx], { pushHistory: false });
      }
    };

    const sleepNatureCam = () => {
      currentLoadSeq++;
      clearCamHealthTimers();
      if (autoTimerId) {
        clearTimeout(autoTimerId);
        autoTimerId = null;
      }
      frameEl.classList.remove('is-loaded');
      frameEl.src = 'about:blank';
      moduleEl?.classList.add('is-cam-sleeping');
      stopNatureTimerDot();
      captureWorldFreezeFrame();
    };

    // Freeze-frame: show the latest YouTube live still (via proxy) instead of black while paused
    const captureWorldFreezeFrame = () => {
      const cam = currentCam;
      if (!cam || cam.type === 'wetmet' || !moduleEl) return;
      const vid = encodeURIComponent(cam.id);
      const urls = [
        `https://i.ytimg.com/vi/${vid}/maxresdefault_live.jpg`,
        `https://i.ytimg.com/vi/${vid}/sddefault_live.jpg`,
        `https://i.ytimg.com/vi/${vid}/hqdefault_live.jpg`
      ];
      (async () => {
        for (const u of urls) {
          try {
            const img = await loadProxiedLiveImage(u);
            if (currentCam === cam && camsSleeping) {
              moduleEl.style.setProperty('--msd-freeze-img', `url("${img.src}")`);
            }
            return;
          } catch (_) {}
        }
      })();
    };

    const wakeNatureCam = () => {
      if (!isWorldVisible) return;
      if (currentCam && isWorldCamChoosableNow(currentCam)) {
        loadCam(currentCam, { pushHistory: false });
      } else {
        loadCam(pickRandomCam(), { pushHistory: true });
      }
    };

    const setWorldVisible = (visible, { persist = true } = {}) => {
      isWorldVisible = Boolean(visible);
      try { localStorage.setItem(VISIBLE_KEY, isWorldVisible ? '1' : '0'); } catch (_) {}
      if (persist && MSD_SAVE_LAYOUT_STATE) {
        saveLayoutPrefs({ worldVisible: isWorldVisible });
      }
      if (cellEl) {
        cellEl.style.display = isWorldVisible ? '' : 'none';
      }
      if (!isWorldVisible) {
        isSoundOn = false;
        sleepNatureCam();
      } else if (!camsSleeping && document.visibilityState === 'visible') {
        loadCam(currentCam || pickRandomCam(), { pushHistory: !currentCam });
      }
      syncWorldCtrlUI();
      requestAnimationFrame(packMsdDesktopGrid);
    };

    const setAutoHop = (on, { persist = true } = {}) => {
      isAutoHopOn = Boolean(on);
      try { localStorage.setItem(AUTO_KEY, isAutoHopOn ? '1' : '0'); } catch (_) {}
      if (persist && MSD_SAVE_LAYOUT_STATE) {
        saveLayoutPrefs({ worldAuto: isAutoHopOn });
      }
      syncWorldCtrlUI();
      scheduleAutoHop();
    };

    camPowerHooks.push({ sleep: sleepNatureCam, wake: wakeNatureCam });

    const registerYtHealthListeners = () => {
      if (!frameEl?.contentWindow || !currentCam || currentCam.type === 'wetmet') return;
      try {
        frameEl.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: 'msdWorldYt', channel: 'widget' }),
          '*'
        );
        sendYtCommand('addEventListener', ['onError']);
        sendYtCommand('addEventListener', ['onStateChange']);
      } catch (_) {}
    };

    window.addEventListener('message', (e) => {
      if (!frameEl?.contentWindow || e.source !== frameEl.contentWindow) return;
      if (!currentCam || currentCam.type === 'wetmet' || camsSleeping || !isWorldVisible) return;
      let msg = null;
      try {
        msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch (_) {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      const seq = currentLoadSeq;

      if (msg.event === 'onError') {
        skipUnavailableCurrentCam(`YouTube onError ${msg.info}`, seq);
        return;
      }

      if (msg.event === 'initialDelivery' || msg.event === 'infoDelivery') {
        receivedYtTelemetry = true;
        const vd = msg.info?.videoData;
        if (vd && (vd.isPlayable === false || Boolean(vd.errorCode))) {
          skipUnavailableCurrentCam(vd.errorCode || 'videoData.isPlayable=false', seq);
          return;
        }
        const ps = msg.info?.playerState;
        if (ps === 1 || ps === 3 || ps === 2) {
          hasConfirmedPlayable = true;
          consecutiveAutoSkips = 0;
          revealCurrentFrame(seq);
        } else if (ps === 0) {
          skipUnavailableCurrentCam('live stream ended (state 0)', seq);
        }
        return;
      }

      if (msg.event === 'onStateChange') {
        receivedYtTelemetry = true;
        if (msg.info === 1 || msg.info === 3 || msg.info === 2) {
          hasConfirmedPlayable = true;
          consecutiveAutoSkips = 0;
          revealCurrentFrame(seq);
        } else if (msg.info === 0) {
          skipUnavailableCurrentCam('live stream ended (onStateChange 0)', seq);
        }
      }
    });

    frameEl.addEventListener('load', () => {
      if (!camsSleeping && isWorldVisible && frameEl.src && !frameEl.src.startsWith('about:blank')) {
        const loadSeqSnapshot = currentLoadSeq;
        if (currentCam?.type === 'wetmet') {
          revealCurrentFrame(loadSeqSnapshot);
          return;
        }
        registerYtHealthListeners();
        setTimeout(() => {
          if (loadSeqSnapshot === currentLoadSeq) registerYtHealthListeners();
        }, 280);
        setTimeout(() => {
          if (loadSeqSnapshot === currentLoadSeq) registerYtHealthListeners();
        }, 800);
        // Smooth fallback reveal if postMessage hasn't rejected within 950ms
        revealFallbackTimer = setTimeout(() => {
          revealFallbackTimer = null;
          revealCurrentFrame(loadSeqSnapshot);
        }, 950);
        if (isSoundOn) {
          setTimeout(applySoundStateToIframe, 450);
          setTimeout(applySoundStateToIframe, 1200);
        }
      }
    });

    if (heroToggle) {
      heroToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setWorldVisible(!isWorldVisible);
      });
    }
    if (heroRow) {
      heroRow.addEventListener('click', (e) => {
        if (e.target === heroToggle || heroToggle?.contains(e.target)) return;
        e.stopPropagation();
        setWorldVisible(!isWorldVisible);
      });
    }
    if (autoToggle) {
      autoToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setAutoHop(!isAutoHopOn);
      });
    }
    if (autoRow) {
      autoRow.addEventListener('click', (e) => {
        if (e.target === autoToggle || autoToggle?.contains(e.target)) return;
        e.stopPropagation();
        setAutoHop(!isAutoHopOn);
      });
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isSoundOn = !isSoundOn;
        applySoundStateToIframe();
        syncWorldCtrlUI();
      });
    }
    // Nominal Auto-Trim: strips solid black or white letterbox/pillarbox bars from all 4 edges
    // (capped at 25% per edge so dark night scenes never get over-cropped) and returns a crisp PNG Blob.
    const trimBlackWhiteBarsToPngBlob = (img) =>
      new Promise((resolve, reject) => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) return reject(new Error('Empty image'));
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = w;
          srcCanvas.height = h;
          const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
          sctx.drawImage(img, 0, 0, w, h);
          const { data } = sctx.getImageData(0, 0, w, h);

          const isBarPixel = (idx) => {
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const isBlack = r <= 24 && g <= 24 && b <= 24;
            const isWhite = r >= 232 && g >= 232 && b >= 232;
            return isBlack || isWhite;
          };

          const rowIsBar = (y) => {
            let barCount = 0;
            const step = Math.max(1, Math.floor(w / 120));
            let total = 0;
            for (let x = 0; x < w; x += step) {
              total++;
              if (isBarPixel((y * w + x) * 4)) barCount++;
            }
            return barCount / total >= 0.96;
          };

          const colIsBar = (x, topY, botY) => {
            let barCount = 0;
            const span = Math.max(1, botY - topY);
            const step = Math.max(1, Math.floor(span / 120));
            let total = 0;
            for (let y = topY; y <= botY; y += step) {
              total++;
              if (isBarPixel((y * w + x) * 4)) barCount++;
            }
            return barCount / total >= 0.96;
          };

          const maxTrimY = Math.floor(h * 0.25);
          const maxTrimX = Math.floor(w * 0.25);
          let top = 0;
          let bottom = h - 1;
          while (top < maxTrimY && rowIsBar(top)) top++;
          while (bottom > h - 1 - maxTrimY && rowIsBar(bottom)) bottom--;

          let left = 0;
          let right = w - 1;
          while (left < maxTrimX && colIsBar(left, top, bottom)) left++;
          while (right > w - 1 - maxTrimX && colIsBar(right, top, bottom)) right--;

          // Nominal 2px safety shave on trimmed edges to remove anti-aliased fringe
          if (top > 0) top = Math.min(top + 2, bottom - 20);
          if (bottom < h - 1) bottom = Math.max(bottom - 2, top + 20);
          if (left > 0) left = Math.min(left + 2, right - 20);
          if (right < w - 1) right = Math.max(right - 2, left + 20);

          const outW = Math.max(1, right - left + 1);
          const outH = Math.max(1, bottom - top + 1);
          const outCanvas = document.createElement('canvas');
          outCanvas.width = outW;
          outCanvas.height = outH;
          const octx = outCanvas.getContext('2d');
          octx.drawImage(srcCanvas, left, top, outW, outH, 0, 0, outW, outH);
          outCanvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('toBlob failed'));
          }, 'image/png');
        } catch (err) {
          reject(err);
        }
      });

    const loadProxiedLiveImage = (ytUrl) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          // YouTube returns a tiny 120x90 gray placeholder when maxresdefault_live doesn't exist
          if ((img.naturalWidth || 0) <= 160) {
            reject(new Error('Placeholder frame'));
          } else {
            resolve(img);
          }
        };
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = `${MSD_COMIC_PROXY_URL}?imageProxy=${encodeURIComponent(ytUrl)}&_t=${Date.now()}`;
      });

    const checkCamBlueScreen = async (cam, { force = false } = {}) => {
      if (!cam || !cam.blueScreenCheck || cam.type === 'wetmet' || !cam.id) return false;
      const id = String(cam.id);
      const checkIntervalMs = Math.max(1, Number(MSD_WORLD_BLUE_SCREEN_CHECK_MIN) || 5) * 60 * 1000;
      const prevRec = blueScreenStateMap.get(id);
      const nowMs = Date.now();
      if (!force && prevRec && nowMs - prevRec.checkedAt < checkIntervalMs) {
        return prevRec.down;
      }
      if (blueScreenInFlight.has(id)) {
        return blueScreenInFlight.get(id);
      }
      const p = (async () => {
        const vid = encodeURIComponent(id);
        const candidates = [
          `https://i.ytimg.com/vi/${vid}/hqdefault_live.jpg`,
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`
        ];
        let loadedImg = null;
        for (const url of candidates) {
          try {
            loadedImg = await loadProxiedLiveImage(url);
            break;
          } catch (_) {}
        }
        if (!loadedImg) {
          return Boolean(prevRec?.down);
        }
        const { isBlue, blueRatio } = analyzeImageForBlueScreen(loadedImg);
        const wasDown = Boolean(prevRec?.down);
        blueScreenStateMap.set(id, { down: isBlue, checkedAt: Date.now(), blueRatio });
        persistBlueScreenMap();

        if (isBlue && !wasDown) {
          console.warn(
            `🟦 MSD World Cam Ch ${cam.ch || '?'} (${cam.title} · ${id}) showing technical-difficulties blue screen (${Math.round(blueRatio * 100)}% blue) — temporarily excluded (re-checking every ${MSD_WORLD_BLUE_SCREEN_CHECK_MIN}m)`
          );
        } else if (!isBlue && wasDown) {
          console.info(
            `✅ MSD World Cam Ch ${cam.ch || '?'} (${cam.title} · ${id}) cleared blue screen — restored to random pool`
          );
        }

        if (isBlue && currentCam?.id === id && isWorldVisible && !camsSleeping) {
          goNextRandomCam();
        }
        return isBlue;
      })().finally(() => {
        blueScreenInFlight.delete(id);
      });
      blueScreenInFlight.set(id, p);
      return p;
    };

    const checkAllBlueScreenCams = ({ force = false } = {}) => {
      const flagged = pool.filter((c) => c && c.blueScreenCheck && c.type !== 'wetmet');
      if (flagged.length === 0) return Promise.resolve();
      return Promise.all(flagged.map((c) => checkCamBlueScreen(c, { force })));
    };

    const copyCurrentWorldFrame = async () => {
      if (!currentCam || currentCam.type === 'wetmet' || !copyBtn) return;
      const vid = encodeURIComponent(currentCam.id);
      const candidates = [
        `https://i.ytimg.com/vi/${vid}/maxresdefault_live.jpg`,
        `https://i.ytimg.com/vi/${vid}/sddefault_live.jpg`,
        `https://i.ytimg.com/vi/${vid}/hqdefault_live.jpg`,
        `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`
      ];

      copyBtn.classList.add('is-copying');

      // Build the trimmed PNG Promise synchronously inside the click gesture so Safari & Chrome
      // NEVER expire the clipboard permission while waiting for the proxied live frame!
      const buildTrimmedPngPromise = async () => {
        let loadedImg = null;
        for (const url of candidates) {
          try {
            loadedImg = await loadProxiedLiveImage(url);
            break;
          } catch (_) {}
        }
        if (!loadedImg) throw new Error('No live frame available (check GoDaddy comic-cover-proxy.php)');
        return trimBlackWhiteBarsToPngBlob(loadedImg);
      };

      try {
        if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
          throw new Error('Clipboard image API unavailable');
        }
        const pngPromise = buildTrimmedPngPromise();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngPromise })]);
        copyBtn.classList.add('is-copied');
        copyBtn.textContent = '✓';
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.textContent = 'C';
        }, 1800);
      } catch (err) {
        console.warn('🌍 World frame copy failed:', err);
        copyBtn.textContent = '!';
        setTimeout(() => {
          copyBtn.textContent = 'C';
        }, 1800);
      } finally {
        copyBtn.classList.remove('is-copying');
      }
    };

    if (copyBtn) {
      copyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        copyCurrentWorldFrame();
      });
    }
    if (snooze24Btn) {
      snooze24Btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!currentCam || !currentCam.id) return;
        snoozeCam24(currentCam);
        snooze24Btn.classList.add('is-snoozed');
        snooze24Btn.textContent = '✓';
        setTimeout(() => {
          snooze24Btn.classList.remove('is-snoozed');
          snooze24Btn.textContent = '24';
        }, 700);
        wakeAllCameras();
        goNextRandomCam();
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        nextWorldSaveCloud = true;
        wakeAllCameras();
        goPrevCam();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        nextWorldSaveCloud = true;
        wakeAllCameras();
        goNextRandomCam();
      });
    }
    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        if (natureZoomStep < MSD_NATURE_ZOOM_MAX_STEPS) {
          hasUserAdjustedCurrentCam = true;
          natureZoomStep += 1;
          applyNatureZoomAndPan();
          persistCurrentCamMagPan();
        }
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        if (natureZoomStep > 0) {
          hasUserAdjustedCurrentCam = true;
          natureZoomStep -= 1;
          if (natureZoomStep === 0) {
            naturePanXPct = 0;
            naturePanYPct = 0;
          }
          applyNatureZoomAndPan();
          persistCurrentCamMagPan();
        }
      });
    }
    if (resetZoomBtn) {
      resetZoomBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        resetNatureZoom();
      });
    }
    if (moduleEl) {
      // Capture-phase click guard so dragging when zoomed never cycles cell size
      moduleEl.addEventListener(
        'click',
        (e) => {
          if (suppressNextNatureClick) {
            e.stopPropagation();
            e.preventDefault();
            suppressNextNatureClick = false;
          }
        },
        true
      );

      moduleEl.addEventListener('pointerdown', (e) => {
        if (natureZoomStep <= 0) return;
        if (e.target && e.target.closest && e.target.closest('.msd-sun-controls')) return;
        if (e.button !== undefined && e.button !== 0) return;

        isNaturePointerDown = true;
        didNatureDrag = false;
        naturePointerId = e.pointerId;
        natureDragStartX = e.clientX;
        natureDragStartY = e.clientY;
        natureDragStartPanX = naturePanXPct;
        natureDragStartPanY = naturePanYPct;

        moduleEl.classList.add('is-dragging');
        if (typeof moduleEl.setPointerCapture === 'function') {
          try { moduleEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      moduleEl.addEventListener('pointermove', (e) => {
        if (!isNaturePointerDown || e.pointerId !== naturePointerId || natureZoomStep <= 0) return;
        const dx = e.clientX - natureDragStartX;
        const dy = e.clientY - natureDragStartY;
        if (!didNatureDrag && Math.hypot(dx, dy) > 3) {
          didNatureDrag = true;
        }
        const baseW = moduleEl.clientWidth || 1;
        const baseH = moduleEl.clientHeight || 1;
        const nextXPct = natureDragStartPanX + (dx / baseW) * 100;
        const nextYPct = natureDragStartPanY + (dy / baseH) * 100;
        const clamped = clampNaturePan(nextXPct, nextYPct, natureZoomStep);
        naturePanXPct = clamped.x;
        naturePanYPct = clamped.y;

        frameEl.style.setProperty('--msd-nature-pan-x', `${naturePanXPct.toFixed(3)}%`);
        frameEl.style.setProperty('--msd-nature-pan-y', `${naturePanYPct.toFixed(3)}%`);
      });

      const endNatureDrag = (e) => {
        if (!isNaturePointerDown || (naturePointerId !== null && e.pointerId !== naturePointerId)) return;
        isNaturePointerDown = false;
        if (didNatureDrag) {
          hasUserAdjustedCurrentCam = true;
          persistCurrentCamMagPan();
          suppressNextNatureClick = true;
          setTimeout(() => { suppressNextNatureClick = false; }, 0);
        }
        moduleEl.classList.remove('is-dragging');
        if (naturePointerId !== null && typeof moduleEl.releasePointerCapture === 'function') {
          try { moduleEl.releasePointerCapture(naturePointerId); } catch (_) {}
        }
        naturePointerId = null;
      };

      moduleEl.addEventListener('pointerup', endNatureDrag);
      moduleEl.addEventListener('pointercancel', endNatureDrag);
    }

    onViewPrefsSync(() => {
      if (!currentCam?.id || hasUserAdjustedCurrentCam || isNaturePointerDown) return;
      restoreCamMagPan(currentCam.id);
    });

    if (titleEl) {
      titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
        wakeAllCameras();
        if (natureZoomStep > 0) {
          resetNatureZoom();
        } else {
          nextWorldSaveCloud = true;
          goNextRandomCam();
        }
      });
    }

    // Keep the live local city clock ticking every 30 seconds (and auto-rotate off dayOnly cams once 1h post-sunset passes)
    setInterval(() => {
      if (isWorldVisible && !camsSleeping && currentCam) {
        if (isAutoHopOn && !isWorldCamChoosableNow(currentCam)) {
          goNextRandomCam();
          return;
        }
        ensureWorldCamTemp(currentCam);
        renderCurrentCamTitle();
      }
    }, 30000);

    // Check flagged live cams (e.g. BONDI BAR) on startup and every 5 minutes for technical-difficulties blue screen
    checkAllBlueScreenCams();
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkAllBlueScreenCams();
      }
    }, Math.max(1, Number(MSD_WORLD_BLUE_SCREEN_CHECK_MIN) || 5) * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkAllBlueScreenCams();
      }
    });

    let resumedCam = null;
    if (MSD_SAVE_LAYOUT_STATE) {
      const savedId = getLayoutPrefs().worldCamId;
      if (savedId) {
        const candidate = pool.find((c) => String(c.id) === String(savedId));
        if (candidate && isWorldCamChoosableNow(candidate)) {
          resumedCam = candidate;
        }
      }
      onLayoutPrefsSync((cloudLayout) => {
        if (!cloudLayout) return;
        if (typeof cloudLayout.worldVisible === 'boolean' && cloudLayout.worldVisible !== isWorldVisible) {
          setWorldVisible(cloudLayout.worldVisible, { persist: false });
        }
        if (typeof cloudLayout.worldAuto === 'boolean' && cloudLayout.worldAuto !== isAutoHopOn) {
          setAutoHop(cloudLayout.worldAuto, { persist: false });
        }
        if (
          isWorldVisible &&
          !camsSleeping &&
          !isNaturePointerDown &&
          cloudLayout.worldCamId &&
          cloudLayout.worldCamId !== currentCam?.id
        ) {
          const nextCam = pool.find((c) => String(c.id) === String(cloudLayout.worldCamId));
          if (nextCam && isWorldCamChoosableNow(nextCam)) {
            loadCam(nextCam, { pushHistory: true });
          }
        }
      });
    }

    currentCam = resumedCam || pickRandomCam();
    camHistory = [currentCam];
    historyIdx = 0;

    if (!isWorldVisible) {
      if (cellEl) cellEl.style.display = 'none';
      sleepNatureCam();
      syncWorldCtrlUI();
    } else if (document.visibilityState === 'visible' && !camsSleeping) {
      loadCam(currentCam, { pushHistory: false });
    } else {
      if (titleEl && currentCam) titleEl.textContent = currentCam.title;
      sleepNatureCam();
      syncWorldCtrlUI();
    }
  };
  initNatureCamCell();

  if (MSD_WIND_TEST_MODE) {
    updateWindPopupCell(MSD_WIND_TEST_SPEED, MSD_WIND_TEST_GUST, MSD_WIND_TEST_DEG);
  }

  // Hold the pulsating logo briefly, then fade it out cleanly into the dashboard
  setTimeout(dismissStartupLoader, MSD_STARTUP_HOLD_MS);

  // Keep Doppler-style Time ticking smoothly every second and Date / Moon rolling over
  setInterval(() => {
    updateTimeModule();
    updateDateModule();
  }, 250);

  // Re-evaluate moonrise/moonset state every minute
  setInterval(() => {
    updateDateMoonPhase(new Date());
  }, 60000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMsdDashboard);
} else {
  initMsdDashboard();
}
