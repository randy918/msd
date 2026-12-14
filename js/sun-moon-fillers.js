// =============================================================================
// 🌅🌙 SUN-MOON-FILLERS.JS - Temporary 1x1 Gap-Filler Popup Cells for 4xN Grid
// Fills occasional 1x1 grid gaps (to complete a clean 4xN desktop / 2xN mobile
// rectangle) in strict priority order:
//   1. Next Sunrise  (#msdCellFillerSunrise)  — live Sun Sizzle rising from below
//   2. Next Sunset   (#msdCellFillerSunset)   — live Sun Sizzle setting from above
//   3. Next Moonrise (#msdCellFillerMoonrise) — current Moon Phase pic rising
//   4. Next Moonset  (#msdCellFillerMoonset)  — current Moon Phase pic setting
// Zero extra API or image downloads — reuses the in-memory NOAA GOES-19 Sun Sizzle
// frames from sun-sizzle.js and the active Moon Phase PNG from #msdDateMoonMask.
// =============================================================================

const TULSA_LAT = 36.10336;
const TULSA_LON = -95.92734;
const TULSA_TZ  = 'America/Chicago';
const ONECALL_PROXY_URL = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const CACHE_KEY = 'msd_tulsa_sunmoon_cache_v1';

export const SUN_MOON_FILLER_IDS = [
  'msdCellFillerSunrise',
  'msdCellFillerSunset',
  'msdCellFillerMoonrise',
  'msdCellFillerMoonset'
];

// Locked inherited '100%' reference star population per 1x1 cell
const BASELINE_100_PCT_STAR_COUNT = 63;
const SYNODIC_MONTH_DAYS          = 29.53058867;
const KNOWN_NEW_MOON_UTC_MS       = Date.UTC(2000, 0, 6, 18, 14, 0);

function parsePctToFrac(val, fallbackPct = 222) {
  const n = parseFloat(String(val || '').trim());
  return Number.isFinite(n) && n > 0 ? n / 100 : fallbackPct / 100;
}

// Parses percentage JCV ('100%', '250%', 100, 250, '0%') into a 0+ multiplier (1.0 = 100%)
function parseDensityPctToMult(val, fallbackPct = 100) {
  if (val === 0 || val === '0' || val === '0%') return 0;
  const n = parseFloat(String(val ?? '').trim());
  return Number.isFinite(n) ? Math.max(0, n / 100) : fallbackPct / 100;
}

// Continuous real-time lunar phase in [0, 1) (0 = New Moon, 0.5 = Full Moon)
function getContinuousLunarPhase(dailyList = null, nowMs = Date.now()) {
  const nowSec = nowMs / 1000;
  if (Array.isArray(dailyList) && dailyList.length >= 2) {
    for (let i = 0; i < dailyList.length - 1; i++) {
      const d0 = dailyList[i];
      const d1 = dailyList[i + 1];
      if (
        typeof d0?.dt === 'number' &&
        typeof d1?.dt === 'number' &&
        typeof d0?.moon_phase === 'number' &&
        typeof d1?.moon_phase === 'number' &&
        d1.dt > d0.dt &&
        nowSec >= d0.dt &&
        nowSec <= d1.dt
      ) {
        let delta = d1.moon_phase - d0.moon_phase;
        if (delta < -0.5) delta += 1;
        else if (delta > 0.5) delta -= 1;
        const t = (nowSec - d0.dt) / (d1.dt - d0.dt);
        return (((d0.moon_phase + delta * t) % 1) + 1) % 1;
      }
    }
  }
  const elapsedDays = (nowMs - KNOWN_NEW_MOON_UTC_MS) / 86400000;
  return (((elapsedDays % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS) / SYNODIC_MONTH_DAYS;
}

// Continuous visible illuminated disc fraction in [0, 1] (0 = New Moon 0% lit, 1 = Full Moon 100% lit)
function getContinuousMoonIllumination(dailyList = null, nowMs = Date.now()) {
  const phase = getContinuousLunarPhase(dailyList, nowMs);
  return 0.5 * (1 - Math.cos(2 * Math.PI * phase));
}

function parseVwToPx(val) {
  if (typeof window === 'undefined') return 0;
  const s = String(val ?? '0').trim();
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return 0;
  if (s.endsWith('px')) return n;
  return (n / 100) * (window.innerWidth || 1280);
}

// Deterministic Mulberry32 PRNG so each of the 4 spares gets its own natural starfield
function createSeededRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStarfield(count, seed) {
  const rng = createSeededRng(seed);
  const stars = [];
  const tints = [
    '255, 255, 255',
    '238, 245, 255',
    '255, 249, 238',
    '226, 238, 255'
  ];
  for (let i = 0; i < count; i++) {
    // Power curve favors delicate background stars accented by bright 1st-magnitude jewel stars
    const lumCurve = Math.pow(rng(), 1.55);
    const sizeCurve = Math.pow(rng(), 1.35);
    stars.push({
      xFrac: 0.025 + rng() * 0.95,
      yFrac: rng(),
      lumT:  lumCurve,
      sizeT: sizeCurve,
      rgb:   tints[Math.floor(rng() * tints.length)]
    });
  }
  return stars;
}

function getFallbackMoonPhaseSrc(imageOffset = 0) {
  const phase    = getContinuousLunarPhase(null, Date.now());
  const rawIndex = Math.round(phase * 30);
  let imgIndex   = ((rawIndex + imageOffset) % 30) + 1;
  if (imgIndex < 1)  imgIndex += 30;
  if (imgIndex > 30) imgIndex -= 30;
  return `img/moon/2moon${String(imgIndex).padStart(2, '0')}.png`;
}

function formatTulsaHmAmpm(epochSec) {
  if (typeof epochSec !== 'number' || !Number.isFinite(epochSec) || epochSec <= 0) {
    window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return { hm: '--:--', ampm: '' };
  }
  try {
    const d = new Date(epochSec * 1000);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TULSA_TZ,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).formatToParts(d);
    const hour = parts.find((p) => p.type === 'hour')?.value || '12';
    const minute = parts.find((p) => p.type === 'minute')?.value || '00';
    const dayPeriod = (parts.find((p) => p.type === 'dayPeriod')?.value || 'am').toLowerCase();
    window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return {
      hm: `${hour}:${minute}`,
      ampm: dayPeriod.startsWith('p') ? 'pm' : 'am'
    };
  } catch {
    const d = new Date(epochSec * 1000);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return { hm: `${h}:${m}`, ampm };
  }
}

// Pure-JS NOAA solar sunrise/sunset calculator for Tulsa fallback before OneCall loads
function computeSolarRiseSetFallback(dateObj, lat = TULSA_LAT, lon = TULSA_LON) {
  const rad = Math.PI / 180;
  const dayStartUtcMs = Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate());
  const startOfYearMs = Date.UTC(dateObj.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((dayStartUtcMs - startOfYearMs) / 86400000);

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const cosHa =
    Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) -
    Math.tan(lat * rad) * Math.tan(decl);
  const clamped = Math.max(-1, Math.min(1, cosHa));
  const haDeg = Math.acos(clamped) / rad;

  const sunriseUtcMin = 720 - 4 * (lon + haDeg) - eqTime;
  const sunsetUtcMin  = 720 - 4 * (lon - haDeg) - eqTime;

  window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return {
    sunrise: Math.round(dayStartUtcMs / 1000 + sunriseUtcMin * 60),
    sunset:  Math.round(dayStartUtcMs / 1000 + sunsetUtcMin * 60)
  };
}

