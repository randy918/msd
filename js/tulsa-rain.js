// =============================================================================
// 🌧️ TULSA-RAIN.JS - Spontaneous Imminent Rain Popup Cell (Next 8 Hours)
// Mirrors Weather 4.0's rain-forecast-banner 8-hour rain squares + side-scroller
// light / moderate / heavy rain backgrounds (0 extra OneCall API asks).
//   - Scans Tulsa OneCall hourly[0..7] (from start of current clock hour)
//   - Leftmost current-hour slot displays "Now"; future hours display "8:00pm"
//   - Amount formatted without leading zero: ".08"", ".31"", "1.25""
//   - Auto-pops up ONLY when rain >= minInches is active/forecast within 8 hrs;
//     hides completely when dry over the next 8 hours.
// =============================================================================

const TULSA_LAT = 36.10336;
const TULSA_LON = -95.92734;
const ONECALL_PROXY_URL = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const TULSA_TZ = 'America/Chicago';
const CACHE_KEY = 'msd_tulsa_rain_cache_v1';
const MAX_CACHE_AGE_MS = 30 * 60 * 1000; // 30 minutes

function formatTulsaHourLabel(dtSec, isCurrentHour) {
  if (isCurrentHour) return 'Now';
  try {
    const d = new Date(dtSec * 1000);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TULSA_TZ,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).formatToParts(d);
    const hour = parts.find((p) => p.type === 'hour')?.value || '12';
    const minute = parts.find((p) => p.type === 'minute')?.value || '00';
    const dayPeriod = (parts.find((p) => p.type === 'dayPeriod')?.value || 'pm').toLowerCase();
    return `${hour}:${minute}${dayPeriod}`;
  } catch {
    const d = new Date(dtSec * 1000);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${m}${ampm}`;
  }
}

export function formatRainInchesDisplay(inches) {
  const safe = typeof inches === 'number' && Number.isFinite(inches) ? Math.max(0, inches) : 0;
  return `${safe.toFixed(2).replace(/^0+/, '')}"`;
}

function classifyRainIntensity(inches, weatherEntry, modMinInches, heavyMinInches) {
  // 1. Rate-based tier (NWS / AMS hourly rainfall thresholds: <0.10" light, 0.10-0.29" moderate, >=0.30" heavy)
  let rateTier = 0; // 0 = light, 1 = moderate, 2 = heavy
  if (inches >= heavyMinInches) {
    rateTier = 2;
  } else if (inches >= modMinInches) {
    rateTier = 1;
  }

  // 2. OpenWeather condition-based tier (matches Weather 4.0 side-scroller description mapping)
  let condTier = 0;
  const id = Number(weatherEntry?.id || 0);
  const desc = String(weatherEntry?.description || '').toLowerCase();
  if (
    id === 502 ||
    id === 503 ||
    id === 504 ||
    id === 522 ||
    id === 202 ||
    desc.includes('heavy') ||
    desc.includes('extreme')
  ) {
    condTier = 2;
  } else if (
    id === 501 ||
    id === 521 ||
    id === 201 ||
    desc.includes('moderate')
  ) {
    condTier = 1;
  }

  const finalTier = Math.max(rateTier, condTier);
  if (finalTier >= 2) return 'heavy';
  if (finalTier === 1) return 'moderate';
  return 'light';
}

function readCachedRainState() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > MAX_CACHE_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedRainState(state) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...state, ts: Date.now() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function findMostImminentRainSlot(
  oneCallData,
  {
    lookaheadHours = 8,
    minInches = 0.05,
    moderateMinInches = 0.10,
    heavyMinInches = 0.30
  } = {}
) {
  if (!oneCallData || typeof oneCallData !== 'object') return null;

  const nowMs = Date.now();
  const currentHourStartSec = Math.floor(nowMs / 3600000) * 3600;
  const hourly = Array.isArray(oneCallData.hourly) ? oneCallData.hourly : [];
  const windowHours = hourly
    .filter((h) => (h?.dt || 0) >= currentHourStartSec)
    .slice(0, Math.max(1, lookaheadHours));

  const curr = oneCallData.current || null;
  const currRainMm =
    curr?.rain && typeof curr.rain === 'object' && typeof curr.rain['1h'] === 'number'
      ? curr.rain['1h']
      : typeof curr?.rain === 'number'
        ? curr.rain
        : 0;
  const currWx = Array.isArray(curr?.weather) ? curr.weather[0] : null;
  const currWxId = Number(currWx?.id || 0);
  const isCurrActivePrecipCode = currWxId >= 200 && currWxId < 600;

  for (let i = 0; i < windowHours.length; i++) {
    const h = windowHours[i];
    const dt = Number(h?.dt || 0);
    const isCurrentHour = Math.abs(dt - currentHourStartSec) < 3600;

    let rainMm =
      h?.rain && typeof h.rain === 'object' && typeof h.rain['1h'] === 'number'
        ? h.rain['1h']
        : typeof h?.rain === 'number'
          ? h.rain
          : 0;

    if (isCurrentHour && currRainMm > rainMm) {
      rainMm = currRainMm;
    }

    const rainInches = rainMm / 25.4;
    const rawPop = typeof h?.pop === 'number' ? h.pop : 0;
    let percent = Math.round(rawPop * 100);

    if (isCurrentHour && rainInches >= minInches && (currRainMm > 0 || isCurrActivePrecipCode)) {
      percent = Math.max(percent, 100);
    }

    const rainDisplay = rainInches >= minInches ? formatRainInchesDisplay(rainInches) : '0"';
    if (percent > 0 && parseFloat(rainDisplay) > 0) {
      const wxEntry = (Array.isArray(h?.weather) && h.weather[0]) || (isCurrentHour ? currWx : null);
      const intensity = classifyRainIntensity(
        rainInches,
        wxEntry,
        moderateMinInches,
        heavyMinInches
      );
      return {
        active: true,
        dt,
        index: i,
        isCurrentHour,
        whenText: formatTulsaHourLabel(dt, isCurrentHour),
        rainInches,
        rainDisplay,
        percent,
        intensity
      };
    }
  }

  return null;
}

