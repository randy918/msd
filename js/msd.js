// =============================================================================
// 🛠️ MSD.JS - Misc Services Dashboard (100% vw JCV Configuration & Live Clock)
// Version: 1a
// Last Updated: 2026-11-21 01:50 pm
// =============================================================================

//>  ████████████████████████████████████  PASSIVE VERSIONING (AUTO-INCREMENTED BY VITE)

// Passive Version Number (Incremented automatically on dist build & localhost session start; 1z -> 2.a same-day rollover)
const VERSION_NUMBER = '1b';
const VERSION_DATE   = '2026-11-21';

//>  ████████████████████████████████████  JCV CONFIGURATION (100% VW RESILIENT LAYOUT)

// 1. Page Background & Ambient Gradient (JCV)
const MSD_BG_COLOR_TOP               = '#2d0931';                        // EDITABLE: Top background gradient color
const MSD_BG_COLOR_BOTTOM            = '#0e0314';                        // EDITABLE: Bottom background gradient color
const MSD_BG_GRADIENT                = `linear-gradient(180deg, ${MSD_BG_COLOR_TOP} 0vw, ${MSD_BG_COLOR_BOTTOM} 100vw)`;

// 2. Grid Columns & Page Spacing (sp) — 4 across on Desktop (d), 2 across on Mobile (m) (100% vw) (JCV)
const DESKTOP_GRID_COLS              = '4';                              // EDITABLE (d): 4 modules across on desktop
const MOBILE_GRID_COLS               = '2';                              // EDITABLE (m): 2 modules wide on mobile

const DESKTOP_PAGE_PAD_TOP           = '3.5vw';                          // EDITABLE (d): sp above grid on desktop
const DESKTOP_PAGE_PAD_SIDE          = '4.0vw';                          // EDITABLE (d): Left/right outer margin sp on desktop
const DESKTOP_PAGE_PAD_BOTTOM        = '4.0vw';                          // EDITABLE (d): sp below grid on desktop
const DESKTOP_GRID_COL_GAP           = '2.0vw';                          // EDITABLE (d): Horizontal sp between modules on desktop
const DESKTOP_GRID_ROW_GAP           = '2.0vw';                          // EDITABLE (d): Vertical sp between module rows on desktop

const MOBILE_PAGE_PAD_TOP            = '5.0vw';                          // EDITABLE (m): sp above grid on mobile
const MOBILE_PAGE_PAD_SIDE           = '5.0vw';                          // EDITABLE (m): Left/right outer margin sp on mobile
const MOBILE_PAGE_PAD_BOTTOM         = '6.0vw';                          // EDITABLE (m): sp below grid on mobile
const MOBILE_GRID_COL_GAP            = '4.0vw';                          // EDITABLE (m): Horizontal sp between modules on mobile
const MOBILE_GRID_ROW_GAP            = '4.0vw';                          // EDITABLE (m): Vertical sp between module rows on mobile

// 3. Module Card Frame & Geometry (100% vw) (JCV)
const DESKTOP_MODULE_ASPECT_RATIO    = '16 / 10';                        // EDITABLE (d): Module card aspect ratio on desktop
const MOBILE_MODULE_ASPECT_RATIO     = '16 / 10';                        // EDITABLE (m): Module card aspect ratio on mobile
const DESKTOP_MODULE_RADIUS          = '1.2vw';                          // EDITABLE (d): Module corner radius on desktop
const MOBILE_MODULE_RADIUS           = '2.4vw';                          // EDITABLE (m): Module corner radius on mobile
const DESKTOP_MODULE_STROKE_WIDTH    = '0.25vw';                         // EDITABLE (d): Module border stroke thickness on desktop
const MOBILE_MODULE_STROKE_WIDTH     = '0.50vw';                         // EDITABLE (m): Module border stroke thickness on mobile
const DESKTOP_MODULE_PAD             = '1.4vw';                          // EDITABLE (d): Inner padding sp inside each module on desktop
const MOBILE_MODULE_PAD              = '2.5vw';                          // EDITABLE (m): Inner padding sp inside each module on mobile