function buildFallbackDailyEvents(nowSec = Math.floor(Date.now() / 1000)) {
  const days = [];
  for (let offset = -1; offset <= 2; offset++) {
    const d = new Date((nowSec + offset * 86400) * 1000);
    const solar = computeSolarRiseSetFallback(d);
    days.push({
      sunrise: solar.sunrise,
      sunset: solar.sunset,
      moonrise: null,
      moonset: null
    });
  }
  return days;
}

function readCachedDaily() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.daily) && parsed.daily.length > 0) {
      return parsed.daily;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedDaily(daily) {
  try {
    const slim = daily.slice(0, 5).map((d) => ({
      dt: d?.dt || 0,
      sunrise: d?.sunrise || 0,
      sunset: d?.sunset || 0,
      moonrise: d?.moonrise || 0,
      moonset: d?.moonset || 0,
      moon_phase: typeof d?.moon_phase === 'number' ? d.moon_phase : null
    }));
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), daily: slim }));
  } catch {
    // Ignore storage errors
  }
}

export function findNextSunMoonEvents(dailyList, nowSec = Math.floor(Date.now() / 1000)) {
  const days = Array.isArray(dailyList) && dailyList.length > 0
    ? dailyList
    : buildFallbackDailyEvents(nowSec);

  const pickEarliestFuture = (field) => {
    const future = days
      .map((d) => Number(d?.[field] || 0))
      .filter((ts) => Number.isFinite(ts) && ts > nowSec)
      .sort((a, b) => a - b);
    if (future.length > 0) return future[0];

    // If cached daily array slightly trailed behind midnight, project +24h (+50m lunar shift for moon)
    const latestKnown = days
      .map((d) => Number(d?.[field] || 0))
      .filter((ts) => Number.isFinite(ts) && ts > 0)
      .sort((a, b) => b - a)[0];
    if (latestKnown) {
      const stepSec = field.startsWith('moon') ? 89424 : 86400; // ~24h 50m24s lunar day vs 24h solar day
      let projected = latestKnown;
      while (projected <= nowSec) projected += stepSec;
      return projected;
    }
    return null;
  };

  let nextSunrise    = pickEarliestFuture('sunrise');
  let nextSunset     = pickEarliestFuture('sunset');
  const nextMoonrise = pickEarliestFuture('moonrise');
  const nextMoonset  = pickEarliestFuture('moonset');

  if (!nextSunrise || !nextSunset) {
    const fb = buildFallbackDailyEvents(nowSec);
    if (!nextSunrise) {
      nextSunrise = fb.map((d) => d.sunrise).filter((ts) => ts > nowSec).sort((a, b) => a - b)[0] || null;
    }
    if (!nextSunset) {
      nextSunset = fb.map((d) => d.sunset).filter((ts) => ts > nowSec).sort((a, b) => a - b)[0] || null;
    }
  }

  window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return {
    sunrise:  nextSunrise,
    sunset:   nextSunset,
    moonrise: nextMoonrise,
    moonset:  nextMoonset
  };
}