export function initTulsaRainModule({
  enabled = true,
  testMode = false,
  testWhen = '8:00pm',
  testInches = 0.08,
  testPercent = 85,
  testIntensity = '', // '' = auto from testInches | 'light' | 'moderate' | 'heavy'
  lookaheadHours = 8,
  minInches = 0.05,
  moderateMinInches = 0.10,
  heavyMinInches = 0.30,
  titleMode = 'intensity-pop', // 'intensity-pop' | 'intensity' | 'static'
  staticTitle = 'TULSA RAIN',
  weatherAppUrl = 'https://randymillerportfolio.com/weather/',
  fadeDurationMs = 650,
  refreshIntervalMs = 60 * 1000,
  onVisibilityChange = null
} = {}) {
  const cellEl   = document.getElementById('msdCellTulsaRain');
  const moduleEl = document.getElementById('msdModuleTulsaRain');
  const whenEl   = document.getElementById('msdTulsaRainWhen');
  const amtEl    = document.getElementById('msdTulsaRainAmount');
  const titleEl  = document.getElementById('msdTulsaRainTitle');

  if (!cellEl || !moduleEl) {
    return { updateFromOneCall() {} };
  }

  let hideTimerId = null;
  let lastVisible = false;

  if (weatherAppUrl) {
    moduleEl.addEventListener('click', () => {
      window.location.href = weatherAppUrl;
    });
  }

  const applyTitle = (slot) => {
    if (!titleEl || !slot) return;
    const tierLabel =
      slot.intensity === 'heavy'
        ? 'HEAVY RAIN'
        : slot.intensity === 'moderate'
          ? 'MODERATE RAIN'
          : 'LIGHT RAIN';
    const shortTierLabel =
      slot.intensity === 'moderate' ? 'MOD RAIN' : tierLabel;

    let fullText = tierLabel;
    let rawText  = shortTierLabel;

    if (titleMode === 'static') {
      fullText = staticTitle || 'TULSA RAIN';
      rawText  = fullText;
    } else if (titleMode === 'intensity-pop' && typeof slot.percent === 'number' && slot.percent > 0) {
      if (slot.isCurrentHour && slot.percent >= 100) {
        fullText = tierLabel;
        rawText  = shortTierLabel;
      } else {
        fullText = `${tierLabel} · ${slot.percent}%`;
        rawText  = `${shortTierLabel} · ${slot.percent}%`;
      }
    }

    if (typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(titleEl, { maxLines: 1, fullText, rawText });
    } else {
      titleEl.textContent = fullText;
    }
  };

  const renderSlot = (slot) => {
    if (!enabled || !slot || !slot.active) {
      if (!cellEl.classList.contains('is-hidden')) {
        cellEl.classList.remove('is-visible');
        cellEl.setAttribute('aria-hidden', 'true');
        if (hideTimerId) clearTimeout(hideTimerId);
        hideTimerId = setTimeout(() => {
          cellEl.classList.add('is-hidden');
          hideTimerId = null;
          if (lastVisible) {
            lastVisible = false;
            if (typeof onVisibilityChange === 'function') onVisibilityChange(false);
          }
        }, fadeDurationMs);
      }
      return;
    }

    if (hideTimerId) {
      clearTimeout(hideTimerId);
      hideTimerId = null;
    }

    if (whenEl) whenEl.textContent = slot.whenText;
    if (amtEl) amtEl.textContent = slot.rainDisplay;

    moduleEl.classList.remove('is-rain-light', 'is-rain-moderate', 'is-rain-heavy');
    moduleEl.classList.add(`is-rain-${slot.intensity || 'light'}`);
    moduleEl.classList.toggle('is-rain-now', Boolean(slot.isCurrentHour));
    moduleEl.title = `${slot.rainDisplay} of ${slot.intensity || 'light'} rain ${slot.isCurrentHour ? 'now' : `at ${slot.whenText}`} — Open Weather App`;

    const wasHidden = cellEl.classList.contains('is-hidden');
    if (wasHidden) {
      cellEl.classList.remove('is-hidden');
      cellEl.setAttribute('aria-hidden', 'false');
      void cellEl.offsetWidth; // Force reflow for gradual opacity fade-in (Rule #5)
      cellEl.classList.add('is-visible');
    } else {
      cellEl.classList.add('is-visible');
    }

    applyTitle(slot);

    if (!lastVisible || wasHidden) {
      lastVisible = true;
      if (typeof onVisibilityChange === 'function') onVisibilityChange(true);
    }
  };

  const buildTestSlot = () => {
    const cleanIn = typeof testInches === 'number' && testInches > 0 ? testInches : 0.08;
    const autoTier = classifyRainIntensity(cleanIn, null, moderateMinInches, heavyMinInches);
    const chosenTier =
      testIntensity === 'light' || testIntensity === 'moderate' || testIntensity === 'heavy'
        ? testIntensity
        : autoTier;
    const cleanWhen = String(testWhen || '8:00pm').trim();
    return {
      active: true,
      dt: Math.floor(Date.now() / 1000),
      index: 0,
      isCurrentHour: cleanWhen.toLowerCase() === 'now',
      whenText: cleanWhen,
      rainInches: cleanIn,
      rainDisplay: formatRainInchesDisplay(cleanIn),
      percent: typeof testPercent === 'number' ? Math.round(testPercent) : 85,
      intensity: chosenTier
    };
  };

  if (!enabled) {
    cellEl.classList.remove('is-visible');
    cellEl.classList.add('is-hidden');
    cellEl.setAttribute('aria-hidden', 'true');
    return { updateFromOneCall() {} };
  }

  if (testMode) {
    renderSlot(buildTestSlot());
  } else {
    // Warm-paint from recent cache if still within current hour window
    const cached = readCachedRainState();
    if (cached && cached.active && cached.slot) {
      const currentHourStartSec = Math.floor(Date.now() / 3600000) * 3600;
      if ((cached.slot.dt || 0) >= currentHourStartSec) {
        const isNow = Math.abs((cached.slot.dt || 0) - currentHourStartSec) < 3600;
        renderSlot({
          ...cached.slot,
          isCurrentHour: isNow,
          whenText: formatTulsaHourLabel(cached.slot.dt, isNow)
        });
      }
    }
  }

  const evaluateOneCall = (oneCallData, source = 'onecall') => {
    if (!enabled) return;
    if (testMode) {
      renderSlot(buildTestSlot());
      return;
    }
    if (!oneCallData || !Array.isArray(oneCallData.hourly)) return;
    const slot = findMostImminentRainSlot(oneCallData, {
      lookaheadHours,
      minInches,
      moderateMinInches,
      heavyMinInches
    });
    if (typeof window !== 'undefined') {
      window.MsdTulsaRainDebug = {
        checkedAt: new Date().toISOString(),
        source,
        hourlyCount: oneCallData.hourly.length,
        slot
      };
    }
    if (slot) {
      console.log(
        `🌧️ MSD Tulsa Rain Popup Check (${source}): ${slot.whenText} | ${slot.rainDisplay} (${slot.intensity}, ${slot.percent}%) -> SHOW`
      );
      writeCachedRainState({ active: true, slot });
      renderSlot(slot);
    } else {
      console.log(`🌧️ MSD Tulsa Rain Popup Check (${source}): dry next ${lookaheadHours}h -> HIDDEN`);
      writeCachedRainState({ active: false, slot: null });
      renderSlot(null);
    }
  };

  let inFlight = false;
  const fetchDirectCheck = async () => {
    if (!enabled || testMode || inFlight) return;
    inFlight = true;
    try {
      const res = await fetch(
        `${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.hourly)) {
          evaluateOneCall(json, 'proxy');
        }
      }
    } catch (_) {
      // Silent fallback; tulsa-temp.js also pushes rawData via updateFromOneCall
    } finally {
      inFlight = false;
    }
  };

  // Kick off an immediate check against the shared GoDaddy 5-min OneCall cache (0 extra OW calls)
  fetchDirectCheck();
  if (refreshIntervalMs > 0) {
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchDirectCheck();
      }
    }, refreshIntervalMs);
  }

  return {
    refresh: fetchDirectCheck,
    updateFromOneCall(oneCallData) {
      evaluateOneCall(oneCallData, 'push');
    }
  };
}