const MSD_MODULE_BG                  = 'rgba(255, 255, 255, 0.04)';      // EDITABLE: Module card interior fill
const MSD_MODULE_STROKE_COLOR        = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Default module border stroke color
const MSD_MODULE_SHADOW              = '0 0.8vw 2.4vw rgba(0, 0, 0, 0.45)'; // EDITABLE: Module drop shadow
const MSD_MODULE_BACKDROP_FILTER     = 'blur(10px)';                     // EDITABLE: Frosted glass blur

// 4th Module Empty Slot (Leaves blank space where the 4th module will eventually show up) (JCV)
const MSD_EMPTY_SLOT_BG              = 'transparent';                    // EDITABLE: Set to 'rgba(255,255,255,0.015)' to preview faint ghost slot, or 'transparent' for pure blank space
const MSD_EMPTY_SLOT_STROKE_COLOR    = 'transparent';                    // EDITABLE: Set to 'rgba(255,255,255,0.08)' to outline blank slot, or 'transparent' for pure blank space

// 4. Module #1: Version Number Module (JCV)
const MSD_VERSION_LABEL_TEXT         = 'MSD VERSION';                    // EDITABLE: Top label inside Version module
const MSD_VERSION_LABEL_FONT_STYLE   = 'light';                          // EDITABLE: Font style for version label ('light', 'euro-light', 'medium')
const MSD_VERSION_LABEL_COLOR        = 'rgba(255, 255, 255, 0.55)';      // EDITABLE: Color / o for version label
const MSD_VERSION_LABEL_KERNING      = '0.14vw';                         // EDITABLE: Letter-spacing for version label
const MSD_VERSION_LABEL_TRANSFORM    = 'uppercase';                      // EDITABLE: Text transform for version label
const MSD_VERSION_NUM_FONT_STYLE     = 'bold';                           // EDITABLE: Font style for version number ('bold', 'euro-bold', 'medium')
const MSD_VERSION_NUM_COLOR          = '#0f62fe';                        // EDITABLE: Version number color (Logo Blue #0f62fe or #ffffff)
const MSD_VERSION_NUM_KERNING        = '-0.06vw';                        // EDITABLE: Letter-spacing for version number
const MSD_VERSION_STROKE_COLOR       = 'rgba(15, 98, 254, 0.45)';        // EDITABLE: Module 1 border stroke accent

const DESKTOP_VERSION_LABEL_SIZE     = '1.15vw';                         // EDITABLE (d): Version label size on desktop
const DESKTOP_VERSION_NUM_SIZE       = '4.80vw';                         // EDITABLE (d): Version number size on desktop
const DESKTOP_VERSION_SP_BETWEEN     = '0.45vw';                         // EDITABLE (d): Vertical sp between label and version # on desktop

const MOBILE_VERSION_LABEL_SIZE      = '2.40vw';                         // EDITABLE (m): Version label size on mobile
const MOBILE_VERSION_NUM_SIZE        = '9.50vw';                         // EDITABLE (m): Version number size on mobile
const MOBILE_VERSION_SP_BETWEEN      = '0.80vw';                         // EDITABLE (m): Vertical sp between label and version # on mobile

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

// 6. Module #3: Time Module — Weather App Doppler Time Style ("1:48:25p") (JCV)
const MSD_TIME_HM_FONT_STYLE         = 'bold';                           // EDITABLE: Font style for Hours:Minutes ('bold')
const MSD_TIME_COLON_FONT_STYLE      = 'light';                          // EDITABLE: Font style for second colon ('light')
const MSD_TIME_SEC_FONT_STYLE        = 'mono';                           // EDITABLE: Font style for Seconds ('mono' = GT-Pressura-Mono-Light)
const MSD_TIME_AMPM_FONT_STYLE       = 'medium';                         // EDITABLE: Font style for 'a'/'p' suffix ('medium')
const MSD_TIME_COLOR                 = '#ffffff';                        // EDITABLE: Time text color
const MSD_TIME_AMPM_COLOR            = 'rgba(255, 255, 255, 0.80)';      // EDITABLE: 'a'/'p' suffix color
const MSD_TIME_STROKE_COLOR          = 'rgba(255, 255, 255, 0.22)';      // EDITABLE: Module 3 border stroke color

