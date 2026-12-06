// =============================================================================
// 🧊 TC-FREEZING-RAIN.JS - Traverse City Freezing Rain Magenta Popup Cell
// Distinct obsidian-magenta warning cell featuring "TC" (NOT a weather banner clone).
// Auto-pops up ONLY when Traverse City has:
//   1. CURRENT freezing rain / freezing drizzle (Open-Meteo WMO 56, 57, 66, 67)
//   2. FUTURE freezing rain / freezing drizzle within lookahead window (default 48h)
//   3. Official NWS active Ice Storm Warning / Freezing Rain Advisory or alert
//      mentioning freezing rain for Traverse City, MI (44.7631, -85.6206).
// =============================================================================

const TC_LAT              = 44.7631;
const TC_LON              = -85.6206;
const TC_TZ               = 'America/Detroit';
const OPEN_METEO_URL      = 'https://api.open-meteo.com/v1/forecast';
const NWS_ALERTS_URL      = `https://api.weather.gov/alerts/active?point=${TC_LAT},${TC_LON}`;
const CACHE_KEY           = 'msd_tc_freezing_rain_cache_v1';

// WMO weather codes for freezing drizzle (56, 57) and freezing rain (66, 67)
const FREEZING_RAIN_CODES = new Set([56, 57, 66, 67]);

function describeWmoCode(code) {
  if (code === 67) return 'HEAVY FREEZING RAIN';
  if (code === 66) return 'FREEZING RAIN';
  if (code === 57) return 'DENSE FREEZING DRIZZLE';
  if (code === 56) return 'FREEZING DRIZZLE';
  return 'GLAZE RISK';
}

function formatFutureOnset(isoHourStr) {
  if (!isoHourStr) return 'UPCOMING';
  // Open-Meteo returns local ISO strings like "2026-12-03T06:00" when timezone=America/Detroit
  const targetMs = Date.parse(isoHourStr);
  if (!Number.isNaN(targetMs)) {
    const diffHrs = Math.round((targetMs - Date.now()) / (60 * 60 * 1000));
    if (diffHrs <= 0) return 'NOW';
    if (diffHrs === 1) return 'IN 1 HR';
    if (diffHrs <= 12) return `IN ${diffHrs} HRS`;
  }

  // Fallback to crisp Michigan day + hour (e.g. "THU 6 AM")
  try {
    const parts = isoHourStr.split('T');
    if (parts.length === 2) {
      const [y, m, d] = parts[0].split('-').map(Number);
      const hr = Number(parts[1].split(':')[0]);
      const fakeUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })
        .format(fakeUtc)
        .toUpperCase();
      const ampm = hr >= 12 ? 'PM' : 'AM';
      const h12 = hr % 12 === 0 ? 12 : hr % 12;
      return `${day} ${h12} ${ampm}`;
    }
  } catch (_) {}
  return 'UPCOMING';
}

function parseNwsFreezingRainAlert(nwsJson) {
  const features = Array.isArray(nwsJson?.features) ? nwsJson.features : [];
  for (const f of features) {
    const props = f?.properties || {};
    const event = String(props.event || '');
    const headline = String(props.headline || '');
    const desc = String(props.description || '');
    const combined = `${event} ${headline} ${desc}`.toLowerCase();

    const isIceOrFreezingRain =
      combined.includes('freezing rain') ||
      event.toLowerCase().includes('ice storm');

    if (!isIceOrFreezingRain) continue;

    const onsetMs = props.onset ? Date.parse(props.onset) : NaN;
    const endsRaw = props.ends || props.expires || '';
    const endsMs  = endsRaw ? Date.parse(endsRaw) : NaN;
    const isNow = Number.isNaN(onsetMs) || onsetMs <= Date.now();
    let timing = isNow ? 'NOW' : 'UPCOMING';

    if (!isNow && !Number.isNaN(onsetMs)) {
      const diffHrs = Math.round((onsetMs - Date.now()) / (60 * 60 * 1000));
      if (diffHrs <= 1) timing = 'IN 1 HR';
      else if (diffHrs <= 12) timing = `IN ${diffHrs} HRS`;
      else {
        try {
          timing = new Intl.DateTimeFormat('en-US', {
            timeZone: TC_TZ,
            weekday: 'short',
            hour: 'numeric',
            hour12: true
          })
            .format(new Date(onsetMs))
            .toUpperCase()
            .replace(',', '');
        } catch (_) {}
      }
    }

    return {
      active: true,
      isNow,
      onsetSec: !Number.isNaN(onsetMs) ? Math.floor(onsetMs / 1000) : null,
      endSec: !Number.isNaN(endsMs) ? Math.floor(endsMs / 1000) : null,
      timing,
      detail: event ? event.toUpperCase() : 'NWS ICE ALERT'
    };
  }
  return null;
}

