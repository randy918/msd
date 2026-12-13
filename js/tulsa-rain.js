// =============================================================================
// 🌧️ TULSA-RAIN.JS - Spontaneous 0–4 Horizontal Row-2 Rain Popup Panel (Next 8 Hours)
// Mirrors Weather 4.0's rain-forecast-banner 8-hour rain squares + side-scroller
// light / moderate / heavy rain backgrounds (0 extra OneCall API asks).
//   - Scans Tulsa OneCall hourly[0..7] (from start of current clock hour)
//   - Collects 0–4 qualifying rain hours in chronological order (5+ capped at 4)
//   - Leftmost current-hour slot displays "Now"; future hours display "8:00pm"
//   - Amount formatted without leading zero: ".08"", ".31"", "1.25""
//   - Auto-pops up ONLY when rain >= minInches is active/forecast within 8 hrs;
//     hides all 4 cells completely when dry over the next 8 hours.
// =============================================================================

import { mountPrecipCanvas } from './weather-depictions.js';

const TULSA_LAT = 36.10336;
const TULSA_LON = -95.92734;
const ONECALL_PROXY_URL = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const TULSA_TZ = 'America/Chicago';
const CACHE_KEY = 'msd_tulsa_rain_cache_v2';
const MAX_CACHE_AGE_MS = 30 * 60 * 1000; // 30 minutes

const RAIN_CELL_CONFIGS = [
  {
    cellId:   'msdCellTulsaRain',
    moduleId: 'msdModuleTulsaRain',
    whenId:   'msdTulsaRainWhen',
    amtId:    'msdTulsaRainAmount',
    titleId:  'msdTulsaRainTitle'
  },
  {
    cellId:   'msdCellTulsaRain2',
    moduleId: 'msdModuleTulsaRain2',
    whenId:   'msdTulsaRainWhen2',
    amtId:    'msdTulsaRainAmount2',
    titleId:  'msdTulsaRainTitle2'
  },
  {
    cellId:   'msdCellTulsaRain3',
    moduleId: 'msdModuleTulsaRain3',
    whenId:   'msdTulsaRainWhen3',
    amtId:    'msdTulsaRainAmount3',
    titleId:  'msdTulsaRainTitle3'
  },
  {
    cellId:   'msdCellTulsaRain4',
    moduleId: 'msdModuleTulsaRain4',
    whenId:   'msdTulsaRainWhen4',
    amtId:    'msdTulsaRainAmount4',
    titleId:  'msdTulsaRainTitle4'
  }
];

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

export function findUpcomingRainSlots(
  oneCallData,
  {
    lookaheadHours = 8,
    maxCells = 4,
    minInches = 0.05,
    moderateMinInches = 0.10,
    heavyMinInches = 0.30
  } = {}
) {
  if (!oneCallData || typeof oneCallData !== 'object') return [];
  const cap = Math.max(0, Math.min(4, Number(maxCells) || 4));
  if (cap === 0) return [];

  const nowMs = Date.now();
  const currentHourStartSec = Math.floor(nowMs / 3600000) * 3600;
  const hourly = Array.isArray(oneCallData.hourly) ? oneCallData.hourly : [];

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

  let windowHours = hourly.filter((h) => (h?.dt || 0) >= currentHourStartSec);
  const hasCurrentHourEntry = windowHours.some(
    (h) => Math.abs(Number(h?.dt || 0) - currentHourStartSec) < 3600
  );
  if (!hasCurrentHourEntry && currRainMm / 25.4 >= minInches) {
    windowHours = [
      {
        dt: currentHourStartSec,
        pop: 1,
        rain: { '1h': currRainMm },
        weather: currWx ? [currWx] : []
      },
      ...windowHours
    ];
  }
  windowHours = windowHours.slice(0, Math.max(1, lookaheadHours));

  const slots = [];
  for (let i = 0; i < windowHours.length && slots.length < cap; i++) {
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
      slots.push({
        active: true,
        dt,
        index: i,
        isCurrentHour,
        whenText: formatTulsaHourLabel(dt, isCurrentHour),
        rainInches,
        rainDisplay,
        percent,
        intensity
      });
    }
  }

  return slots;
}

export function findMostImminentRainSlot(oneCallData, opts = {}) {
  const slots = findUpcomingRainSlots(oneCallData, { ...opts, maxCells: 1 });
  return slots[0] || null;
}