export function initSunMoonFillersModule({
  enabled = true,
  weatherAppUrl = 'https://randymillerportfolio.com/weather/',
  loopSec = 208,
  speedMult = 0.5,
  loopPauseSec = 3.0,
  sunVisibleRadiusFrac = 0.67,
  sunUseMovie = true,
  staggerPasses = true,
  desktopOrbHeight = '222%',
  mobileOrbHeight = '222%',
  desktopSunOffsetX = '0.75vw',
  mobileSunOffsetX = '0.75vw',
  desktopMoonOffsetX = '0vw',
  mobileMoonOffsetX = '0vw',
  sunInnerScale = '108%',
  sunOpacity = 0.88,
  moonOpacity = 0.82,
  moonDiscMatch = 0.72,
  moonColor = '#ffffff',
  moonImageOffset = 0,
  destinyScaleEnabled = true,
  startMinScale = 0.30,
  startMaxScale = 1.00,
  destinyMinScale = 0.50,
  destinyMaxScale = 1.50,
  smallBias = 1.0,
  startStaggerSec = 1.5,
  starsEnabled = true,
  starDensity = '100%',
  moonPhaseStarsEnabled = true,
  moonNewStarDensity = '500%',
  moonFullStarDensity = '200%',
  starMinAlpha = 0.16,
  starMaxAlpha = 0.92,
  starSpeedRatio = 1.65,
  sunMaskInnerFrac = 0.54,
  sunMaskOuterFrac = 0.78,
  moonMaskRadiusFrac = 0.48,
  desktopStarMinSize = '0.07vw',
  desktopStarMaxSize = '0.18vw',
  mobileStarMinSize = '0.14vw',
  mobileStarMaxSize = '0.36vw',
  imminentRedEnabled = true,
  imminentWindowMin = 30,
  moduleBgTint = 'rgba(255, 255, 255, 0.04)',
  orbOverTimeChance = 0.15
} = {}) {
  const specs = [
    {
      key:        'sunrise',
      kind:       'sun',
      direction:  'rise', // bottom off-camera -> top off-camera
      phaseShift: 0.16,
      cellId:     'msdCellFillerSunrise',
      moduleId:   'msdModuleFillerSunrise',
      canvasId:    'msdFillerSunriseCanvas',
      ghostAmpmId: 'msdFillerSunriseGhostAmpm',
      hmId:        'msdFillerSunriseHm',
      ampmId:      'msdFillerSunriseAmpm',
      titleId:    'msdFillerSunriseTitle',
      fullTitle:  'NEXT SUNRISE',
      shortTitle: 'SUNRISE'
    },
    {
      key:        'sunset',
      kind:       'sun',
      direction:  'set',  // top off-camera -> bottom off-camera
      phaseShift: 0.36,
      cellId:     'msdCellFillerSunset',
      moduleId:   'msdModuleFillerSunset',
      canvasId:    'msdFillerSunsetCanvas',
      ghostAmpmId: 'msdFillerSunsetGhostAmpm',
      hmId:        'msdFillerSunsetHm',
      ampmId:      'msdFillerSunsetAmpm',
      titleId:    'msdFillerSunsetTitle',
      fullTitle:  'NEXT SUNSET',
      shortTitle: 'SUNSET'
    },
    {
      key:        'moonrise',
      kind:       'moon',
      direction:  'rise', // bottom off-camera -> top off-camera
      phaseShift: 0.60,
      cellId:     'msdCellFillerMoonrise',
      moduleId:   'msdModuleFillerMoonrise',
      canvasId:    'msdFillerMoonriseCanvas',
      ghostAmpmId: 'msdFillerMoonriseGhostAmpm',
      hmId:        'msdFillerMoonriseHm',
      ampmId:      'msdFillerMoonriseAmpm',
      titleId:    'msdFillerMoonriseTitle',
      fullTitle:  'NEXT MOONRISE',
      shortTitle: 'MOONRISE'
    },
    {
      key:        'moonset',
      kind:       'moon',
      direction:  'set',  // top off-camera -> bottom off-camera
      phaseShift: 0.80,
      cellId:     'msdCellFillerMoonset',
      moduleId:   'msdModuleFillerMoonset',
      canvasId:    'msdFillerMoonsetCanvas',
      ghostAmpmId: 'msdFillerMoonsetGhostAmpm',
      hmId:        'msdFillerMoonsetHm',
      ampmId:      'msdFillerMoonsetAmpm',
      titleId:    'msdFillerMoonsetTitle',
      fullTitle:  'NEXT MOONSET',
      shortTitle: 'MOONSET'
    }
  ];

  let latestDaily = readCachedDaily();
  let sunSizzleProvider = null;
  let cachedStillSunImg = null;

  // Shared offscreen buffers for Sun crossfade & optional Moon color tint
  const sunBlendCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const sunBlendCtx    = sunBlendCanvas ? sunBlendCanvas.getContext('2d', { alpha: false }) : null;
  const moonTintCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const moonTintCtx    = moonTintCanvas ? moonTintCanvas.getContext('2d') : null;
  let cachedMoonSrc    = '';
  let cachedMoonImg    = null;
  let cachedTintedKey  = '';
  let cachedMoonVisR   = 0.48; // Measured visible vertical half-span fraction of 2moonXX.png (0..0.5)

  const measureMoonVisibleHalfSpan = (img) => {
    try {
      const scanSize = 96;
      const sc = document.createElement('canvas');
      sc.width = scanSize;
      sc.height = scanSize;
      const sctx = sc.getContext('2d');
      if (!sctx) return 0.48;
      sctx.clearRect(0, 0, scanSize, scanSize);
      sctx.drawImage(img, 0, 0, scanSize, scanSize);
      const data = sctx.getImageData(0, 0, scanSize, scanSize).data;
      let minY = scanSize;
      let maxY = -1;
      for (let y = 0; y < scanSize; y++) {
        for (let x = 0; x < scanSize; x++) {
          const a = data[(y * scanSize + x) * 4 + 3];
          if (a >= 18) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxY >= minY) {
        const halfExtent = Math.max(0.5 - minY / scanSize, (maxY + 1) / scanSize - 0.5);
        return Math.max(0.15, Math.min(0.5, halfExtent));
      }
    } catch (_) {
      // Ignore if canvas read fails
    }
    return 0.48;
  };

  const ensureMoonImage = () => {
    if (typeof document === 'undefined') return null;
    const dateMaskEl = document.getElementById('msdDateMoonMask');
    const desiredSrc = dateMaskEl?.dataset?.moonSrc || getFallbackMoonPhaseSrc(moonImageOffset);
    if (desiredSrc && desiredSrc !== cachedMoonSrc) {
      cachedMoonSrc = desiredSrc;
      cachedTintedKey = '';
      const img = new Image();
      img.onload = () => {
        cachedMoonVisR = measureMoonVisibleHalfSpan(img);
        cachedMoonImg = img;
      };
      img.src = desiredSrc;
    }
    return cachedMoonImg && cachedMoonImg.complete && cachedMoonImg.naturalWidth > 0
      ? cachedMoonImg
      : null;
  };

  const getTintedMoonDrawable = (moonImg) => {
    const cleanColor = String(moonColor || '#ffffff').trim().toLowerCase();
    if (!cleanColor || cleanColor === '#ffffff' || cleanColor === '#fff' || cleanColor === 'white' || !moonTintCtx) {
      return moonImg;
    }
    const key = `${cachedMoonSrc}::${cleanColor}`;
    if (cachedTintedKey !== key) {
      const w = moonImg.naturalWidth || 600;
      const h = moonImg.naturalHeight || 600;
      moonTintCanvas.width  = w;
      moonTintCanvas.height = h;
      moonTintCtx.clearRect(0, 0, w, h);
      moonTintCtx.globalCompositeOperation = 'source-over';
      moonTintCtx.drawImage(moonImg, 0, 0, w, h);
      moonTintCtx.globalCompositeOperation = 'source-in';
      moonTintCtx.fillStyle = moonColor;
      moonTintCtx.fillRect(0, 0, w, h);
      cachedTintedKey = key;
    }
    return moonTintCanvas;
  };

  const safeOrbOverChance = Math.max(0, Math.min(1, Number(orbOverTimeChance) ?? 0.15));
  let forceMoonOverTest = null; // null = random 15%, true/false = test override

  const rollOrbOverTime = (kind) => {
    if (kind !== 'moon') return false; // Sun always stays under time digits in 'lighten' mode
    if (typeof forceMoonOverTest === 'boolean') return forceMoonOverTest;
    return Math.random() < safeOrbOverChance;
  };

  const uiEntries = specs.map((s, idx) => {
    const cellEl   = typeof document !== 'undefined' ? document.getElementById(s.cellId) : null;
    const modEl    = typeof document !== 'undefined' ? document.getElementById(s.moduleId) : null;
    const canvasEl = typeof document !== 'undefined' ? document.getElementById(s.canvasId) : null;
    const ctx      = canvasEl ? canvasEl.getContext('2d', { alpha: false }) : null;
    let orbCanvasEl = null;
    let orbCtx      = null;
    if (modEl && typeof document !== 'undefined') {
      orbCanvasEl = document.createElement('canvas');
      orbCanvasEl.className = 'msd-sunmoon-orb-canvas';
      orbCanvasEl.setAttribute('aria-hidden', 'true');
      modEl.appendChild(orbCanvasEl);
      orbCtx = orbCanvasEl.getContext('2d', { alpha: true });
    }
    if (modEl && weatherAppUrl) {
      modEl.title = `${s.fullTitle} — Open Weather App`;
      modEl.addEventListener('click', () => {
        window.location.href = weatherAppUrl;
      });
    }
    window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return {
      ...s,
      idx,
      seed: (idx + 1) * 9973 + 137,
      stars: [],
      starsCount: -1,
      passStartMs: null,
      passIndex: 0,
      startScale: 1.0,
      endScale: 1.0,
      cellEl,
      modEl,
      canvasEl,
      ctx,
      orbCanvasEl,
      orbCtx
    };
  });

  const rollScaleInRange = (minVal, maxVal, avoidScale = null) => {
    const lo = Math.max(0.02, Math.min(4.0, Number(minVal) || 0.30));
    const hi = Math.max(lo, Math.min(4.0, Number(maxVal) || 1.00));
    if (hi - lo < 0.01) return lo;
    // smallBias > 1 skews rolls toward the small end (more tiny orbs); the max size stays reachable
    const bias = Math.max(1, Number(smallBias) || 1);
    const roll = () => lo + Math.pow(Math.random(), bias) * (hi - lo);
    let pick = roll();
    if (typeof avoidScale === 'number' && hi - lo >= 0.35) {
      for (let i = 0; i < 6 && Math.abs(pick - avoidScale) < 0.18; i++) {
        pick = roll();
      }
    }
    return pick;
  };

  const isEntryVisible = (entry) =>
    Boolean(
      entry.cellEl &&
      entry.canvasEl &&
      entry.ctx &&
      !entry.cellEl.classList.contains('is-hidden') &&
      entry.cellEl.style.display !== 'none'
    );

  let rafId = null;
  const animOriginMs = typeof performance !== 'undefined' ? performance.now() : 0;

  const paintVisibleCanvases = (nowMs = performance.now()) => {
    rafId = null;
    if (!enabled || (typeof document !== 'undefined' && document.hidden)) return;

    const visibleEntries = uiEntries.filter(isEntryVisible);
    if (visibleEntries.length === 0) return; // Zero CPU/GPU when no gap-filler popups are active!

    const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
    const orbHeightFrac = parsePctToFrac(isDesktop ? desktopOrbHeight : mobileOrbHeight, 222);
    const innerScaleFrac = parsePctToFrac(sunInnerScale, 108);
    const sunOffsetXPx = parseVwToPx(isDesktop ? desktopSunOffsetX : mobileSunOffsetX);
    const moonOffsetXPx = parseVwToPx(isDesktop ? desktopMoonOffsetX : mobileMoonOffsetX);

    // Uniform physical drift velocity in cell-heights/sec (20c reference = (1 + orbHeightFrac) / loopSec * speedMult),
    // while off-camera pause stays FIXED at loopPauseSec (~3s) so zero multi-minute black gap ever occurs!
    const safeRefLoopSec = Math.max(2, Number(loopSec) || 208);
    const safeSpeedMult  = Math.max(0.05, Number(speedMult) || 0.5);
    const cellHeightsPerSec = ((1 + orbHeightFrac) / safeRefLoopSec) * safeSpeedMult;
    const safePauseMs = Math.max(0, Number(loopPauseSec) || 3.0) * 1000;
    const safeSunVisFrac = Math.max(0.35, Math.min(1.0, Number(sunVisibleRadiusFrac) || 0.67));

    const rootStyles = typeof getComputedStyle === 'function' && document.documentElement
      ? getComputedStyle(document.documentElement)
      : null;
    const bgTop = rootStyles?.getPropertyValue('--msd-bg-color-top').trim() || 'hsl(270, 40%, 16%)';
    const bgBot = rootStyles?.getPropertyValue('--msd-bg-color-bottom').trim() || 'hsl(270, 40%, 6%)';
    const fixedBgEl = document.getElementById('fixed-bg');
    const bgRect = fixedBgEl
      ? fixedBgEl.getBoundingClientRect()
      : { top: 0, height: (typeof window !== 'undefined' && window.innerHeight) || 800 };

    // Prepare shared Sun composite once per frame if any Sun filler is visible
    let sunDrawable = null;
    const needSun = visibleEntries.some((e) => e.kind === 'sun');
    if (needSun && sunSizzleProvider?.getFrameState) {
      const { currentImg, prevImg, fadeT } = sunSizzleProvider.getFrameState();
      if (currentImg) {
        if (!sunUseMovie) {
          if (!cachedStillSunImg) cachedStillSunImg = currentImg;
          sunDrawable = cachedStillSunImg;
        } else if (fadeT < 1 && prevImg && sunBlendCtx) {
          const bw = currentImg.naturalWidth || 600;
          const bh = currentImg.naturalHeight || 600;
          if (sunBlendCanvas.width !== bw || sunBlendCanvas.height !== bh) {
            sunBlendCanvas.width  = bw;
            sunBlendCanvas.height = bh;
          }
          sunBlendCtx.globalCompositeOperation = 'source-over';
          sunBlendCtx.globalAlpha = 1;
          sunBlendCtx.drawImage(prevImg, 0, 0, bw, bh);
          sunBlendCtx.globalAlpha = fadeT;
          sunBlendCtx.drawImage(currentImg, 0, 0, bw, bh);
          sunDrawable = sunBlendCanvas;
        } else {
          sunDrawable = currentImg;
        }
      }
    }

    // Prepare shared Moon image & continuous lunar illumination once per frame if any Moon filler is visible
    const needMoon = visibleEntries.some((e) => e.kind === 'moon');
    const rawMoonImg = needMoon ? ensureMoonImage() : null;
    const moonDrawable = rawMoonImg ? getTintedMoonDrawable(rawMoonImg) : null;
    const baseStarMult = parseDensityPctToMult(starDensity, 100);
    const moonIllumFrac = needMoon && moonPhaseStarsEnabled
      ? getContinuousMoonIllumination(latestDaily, Date.now())
      : 1;
    const moonNewMult  = parseDensityPctToMult(moonNewStarDensity, 500);
    const moonFullMult = parseDensityPctToMult(moonFullStarDensity, 200);
    const moonLunarMult = moonPhaseStarsEnabled
      ? (moonNewMult + (moonFullMult - moonNewMult) * moonIllumFrac)
      : moonFullMult;

    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2.5);

    for (const entry of visibleEntries) {
      const { canvasEl, ctx, orbCanvasEl, orbCtx, kind, direction, phaseShift } = entry;
      const cRect = canvasEl.getBoundingClientRect();
      const cssW  = cRect.width;
      const cssH  = cRect.height;
      if (cssW < 2 || cssH < 2) continue;

      const pxW = Math.max(2, Math.round(cssW * dpr));
      const pxH = Math.max(2, Math.round(cssH * dpr));
      if (canvasEl.width !== pxW || canvasEl.height !== pxH) {
        canvasEl.width  = pxW;
        canvasEl.height = pxH;
      }
      if (orbCanvasEl && (orbCanvasEl.width !== pxW || orbCanvasEl.height !== pxH)) {
        orbCanvasEl.width  = pxW;
        orbCanvasEl.height = pxH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Paint exact viewport-aligned slice of MSD's fixed page gradient + card frost tint
      const gradY0 = bgRect.top - cRect.top;
      const gradY1 = gradY0 + Math.max(100, bgRect.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const grad = ctx.createLinearGradient(0, gradY0, 0, gradY1);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(1, bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      if (moduleBgTint) {
        ctx.fillStyle = moduleBgTint;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      // 2. Compute exact visible travel distance, dynamic 50%..150% circle-center destiny scale,
      //    and fixed off-camera pause (zero dead black gap and zero premature clipping at 150%!)
      const baseOrbDia   = cssH * orbHeightFrac;
      const baseImgSize  = baseOrbDia * innerScaleFrac;
      const safeMatch    = Math.max(0.2, Number(moonDiscMatch) || 0.72);
      const baseMoonSize = baseOrbDia * safeMatch;

      const safeSunInnerFrac = Math.max(0.1, Math.min(0.95, Number(sunMaskInnerFrac) || 0.54));
      const safeSunOuterFrac = Math.max(safeSunInnerFrac + 0.04, Math.min(1.1, Number(sunMaskOuterFrac) || 0.78));
      const safeMoonMaskFrac = Math.max(0.15, Math.min(0.55, Number(moonMaskRadiusFrac) || 0.48));

      const baseSunOuterMaskR  = (baseImgSize * 0.5) * safeSunOuterFrac;
      const baseMoonMaskRadius = baseMoonSize * safeMoonMaskFrac;

      // Base (1.0x) visible/mask radius from circle center
      const baseVisRadiusPx = kind === 'sun'
        ? Math.max((baseImgSize * 0.5) * safeSunVisFrac, baseSunOuterMaskR)
        : Math.max(baseMoonSize * cachedMoonVisR, baseMoonMaskRadius);

      let isOrbInPass = false;
      let orbCy = -99999;
      let edgeFeather = 0;
      let curScale = 1.0;

      if (!destinyScaleEnabled) {
        const totalTravelCellHeights = (cssH + 2 * baseVisRadiusPx) / Math.max(1, cssH);
        const travelMs = (totalTravelCellHeights / cellHeightsPerSec) * 1000;
        const entryCycleMs = travelMs + safePauseMs;
        const staggerDelayMs = staggerPasses ? Math.max(0, Number(startStaggerSec) || 0) * 1000 * entry.idx : 0;
        const rawElapsed = nowMs - animOriginMs - staggerDelayMs;
        if (rawElapsed >= 0) {
          const elapsedInCycle = rawElapsed % entryCycleMs;
          isOrbInPass = elapsedInCycle <= travelMs;
          if (isOrbInPass) {
            const p = elapsedInCycle / Math.max(1, travelMs);
            edgeFeather = p < 0.025 ? p / 0.025 : (p > 0.975 ? (1 - p) / 0.025 : 1);
            const startY = direction === 'rise' ? cssH + baseVisRadiusPx : -baseVisRadiusPx;
            const endY   = direction === 'rise' ? -baseVisRadiusPx : cssH + baseVisRadiusPx;
            orbCy        = startY + (endY - startY) * p;
          }
        }
      } else {
        if (entry.passStartMs === null) {
          const staggerDelayMs = staggerPasses ? Math.max(0, Number(startStaggerSec) || 0) * 1000 * entry.idx : 0;
          entry.passIndex   = 0;
          entry.orbOverTime = rollOrbOverTime(kind);
          entry.modEl?.classList.toggle('is-orb-over-time', entry.orbOverTime);
          entry.startScale  = rollScaleInRange(startMinScale, startMaxScale);
          entry.endScale    = rollScaleInRange(destinyMinScale, destinyMaxScale, entry.startScale);
          entry.passStartMs = nowMs + staggerDelayMs;
        }

        const computePassBounds = () => {
          const s0 = entry.startScale;
          const s1 = entry.endScale;
          // Begins JUST out of sight at s0 (30%..100%) and travels to the other side JUST out of sight at s1 (50%..150%)!
          const yStart = direction === 'rise' ? cssH + baseVisRadiusPx * s0 : -baseVisRadiusPx * s0;
          const yEnd   = direction === 'rise' ? -baseVisRadiusPx * s1 : cssH + baseVisRadiusPx * s1;
          const distPx = Math.max(1, Math.abs(yEnd - yStart));
          const activeMs = ((distPx / Math.max(1, cssH)) / cellHeightsPerSec) * 1000;
          window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return { yStart, yEnd, activeMs };
        };

        let bounds = computePassBounds();
        let elapsed = nowMs - entry.passStartMs;
        if (elapsed >= bounds.activeMs + safePauseMs) {
          const overshoot = elapsed - (bounds.activeMs + safePauseMs);
          entry.passIndex += 1;
          entry.orbOverTime = rollOrbOverTime(kind);
          entry.modEl?.classList.toggle('is-orb-over-time', entry.orbOverTime);
          entry.startScale  = rollScaleInRange(startMinScale, startMaxScale);
          entry.endScale    = rollScaleInRange(destinyMinScale, destinyMaxScale, entry.startScale);
          entry.passStartMs = nowMs - (overshoot < 2000 ? overshoot : 0);
          bounds = computePassBounds();
          elapsed = Math.max(0, nowMs - entry.passStartMs);
        }

        isOrbInPass = elapsed >= 0 && elapsed <= bounds.activeMs;
        if (isOrbInPass) {
          const u = Math.max(0, Math.min(1, elapsed / Math.max(1, bounds.activeMs)));
          curScale = entry.startScale + (entry.endScale - entry.startScale) * u;
          orbCy    = bounds.yStart + (bounds.yEnd - bounds.yStart) * u;
          const enterFeather = u < 0.025 ? u / 0.025 : 1;
          const exitFeather  = u > 0.975 ? (1 - u) / 0.025 : 1;
          edgeFeather = Math.min(enterFeather, exitFeather);
        }
      }

      // Scale optical X-offset proportionally with curScale so the visible Sun/Moon disc stays
      // 100% centered on the cell's centerline at every scale from 30% up to 150%!
      const orbCx = cssW * 0.5 + (kind === 'sun' ? sunOffsetXPx * curScale : moonOffsetXPx * curScale);

      const orbDia   = baseOrbDia * curScale;
      const imgSize  = baseImgSize * curScale;
      const moonSize = baseMoonSize * curScale;
      const sunInnerMaskR  = (imgSize * 0.5) * safeSunInnerFrac;
      const sunOuterMaskR  = (imgSize * 0.5) * safeSunOuterFrac;
      const moonMaskRadius = moonSize * safeMoonMaskFrac;

      // 3. Contrary-Drifting Starfield (strictly occulted wherever the Sun or Moon is!)
      //    - Sun spares always use 100% baseline * MSD_SUNMOON_STAR_DENSITY.
      //    - Moon spares slide continuously between MSD_SUNMOON_MOON_NEW_STAR_DENSITY (500% at New Moon)
      //      and MSD_SUNMOON_MOON_FULL_STAR_DENSITY (200% at Full Moon) based on live lunar illumination!
      const effectiveMult = kind === 'moon' ? (baseStarMult * moonLunarMult) : baseStarMult;
      const exactStarCount = starsEnabled
        ? Math.max(0, Math.min(1200, BASELINE_100_PCT_STAR_COUNT * effectiveMult))
        : 0;
      const targetStarCount = Math.ceil(exactStarCount);
      const trailingStarAlphaScale = exactStarCount - Math.floor(exactStarCount);
      if (targetStarCount > 0) {
        if (entry.starsCount !== targetStarCount) {
          entry.stars = buildStarfield(targetStarCount, entry.seed);
          entry.starsCount = targetStarCount;
        }

        const minStarDia = Math.max(0.8, parseVwToPx(isDesktop ? desktopStarMinSize : mobileStarMinSize));
        const maxStarDia = Math.max(minStarDia, parseVwToPx(isDesktop ? desktopStarMaxSize : mobileStarMaxSize));
        const minA = Math.max(0, Math.min(1, Number(starMinAlpha) || 0.16));
        const maxA = Math.max(minA, Math.min(1, Number(starMaxAlpha) || 0.92));
        const safeStarRatio = Math.max(0, Number(starSpeedRatio) ?? 0.55);

        // Contrary direction: when Sun/Moon rises UP (-y), stars drift DOWN (+y); when setting DOWN (+y), stars drift UP (-y)
        // Decoupled from speedMult so tuning MSD_SUNMOON_SPEED never unexpectedly accelerates the starfield!
        const starDirSign = direction === 'rise' ? 1 : -1;
        const starBaseHeightsPerSec = (1 + orbHeightFrac) / safeRefLoopSec;
        const starPxPerMs = (starBaseHeightsPerSec * cssH * safeStarRatio) / 1000;
        const padPx = maxStarDia + 2;
        const wrapH = cssH + padPx * 2;
        const continuousShiftPx = (nowMs - animOriginMs) * starPxPerMs * starDirSign;

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';

        // Moon requires a razor-sharp circular occultation mask (hides stars behind BOTH lit & dark lunar halves!)
        if (kind === 'moon' && isOrbInPass && moonDrawable) {
          ctx.beginPath();
          ctx.rect(0, 0, cssW, cssH);
          ctx.arc(orbCx, orbCy, moonMaskRadius, 0, Math.PI * 2, true);
          ctx.clip('evenodd');
        }

        const hasSunMask = kind === 'sun' && isOrbInPass && Boolean(sunDrawable);

        for (let si = 0; si < entry.stars.length; si++) {
          const st = entry.stars[si];
          const sx = st.xFrac * cssW;
          const sy = (((st.yFrac * wrapH + continuousShiftPx) % wrapH) + wrapH) % wrapH - padPx;
          const starR = (minStarDia + (maxStarDia - minStarDia) * st.sizeT) * 0.5;
          if (sy + starR < 0 || sy - starR > cssH) continue;

          let starAlpha = minA + (maxA - minA) * st.lumT;
          if (trailingStarAlphaScale > 0 && si === targetStarCount - 1) {
            starAlpha *= trailingStarAlphaScale;
            if (starAlpha < 0.008) continue;
          }

          // Sun requires a soft-focus radial mask so stars melt away smoothly as they enter the solar corona
          if (hasSunMask) {
            const dist = Math.hypot(sx - orbCx, sy - orbCy);
            if (dist <= sunInnerMaskR) continue; // 100% blocked inside Sun & inner corona
            if (dist < sunOuterMaskR) {
              const t = (dist - sunInnerMaskR) / Math.max(1, sunOuterMaskR - sunInnerMaskR);
              const smoothVis = t * t * (3 - 2 * t); // Hermite smoothstep
              // Blend mask smoothly with edgeFeather at extreme entry/exit
              const maskFactor = 1 - (1 - smoothVis) * edgeFeather;
              starAlpha *= maskFactor;
              if (starAlpha < 0.008) continue;
            }
          }

          ctx.fillStyle = `rgba(${st.rgb}, ${starAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, starR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 4. Composite rising/setting Sun Sizzle movie or Moon Phase photo in front of the occulted starfield
      //    (40% of passes draw the orb on orbCanvasEl at z-index: 3 so it eclipses the time numbers as it passes!)
      if (orbCtx && orbCanvasEl) {
        orbCtx.clearRect(0, 0, orbCanvasEl.width, orbCanvasEl.height);
      }

      if (isOrbInPass) {
        if (kind === 'sun' && sunDrawable) {
          // Sun always stays under time digits in crisp 'lighten' blend
          const clipRadius = orbDia * 0.5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(orbCx, orbCy, clipRadius, 0, Math.PI * 2);
          ctx.clip();
          ctx.globalCompositeOperation = 'lighten';
          ctx.globalAlpha = Math.max(0, Math.min(1, Number(sunOpacity) || 0.88)) * edgeFeather;
          ctx.drawImage(sunDrawable, orbCx - imgSize * 0.5, orbCy - imgSize * 0.5, imgSize, imgSize);
          ctx.restore();
        } else if (kind === 'moon' && moonDrawable) {
          const drawOnTop = Boolean(entry.orbOverTime && orbCtx);
          const targetCtx = drawOnTop ? orbCtx : ctx;
          if (drawOnTop) {
            targetCtx.save();
            targetCtx.scale(dpr, dpr);
          }
          targetCtx.save();
          targetCtx.globalCompositeOperation = 'source-over';
          targetCtx.globalAlpha = Math.max(0, Math.min(1, Number(moonOpacity) || 0.82)) * edgeFeather;
          targetCtx.drawImage(moonDrawable, orbCx - moonSize * 0.5, orbCy - moonSize * 0.5, moonSize, moonSize);
          targetCtx.restore();
          if (drawOnTop) {
            targetCtx.restore();
          }
        }
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(paintVisibleCanvases);
  };

  const kickAnimation = () => {
    if (!enabled || rafId !== null || (typeof document !== 'undefined' && document.hidden)) return;
    if (uiEntries.some(isEntryVisible)) {
      rafId = requestAnimationFrame(paintVisibleCanvases);
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        kickAnimation();
      }
    });
  }

  const renderAll = () => {
    if (!enabled) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = Math.max(1, Number(imminentWindowMin) || 30) * 60;
    const nextEvents = findNextSunMoonEvents(latestDaily, nowSec);

    // Fill-in priority = nearest upcoming event first (soonest sunrise / sunset / moonrise / moonset).
    // Rank is stamped on each cell (data-fill-rank) for the grid packer; repack only when the order changes.
    const ranked = specs
      .map((s, i) => {
        const t = nextEvents[s.key];
        window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return { s, i, t: typeof t === 'number' && t > nowSec ? t : Infinity };
      })
      .sort((a, b) => a.t - b.t || a.i - b.i);
    let orderChanged = false;
    ranked.forEach(({ s }, rank) => {
      const cell = document.getElementById(s.cellId);
      if (cell && cell.dataset.fillRank !== String(rank)) {
        cell.dataset.fillRank = String(rank);
        orderChanged = true;
      }
    });
    if (orderChanged && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('msd:sunmoon-order'));
    }

    specs.forEach((s) => {
      const modEl       = document.getElementById(s.moduleId);
      const ghostAmpmEl = document.getElementById(s.ghostAmpmId);
      const hmEl        = document.getElementById(s.hmId);
      const ampmEl      = document.getElementById(s.ampmId);
      const titleEl     = document.getElementById(s.titleId);
      const eventSec = nextEvents[s.key];
      const { hm, ampm } = formatTulsaHmAmpm(eventSec);
      if (ghostAmpmEl) ghostAmpmEl.textContent = ampm;
      if (hmEl) hmEl.textContent = hm;
      if (ampmEl) ampmEl.textContent = ampm;
      if (modEl) {
        const diffSec = typeof eventSec === 'number' && eventSec > 0 ? eventSec - nowSec : Infinity;
        const isImminent = Boolean(imminentRedEnabled && diffSec > 0 && diffSec <= windowSec);
        modEl.classList.toggle('is-imminent-red', isImminent);
      }
      if (titleEl) {
        if (typeof window.msdFitCellTitle === 'function') {
          window.msdFitCellTitle(titleEl, {
            maxLines: 1,
            fullText: s.fullTitle,
            rawText: s.shortTitle
          });
        } else {
          titleEl.textContent = s.fullTitle;
        }
      }
    });
    kickAnimation();
  };

  const updateFromOneCall = (oneCallData) => {
    if (Array.isArray(oneCallData?.daily) && oneCallData.daily.length > 0) {
      latestDaily = oneCallData.daily;
      writeCachedDaily(latestDaily);
    }
    renderAll();
  };

  const fetchSharedOneCallIfNeeded = async () => {
    if (!enabled) return;
    const hasMoon = Array.isArray(latestDaily) && latestDaily.some((d) => d?.moonrise || d?.moonset);
    if (hasMoon) return;
    try {
      const res = await fetch(
        `${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.daily) && json.daily.length > 0) {
          updateFromOneCall(json);
        }
      }
    } catch {
      // Silent fallback; tulsa-temp.js also pushes rawData
    }
  };

  if (enabled) {
    renderAll();
    fetchSharedOneCallIfNeeded();
    setInterval(renderAll, 15 * 1000);
  }

  window.msdMoonOverTimeTest = (force) => {
    forceMoonOverTest = typeof force === 'boolean' ? force : null;
    uiEntries.forEach((e) => {
      if (e.kind === 'moon') {
        e.orbOverTime = rollOrbOverTime(e.kind);
        e.modEl?.classList.toggle('is-orb-over-time', e.orbOverTime);
      }
    });
    return forceMoonOverTest;
  };

  return {
    updateFromOneCall,
    refreshTitles: renderAll,
    kickAnimation,
    attachSunSizzle(controller) {
      sunSizzleProvider = controller || null;
      kickAnimation();
    }
  };
}