function parseOpenMeteoFreezingRain(meteoJson, lookaheadHours) {
  if (!meteoJson) return null;

  // 1. Check CURRENT conditions first
  const curCode = meteoJson?.current?.weather_code;
  const curTemp = meteoJson?.current?.temperature_2m;
  if (typeof curCode === 'number' && FREEZING_RAIN_CODES.has(curCode)) {
    const tempPrefix = typeof curTemp === 'number' && !Number.isNaN(curTemp)
      ? `${Math.round(curTemp)}° · `
      : '';
    return {
      active: true,
      isNow: true,
      timing: 'NOW',
      detail: `${tempPrefix}${describeWmoCode(curCode)}`
    };
  }

  // 2. Check FUTURE hourly forecast within lookaheadHours
  const times = Array.isArray(meteoJson?.hourly?.time) ? meteoJson.hourly.time : [];
  const codes = Array.isArray(meteoJson?.hourly?.weather_code) ? meteoJson.hourly.weather_code : [];
  const temps = Array.isArray(meteoJson?.hourly?.temperature_2m) ? meteoJson.hourly.temperature_2m : [];
  const limit = Math.min(times.length, codes.length, lookaheadHours);

  for (let i = 0; i < limit; i++) {
    const code = codes[i];
    if (typeof code === 'number' && FREEZING_RAIN_CODES.has(code)) {
      const tempVal = temps[i];
      const tempPrefix = typeof tempVal === 'number' && !Number.isNaN(tempVal)
        ? `${Math.round(tempVal)}° · `
        : '';
      const parsedOnsetMs = Date.parse(times[i]);
      return {
        active: true,
        isNow: false,
        onsetSec: !Number.isNaN(parsedOnsetMs) ? Math.floor(parsedOnsetMs / 1000) : null,
        timing: formatFutureOnset(times[i]),
        detail: `${tempPrefix}${describeWmoCode(code)}`
      };
    }
  }

  return null;
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Expire cache after 45 min so stale alerts never linger
    if (parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < 45 * 60 * 1000) {
      return parsed;
    }
  } catch (_) {}
  return null;
}

function writeCache(state) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...state, ts: Date.now() }));
  } catch (_) {}
}

