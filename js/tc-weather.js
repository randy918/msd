// =============================================================================
// ❄️ TC-WEATHER.JS - Snow & Weather Cell Engine (Traverse City + Tulsa Mimic)
// Top 1/3:    "TC 42°" or "TUL 31°" (colored in each city's 10° temp bracket)
// Bottom 2/3: Live snowfall rate (e.g. '0.6" PER HOUR') + accumulated snow depth
//             on the ground (e.g. '14 INCHES' / '1 INCH') via Open-Meteo
// Visibility: alwaysShow: true  -> permanently displayed
//             alwaysShow: false -> auto-pops up only on measurable snow activity
//                                  (>= 0.05"/hr) or snow depth (>= 0.1")
// =============================================================================

import { tempToColor } from './tulsa-temp.js';
import { mountPrecipCanvas } from './weather-depictions.js';

const ONECALL_PROXY_URL   = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast';

const CM_PER_INCH         = 2.54;
const INCHES_PER_METER    = 39.3701;
const MIN_POPUP_RATE_IN   = 0.05;
const MIN_POPUP_DEPTH_IN  = 0.05;

function formatCleanDecimal(val) {
  if (typeof val !== 'number' || Number.isNaN(val) || val <= 0) return '0';
  const rounded = Math.round(val * 10) / 10;
  if (rounded <= 0) return '0';
  return Number(rounded.toFixed(1)).toString();
}

function formatSnowRate(inchesPerHr) {
  const numStr = formatCleanDecimal(inchesPerHr);
  return {
    text: `${numStr}" PER HOUR`,
    active: numStr !== '0'
  };
}

function formatSnowDepth(depthInches) {
  const numStr = formatCleanDecimal(depthInches);
  const numVal = Number(numStr);
  const unit = numVal === 1 ? 'INCH' : 'INCHES';
  return {
    text: `${numStr} ${unit}`,
    active: numStr !== '0'
  };
}

function formatClockTitle(prefix, tz) {
  try {
    const clock = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
      .format(new Date())
      .toUpperCase();
    return `${prefix} ${clock}`;
  } catch (_) {
    return prefix;
  }
}

function readCache(cacheKey) {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (_) {}
  return null;
}

function writeCache(cacheKey, data) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ ...data, ts: Date.now() }));
  } catch (_) {}
}