export function initTulsaRainModule({
  enabled = true,
  maxCells = 4,
  testMode = false,
  testWhen = '8:00pm',
  testInches = 0.08,
  testPercent = 85,
  testIntensity = '', // '' = auto from testInches | 'light' | 'moderate' | 'heavy'
  testSlots = null,   // optional array of { when, inches, percent, intensity }
  lookaheadHours = 8,
  minInches = 0.05,
  moderateMinInches = 0.10,
  heavyMinInches = 0.30,
  titleMode = 'intensity-pop', // 'intensity-pop' | 'intensity' | 'static'
  staticTitle = 'TULSA RAIN',
  weatherAppUrl = 'https://randymillerportfolio.com/weather/',
  fadeDurationMs = 650,
  refreshIntervalMs = 60 * 1000,
  imminentRedEnabled = true,
  imminentWindowMin = 30,
  onVisibilityChange = null
} = {}) {
  const domSlots = RAIN_CELL_CONFIGS.map((cfg) => ({
    cellEl:        document.getElementById(cfg.cellId),
    moduleEl:      document.getElementById(cfg.moduleId),
    whenEl:        document.getElementById(cfg.whenId),
    amtEl:         document.getElementById(cfg.amtId),
    titleEl:       document.getElementById(cfg.titleId),
    hideTimerId:   null,
    isShown:       false,
    slotDt:        0,
    slotIsCurrent: false
  })).filter((entry) => entry.cellEl && entry.moduleEl);

  if (domSlots.length === 0) {
    return { updateFromOneCall() {}, setTestSlots() {}, refresh() {} };
  }

  const effectiveCap = Math.max(0, Math.min(domSlots.length, Number(maxCells) || 4));
  let manualTestOverride = null; // null = normal | array = forced test slots
  let latestOneCallData = null;

  if (weatherAppUrl) {
    domSlots.forEach(({ moduleEl }) => {
      moduleEl.addEventListener('click', () => {
        window.location.href = weatherAppUrl;
      });
    });
  }

  const applyTitle = (titleEl, slot) => {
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

  const renderSlots = (rawSlots) => {
    const activeList = enabled && Array.isArray(rawSlots)
      ? rawSlots.filter((s) => s && s.active).slice(0, effectiveCap)
      : [];

    let layoutChangedNow = false;

    domSlots.forEach((ui, idx) => {
      const slot = activeList[idx] || null;
      const { cellEl, moduleEl, whenEl, amtEl, titleEl } = ui;

      if (!slot) {
        ui.slotDt = 0;
        ui.slotIsCurrent = false;
        moduleEl.classList.remove('is-imminent-red');
        if (!cellEl.classList.contains('is-hidden')) {
          cellEl.classList.remove('is-visible');
          cellEl.setAttribute('aria-hidden', 'true');
          if (ui.hideTimerId) clearTimeout(ui.hideTimerId);
          ui.hideTimerId = setTimeout(() => {
            cellEl.classList.add('is-hidden');
            cellEl.style.removeProperty('grid-column');
            cellEl.style.removeProperty('grid-row');
            ui.hideTimerId = null;
            if (ui.isShown) {
              ui.isShown = false;
              if (typeof onVisibilityChange === 'function') onVisibilityChange(false);
            }
          }, fadeDurationMs);
        }
        return;
      }

      if (ui.hideTimerId) {
        clearTimeout(ui.hideTimerId);
        ui.hideTimerId = null;
      }

      if (whenEl) whenEl.textContent = slot.whenText;
      if (amtEl) amtEl.textContent = slot.rainDisplay;

      ui.slotDt = Number(slot.dt || 0);
      ui.slotIsCurrent = Boolean(slot.isCurrentHour);
      const intensity = slot.intensity || 'light';
      moduleEl.classList.remove('is-rain-light', 'is-rain-moderate', 'is-rain-heavy');
      moduleEl.classList.add(`is-rain-${intensity}`);
      moduleEl.classList.toggle('is-rain-now', Boolean(slot.isCurrentHour));
      const canvasIntensity = intensity === 'moderate' ? 'medium' : intensity === 'heavy' ? 'heavy' : 'light';
      mountPrecipCanvas(moduleEl, 'rain', canvasIntensity, { span: 1.8, isHourly: false });
      moduleEl.title = `${slot.rainDisplay} of ${intensity} rain ${slot.isCurrentHour ? 'now' : `at ${slot.whenText}`} — Open Weather App`;

      const wasHidden = cellEl.classList.contains('is-hidden');
      if (wasHidden) {
        cellEl.classList.remove('is-hidden');
        cellEl.setAttribute('aria-hidden', 'false');
        void cellEl.offsetWidth; // Force reflow for gradual opacity fade-in (Rule #5)
        cellEl.classList.add('is-visible');
      } else {
        cellEl.classList.add('is-visible');
      }

      applyTitle(titleEl, slot);

      if (!ui.isShown || wasHidden) {
        ui.isShown = true;
        layoutChangedNow = true;
      }
    });

    syncRainImminentStrokes();

    if (layoutChangedNow && typeof onVisibilityChange === 'function') {
      onVisibilityChange(activeList.length > 0);
    }
  };

  function syncRainImminentStrokes() {
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = Math.max(1, Number(imminentWindowMin) || 30) * 60;
    domSlots.forEach((ui) => {
      if (!ui.moduleEl) return;
      const diffSec = ui.slotDt > 0 ? ui.slotDt - nowSec : Infinity;
      // Incoming imminent rain: upcoming hour's rain starts within the next 30 minutes
      const isIncomingSoon = !ui.slotIsCurrent && diffSec > 0 && diffSec <= windowSec;
      ui.moduleEl.classList.toggle('is-imminent-red', Boolean(imminentRedEnabled && isIncomingSoon));
    });
  }
  setInterval(syncRainImminentStrokes, 15 * 1000);

  const normalizeSpecToSlot = (spec, idx = 0) => {
    const cleanIn = typeof spec?.inches === 'number' && spec.inches > 0 ? spec.inches : 0.08;
    const autoTier = classifyRainIntensity(cleanIn, null, moderateMinInches, heavyMinInches);
    const rawTier = String(spec?.intensity || '').toLowerCase();
    const chosenTier =
      rawTier === 'light' || rawTier === 'moderate' || rawTier === 'heavy'
        ? rawTier
        : autoTier;
    const cleanWhen = String(spec?.when || '8:00pm').trim();
    return {
      active: true,
      dt: Math.floor(Date.now() / 1000) + idx * 3600,
      index: idx,
      isCurrentHour: cleanWhen.toLowerCase() === 'now',
      whenText: cleanWhen,
      rainInches: cleanIn,
      rainDisplay: formatRainInchesDisplay(cleanIn),
      percent: typeof spec?.percent === 'number' ? Math.round(spec.percent) : 85,
      intensity: chosenTier
    };
  };

  const buildConfiguredTestSlots = () => {
    if (Array.isArray(testSlots) && testSlots.length > 0) {
      return testSlots.slice(0, effectiveCap).map((s, idx) => normalizeSpecToSlot(s, idx));
    }
    return [
      normalizeSpecToSlot(
        { when: testWhen, inches: testInches, percent: testPercent, intensity: testIntensity },
        0
      )
    ];
  };

  if (!enabled) {
    domSlots.forEach(({ cellEl }) => {
      cellEl.classList.remove('is-visible');
      cellEl.classList.add('is-hidden');
      cellEl.setAttribute('aria-hidden', 'true');
    });
    return { updateFromOneCall() {}, setTestSlots() {}, refresh() {} };
  }

  if (testMode) {
    renderSlots(buildConfiguredTestSlots());
  } else {
    // Warm-paint from recent cache if still within current hour window
    const cached = readCachedRainState();
    const rawCachedSlots = Array.isArray(cached?.slots)
      ? cached.slots
      : cached?.slot
        ? [cached.slot]
        : [];
    if (cached && cached.active && rawCachedSlots.length > 0) {
      const currentHourStartSec = Math.floor(Date.now() / 3600000) * 3600;
      const freshSlots = rawCachedSlots
        .filter((s) => s && (s.dt || 0) >= currentHourStartSec)
        .slice(0, effectiveCap)
        .map((s) => {
          const isNow = Math.abs((s.dt || 0) - currentHourStartSec) < 3600;
          return {
            ...s,
            isCurrentHour: isNow,
            whenText: formatTulsaHourLabel(s.dt, isNow)
          };
        });
      if (freshSlots.length > 0) {
        renderSlots(freshSlots);
      }
    }
  }

  const evaluateOneCall = (oneCallData, source = 'onecall') => {
    if (!enabled) return;
    if (oneCallData && Array.isArray(oneCallData.hourly)) {
      latestOneCallData = oneCallData;
    }
    if (manualTestOverride !== null) {
      renderSlots(manualTestOverride);
      return;
    }
    if (testMode) {
      renderSlots(buildConfiguredTestSlots());
      return;
    }
    if (!oneCallData || !Array.isArray(oneCallData.hourly)) return;

    const slots = findUpcomingRainSlots(oneCallData, {
      lookaheadHours,
      maxCells: effectiveCap,
      minInches,
      moderateMinInches,
      heavyMinInches
    });
    if (typeof window !== 'undefined') {
      window.MsdTulsaRainDebug = {
        checkedAt: new Date().toISOString(),
        source,
        hourlyCount: oneCallData.hourly.length,
        count: slots.length,
        slots,
        slot: slots[0] || null
      };
    }
    if (slots.length > 0) {
      const summary = slots.map((s) => `${s.whenText} ${s.rainDisplay} (${s.intensity})`).join(' | ');
      console.log(`🌧️ MSD Tulsa Rain Panel (${source}): [${slots.length}] ${summary} -> SHOW ROW 2`);
      writeCachedRainState({ active: true, slots });
      renderSlots(slots);
    } else {
      console.log(`🌧️ MSD Tulsa Rain Panel (${source}): dry next ${lookaheadHours}h -> HIDDEN`);
      writeCachedRainState({ active: false, slots: [] });
      renderSlots([]);
    }
  };

  let inFlight = false;
  const fetchDirectCheck = async () => {
    if (!enabled || testMode || manualTestOverride !== null || inFlight) return;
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
    },
    setTestSlots(specsOrNull) {
      if (specsOrNull === null || specsOrNull === false) {
        manualTestOverride = null;
        if (latestOneCallData) {
          evaluateOneCall(latestOneCallData, 'restore-live');
        } else {
          renderSlots([]);
          fetchDirectCheck();
        }
        return;
      }
      const arr = Array.isArray(specsOrNull) ? specsOrNull : [specsOrNull];
      manualTestOverride = arr.slice(0, effectiveCap).map((s, idx) => normalizeSpecToSlot(s, idx));
      renderSlots(manualTestOverride);
    }
  };
}