export function initTcFreezingRainModule({
  enabled = true,
  testMode = false,
  lookaheadHours = 48,
  refreshIntervalMs = 5 * 60 * 1000,
  imminentRedEnabled = true,
  imminentWindowMin = 30,
  onVisibilityChange = null
} = {}) {
  const cellEl   = document.getElementById('msdCellTcFreezingRain');
  const moduleEl = document.getElementById('msdModuleTcFreezingRain');
  const timingEl = document.getElementById('msdTcFrzTiming');
  const detailEl = document.getElementById('msdTcFrzDetail');

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  let isVisible = false;
  let latestState = null;
  let manualTestOverride = testMode ? 'now' : null; // 'now' | 'future' | null

  const syncFrzImminentStroke = () => {
    if (!moduleEl) return;
    if (!latestState?.active || !imminentRedEnabled) {
      moduleEl.classList.remove('is-imminent-red');
      return;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = Math.max(1, Number(imminentWindowMin) || 30) * 60;
    const onsetSec = Number(latestState.onsetSec || 0);
    const endSec   = Number(latestState.endSec || 0);
    const inStart  = onsetSec > nowSec && (onsetSec - nowSec) <= windowSec;
    const inEnd    = endSec > nowSec && (endSec - nowSec) <= windowSec;
    moduleEl.classList.toggle('is-imminent-red', inStart || inEnd);
  };

  const applyState = (state) => {
    latestState = state || null;
    const show = Boolean(state && state.active);

    if (show) {
      if (timingEl) timingEl.textContent = state.timing || 'NOW';
      if (detailEl) detailEl.textContent = state.detail || 'GLAZE RISK';
      moduleEl.classList.toggle('is-frz-now', Boolean(state.isNow));
      moduleEl.classList.toggle('is-frz-future', !state.isNow);
    }
    syncFrzImminentStroke();

    if (isVisible !== show) {
      isVisible = show;
      cellEl.style.display = show ? '' : 'none';
      if (typeof onVisibilityChange === 'function') {
        onVisibilityChange(show);
      }
    }
  };

  const applyTestMode = (mode) => {
    manualTestOverride = mode === 'now' || mode === 'future' ? mode : null;
    if (manualTestOverride === 'now') {
      applyState({
        active: true,
        isNow: true,
        timing: 'NOW',
        detail: '31° · HEAVY FREEZING RAIN'
      });
    } else if (manualTestOverride === 'future') {
      applyState({
        active: true,
        isNow: false,
        timing: 'IN 3 HRS',
        detail: '30° · ICE STORM WARNING'
      });
    } else {
      fetchFreezingRain();
    }
  };

  const fetchFreezingRain = async () => {
    if (manualTestOverride) return;

    const bust = Date.now();
    const meteoUrl =
      `${OPEN_METEO_URL}?latitude=${TC_LAT}&longitude=${TC_LON}` +
      `&current=weather_code,temperature_2m` +
      `&hourly=weather_code,temperature_2m&forecast_hours=${lookaheadHours}` +
      `&temperature_unit=fahrenheit&timezone=${encodeURIComponent(TC_TZ)}&_t=${bust}`;

    const [meteoRes, nwsRes] = await Promise.allSettled([
      fetch(meteoUrl, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch(NWS_ALERTS_URL, {
        cache: 'no-store',
        headers: { Accept: 'application/geo+json' }
      }).then((r) => (r.ok ? r.json() : null))
    ]);

    const meteoJson = meteoRes.status === 'fulfilled' ? meteoRes.value : null;
    const nwsJson   = nwsRes.status === 'fulfilled' ? nwsRes.value : null;

    const meteoHit = parseOpenMeteoFreezingRain(meteoJson, lookaheadHours);
    const nwsHit   = parseNwsFreezingRainAlert(nwsJson);

    let nextState = { active: false };
    if (meteoHit?.isNow) {
      // Current freezing rain takes top priority; append NWS event if also active
      nextState = {
        ...meteoHit,
        detail: nwsHit ? nwsHit.detail : meteoHit.detail
      };
    } else if (nwsHit?.isNow) {
      nextState = nwsHit;
    } else if (meteoHit) {
      nextState = {
        ...meteoHit,
        detail: nwsHit ? nwsHit.detail : meteoHit.detail
      };
    } else if (nwsHit) {
      nextState = nwsHit;
    }

    if (meteoJson || nwsJson) {
      writeCache(nextState);
      applyState(nextState);
    }
  };

  if (manualTestOverride) {
    applyTestMode(manualTestOverride);
  } else {
    const cached = readCache();
    if (cached) applyState(cached);
    fetchFreezingRain();
  }

  if (refreshIntervalMs > 0) {
    setInterval(fetchFreezingRain, refreshIntervalMs);
  }
  setInterval(syncFrzImminentStroke, 15 * 1000);

  moduleEl.addEventListener('click', () => {
    if (!manualTestOverride) fetchFreezingRain();
  });

  return {
    refresh: fetchFreezingRain,
    setTestMode: applyTestMode
  };
}