const DESKTOP_TIME_HM_SIZE           = '3.50vw';                         // EDITABLE (d): Hours:Minutes font size on desktop
const DESKTOP_TIME_SEC_SIZE          = '3.40vw';                         // EDITABLE (d): Seconds font size on desktop
const DESKTOP_TIME_AMPM_SIZE         = '2.35vw';                         // EDITABLE (d): 'a'/'p' font size on desktop
const DESKTOP_TIME_HM_KERNING        = '-0.07vw';                        // EDITABLE (d): Hours:Minutes letter-spacing on desktop
const DESKTOP_TIME_SEC_KERNING       = '-0.20vw';                        // EDITABLE (d): Monospace seconds letter-spacing on desktop
const DESKTOP_TIME_AMPM_KERNING      = '-0.10vw';                        // EDITABLE (d): 'a'/'p' letter-spacing on desktop
const DESKTOP_TIME_AMPM_SP_LEFT      = '0.06vw';                         // EDITABLE (d): sp before 'a'/'p' on desktop

const MOBILE_TIME_HM_SIZE            = '6.80vw';                         // EDITABLE (m): Hours:Minutes font size on mobile
const MOBILE_TIME_SEC_SIZE           = '6.60vw';                         // EDITABLE (m): Seconds font size on mobile
const MOBILE_TIME_AMPM_SIZE          = '4.50vw';                         // EDITABLE (m): 'a'/'p' font size on mobile
const MOBILE_TIME_HM_KERNING         = '-0.14vw';                        // EDITABLE (m): Hours:Minutes letter-spacing on mobile
const MOBILE_TIME_SEC_KERNING        = '-0.38vw';                        // EDITABLE (m): Monospace seconds letter-spacing on mobile
const MOBILE_TIME_AMPM_KERNING       = '-0.20vw';                        // EDITABLE (m): 'a'/'p' letter-spacing on mobile
const MOBILE_TIME_AMPM_SP_LEFT       = '0.12vw';                         // EDITABLE (m): sp before 'a'/'p' on mobile

//>  ████████████████████████████████████  APPLY JCV VARIABLES TO :ROOT