export function initSnowWeatherCell({
  enabled = true,
  alwaysShow = true,
  useOneCallProxy = false,
  cellId,
  moduleId,
  tempId,
  rateId,
  depthId,
  titleId,
  lat,
  lon,
  tz = 'America/Chicago',
  titlePrefix = '',
  staticTitle = '',
  cacheKey = 'msd_snow_cell_cache_v1',
  refreshIntervalMs = 5 * 60 * 1000,
  onVisibilityChange = null
} = {}) {
  const cellEl   = document.getElementById(cellId);
  const moduleEl = document.getElementById(moduleId);
  const tempEl   = document.getElementById(tempId);
  const rateEl   = document.getElementById(rateId);
  const depthEl  = document.getElementById(depthId);
  const titleEl  = document.getElementById(titleId);

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  let alwaysVisible = !!alwaysShow;
  let lastData = { temp: null, rateIn: 0, depthIn: 0 };
  let isCurrentlyVisible = null;

  const updateTitle = () => {
    if (!titleEl) return;
    if (staticTitle) {
      titleEl.textContent = staticTitle;
    } else if (titlePrefix) {
      titleEl.textContent = formatClockTitle(titlePrefix, tz);
    }
  };

  const applyVisibility = (rateIn, depthIn) => {
    const hasMeasurableSnow =
      (typeof rateIn === 'number' && rateIn >= MIN_POPUP_RATE_IN) ||
      (typeof depthIn === 'number' && depthIn >= MIN_POPUP_DEPTH_IN);

    const shouldShow = alwaysVisible || hasMeasurableSnow;
    if (isCurrentlyVisible !== shouldShow) {
      isCurrentlyVisible = shouldShow;
      cellEl.style.display = shouldShow ? '' : 'none';
      if (typeof onVisibilityChange === 'function') {
        onVisibilityChange(shouldShow);
      }
    }
    moduleEl.classList.toggle('has-snow', hasMeasurableSnow);
  };

  const renderData = ({ temp, rateIn = 0, depthIn = 0 }) => {
    lastData = { temp, rateIn, depthIn };

    if (typeof temp === 'number' && !Number.isNaN(temp)) {
      const rounded = Math.round(temp);
      const color = tempToColor(rounded) || '#ffffff';
      if (tempEl) {
        tempEl.textContent = `${rounded}°`;
        tempEl.style.color = color;
      }
    }

    const rateFmt = formatSnowRate(rateIn);
    if (rateEl) {
      rateEl.textContent = rateFmt.text;
      rateEl.classList.toggle('is-snow-active', rateFmt.active);
    }

    const depthFmt = formatSnowDepth(depthIn);
    if (depthEl) {
      depthEl.textContent = depthFmt.text;
      depthEl.classList.toggle('is-snow-active', depthFmt.active);
    }

    applyVisibility(rateIn, depthIn);
    if (typeof rateIn === 'number' && rateIn >= MIN_POPUP_RATE_IN) {
      const snowIntensity = rateIn >= 1.0 ? 'heavy' : rateIn >= 0.35 ? 'medium' : 'light';
      mountPrecipCanvas(moduleEl, 'snow', snowIntensity, { span: 1.8, isHourly: false });
    } else if (typeof depthIn === 'number' && depthIn >= MIN_POPUP_DEPTH_IN) {
      mountPrecipCanvas(moduleEl, 'snow', 'light', { span: 1.4, isHourly: false });
    } else {
      const oldCanvas = moduleEl.querySelector(':scope > .msd-depict-precip-canvas');
      if (oldCanvas) oldCanvas.remove();
    }
    moduleEl.classList.add('is-loaded');
  };

  const fetchWeatherAndSnow = async () => {
    const bust = Date.now();
    const openMeteoUrl =
      `${OPEN_METEO_BASE_URL}?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,snowfall,snow_depth&temperature_unit=fahrenheit` +
      `&timezone=${encodeURIComponent(tz)}&_t=${bust}`;

    const fetches = [
      useOneCallProxy
        ? fetch(`${ONECALL_PROXY_URL}?lat=${lat}&lon=${lon}&units=imperial&_t=${bust}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null),
      fetch(openMeteoUrl, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
    ];
    const [oneCallRes, meteoRes] = await Promise.allSettled(fetches);

    const oneCallJson = oneCallRes.status === 'fulfilled' ? oneCallRes.value : null;
    const meteoJson   = meteoRes.status === 'fulfilled' ? meteoRes.value : null;

    let temp = lastData.temp;
    if (typeof oneCallJson?.current?.temp === 'number' && !Number.isNaN(oneCallJson.current.temp)) {
      temp = oneCallJson.current.temp;
    } else if (typeof meteoJson?.current?.temperature_2m === 'number' && !Number.isNaN(meteoJson.current.temperature_2m)) {
      temp = meteoJson.current.temperature_2m;
    }

    let rateIn = lastData.rateIn;
    if (typeof meteoJson?.current?.snowfall === 'number' && !Number.isNaN(meteoJson.current.snowfall)) {
      rateIn = Math.max(0, meteoJson.current.snowfall / CM_PER_INCH);
    }

    let depthIn = lastData.depthIn;
    if (typeof meteoJson?.current?.snow_depth === 'number' && !Number.isNaN(meteoJson.current.snow_depth)) {
      depthIn = Math.max(0, meteoJson.current.snow_depth * INCHES_PER_METER);
    }

    if (temp !== null || meteoJson) {
      const payload = { temp, rateIn, depthIn };
      writeCache(cacheKey, payload);
      renderData(payload);
    }
  };

  // Warm paint from cache + initial visibility + live clock immediately
  updateTitle();
  const cached = readCache(cacheKey);
  if (cached) {
    renderData({
      temp: typeof cached.temp === 'number' ? cached.temp : null,
      rateIn: typeof cached.rateIn === 'number' ? cached.rateIn : 0,
      depthIn: typeof cached.depthIn === 'number' ? cached.depthIn : 0
    });
  } else {
    applyVisibility(0, 0);
  }

  fetchWeatherAndSnow();

  if (refreshIntervalMs > 0) {
    setInterval(fetchWeatherAndSnow, refreshIntervalMs);
  }
  if (!staticTitle && titlePrefix) {
    setInterval(updateTitle, 15000);
  }

  moduleEl.addEventListener('click', () => {
    fetchWeatherAndSnow();
    updateTitle();
  });

  return {
    refresh: fetchWeatherAndSnow,
    setAlwaysShow(nextAlwaysShow) {
      alwaysVisible = !!nextAlwaysShow;
      applyVisibility(lastData.rateIn, lastData.depthIn);
    }
  };
}

// Backwards-compatible wrapper for Traverse City Weather + Snow cell
export function initTcWeatherModule({
  enabled = true,
  alwaysShow = false,
  refreshIntervalMs = 5 * 60 * 1000,
  onVisibilityChange = null
} = {}) {
  return initSnowWeatherCell({
    enabled,
    alwaysShow,
    cellId: 'msdCellTcWeather',
    moduleId: 'msdModuleTcWeather',
    tempId: 'msdTcTempVal',
    rateId: 'msdTcSnowRate',
    depthId: 'msdTcSnowDepth',
    titleId: 'msdTcTitle',
    lat: 44.7631,
    lon: -85.6206,
    tz: 'America/Detroit',
    titlePrefix: 'MICH',
    cacheKey: 'msd_tc_weather_cache_v2',
    refreshIntervalMs,
    onVisibilityChange
  });
}