function applyMsdJcvVariables() {
  const root = document.documentElement.style;

  // Background
  root.setProperty('--msd-bg-color-top',            MSD_BG_COLOR_TOP);
  root.setProperty('--msd-bg-color-bottom',         MSD_BG_COLOR_BOTTOM);
  root.setProperty('--msd-bg-gradient',             MSD_BG_GRADIENT);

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
  root.setProperty('--desktop-module-aspect-ratio', DESKTOP_MODULE_ASPECT_RATIO);
  root.setProperty('--mobile-module-aspect-ratio',  MOBILE_MODULE_ASPECT_RATIO);
  root.setProperty('--desktop-module-radius',       DESKTOP_MODULE_RADIUS);
  root.setProperty('--mobile-module-radius',        MOBILE_MODULE_RADIUS);
  root.setProperty('--desktop-module-stroke-width', DESKTOP_MODULE_STROKE_WIDTH);
  root.setProperty('--mobile-module-stroke-width',  MOBILE_MODULE_STROKE_WIDTH);
  root.setProperty('--desktop-module-pad',          DESKTOP_MODULE_PAD);
  root.setProperty('--mobile-module-pad',           MOBILE_MODULE_PAD);

  root.setProperty('--msd-module-bg',               MSD_MODULE_BG);
  root.setProperty('--msd-module-stroke-color',     MSD_MODULE_STROKE_COLOR);
  root.setProperty('--msd-module-shadow',           MSD_MODULE_SHADOW);
  root.setProperty('--msd-module-backdrop-filter',  MSD_MODULE_BACKDROP_FILTER);
  root.setProperty('--msd-empty-slot-bg',           MSD_EMPTY_SLOT_BG);
  root.setProperty('--msd-empty-slot-stroke-color', MSD_EMPTY_SLOT_STROKE_COLOR);

  // Module 1: Version
  root.setProperty('--msd-version-label-font-style',MSD_VERSION_LABEL_FONT_STYLE);
  root.setProperty('--msd-version-label-color',     MSD_VERSION_LABEL_COLOR);
  root.setProperty('--msd-version-label-kerning',   MSD_VERSION_LABEL_KERNING);
  root.setProperty('--msd-version-label-transform', MSD_VERSION_LABEL_TRANSFORM);
  root.setProperty('--msd-version-num-font-style',  MSD_VERSION_NUM_FONT_STYLE);
  root.setProperty('--msd-version-num-color',       MSD_VERSION_NUM_COLOR);
  root.setProperty('--msd-version-num-kerning',     MSD_VERSION_NUM_KERNING);
  root.setProperty('--msd-version-stroke-color',    MSD_VERSION_STROKE_COLOR);

  root.setProperty('--desktop-version-label-size',  DESKTOP_VERSION_LABEL_SIZE);
  root.setProperty('--desktop-version-num-size',    DESKTOP_VERSION_NUM_SIZE);
  root.setProperty('--desktop-version-sp-between',  DESKTOP_VERSION_SP_BETWEEN);
  root.setProperty('--mobile-version-label-size',   MOBILE_VERSION_LABEL_SIZE);
  root.setProperty('--mobile-version-num-size',     MOBILE_VERSION_NUM_SIZE);
  root.setProperty('--mobile-version-sp-between',   MOBILE_VERSION_SP_BETWEEN);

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
  root.setProperty('--desktop-time-ampm-sp-left',   DESKTOP_TIME_AMPM_SP_LEFT);

  root.setProperty('--mobile-time-hm-size',         MOBILE_TIME_HM_SIZE);
  root.setProperty('--mobile-time-sec-size',        MOBILE_TIME_SEC_SIZE);
  root.setProperty('--mobile-time-ampm-size',       MOBILE_TIME_AMPM_SIZE);
  root.setProperty('--mobile-time-hm-kerning',      MOBILE_TIME_HM_KERNING);
  root.setProperty('--mobile-time-sec-kerning',     MOBILE_TIME_SEC_KERNING);
  root.setProperty('--mobile-time-ampm-kerning',    MOBILE_TIME_AMPM_KERNING);
  root.setProperty('--mobile-time-ampm-sp-left',    MOBILE_TIME_AMPM_SP_LEFT);
}

applyMsdJcvVariables();

//>  ████████████████████████████████████  MODULE CONTROLLERS (VERSION, DATE, TIME)

function updateVersionModule() {
  const labelEl = document.getElementById('msdVersionLabel');
  const valEl   = document.getElementById('msdVersionValue');
  if (labelEl) labelEl.textContent = MSD_VERSION_LABEL_TEXT;
  if (valEl)   valEl.textContent   = VERSION_NUMBER;
  if (typeof document !== 'undefined') {
    document.title = `${VERSION_NUMBER} MSD`;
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
}

function updateTimeModule() {
  const now        = new Date();
  let hours        = now.getHours();
  const minutes    = now.getMinutes();
  const seconds    = now.getSeconds();
  const ampm       = hours >= 12 ? 'p' : 'a';
  hours            = hours % 12 || 12;

  const minutesStr = minutes < 10 ? `0${minutes}` : String(minutes);
  const secondsStr = seconds < 10 ? `0${seconds}` : String(seconds);

  const hmEl   = document.getElementById('msdTimeHm');
  const secEl  = document.getElementById('msdTimeSec');
  const ampmEl = document.getElementById('msdTimeAmpm');

  if (hmEl)   hmEl.textContent   = `${hours}:${minutesStr}`;
  if (secEl)  secEl.textContent  = secondsStr;
  if (ampmEl) ampmEl.textContent = ampm;
}

function initMsdDashboard() {
  updateVersionModule();
  updateDateModule();
  updateTimeModule();

  // Keep Doppler-style Time ticking smoothly every second and Date rolling over at midnight
  setInterval(() => {
    updateTimeModule();
    updateDateModule();
  }, 250);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMsdDashboard);
} else {
  initMsdDashboard();
}
