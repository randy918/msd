// =============================================================================
// 🌡️ TULSA-TEMP.JS - Tulsa Current Temperature & 10° Curated Color Buckets (MSD)
// Ported from Weather App (weather_4_0) — Tulsa, OK ONLY
// =============================================================================

const TULSA_LAT = 36.10336;
const TULSA_LON = -95.92734;
const OPENWEATHER_API_KEY = 'd1a7fcdb2d6f38c6b216b37322444de9';

const CACHE_KEY = 'msd_tulsa_temp_cache_v1';
const DEFAULT_REFRESH_MS = 10 * 60 * 1000; // 10 minutes

// Curated 10° temperature degree range colors (exact Weather App palette)
export const TEMP_COLORS = [
  { max: -10,      color: 'hsl(340, 100%, 45%)' }, // Below -10: deep red
  { max: 0,        color: 'hsl(315, 100%, 50%)' }, // Below 0: shocking magenta
  { max: 10,       color: 'hsl(280, 90%, 50%)'  }, // 0s: purple
  { max: 20,       color: 'hsl(260, 90%, 60%)'  }, // 10s: blue purple
  { max: 30,       color: 'hsl(220, 90%, 55%)'  }, // 20s: blue
  { max: 40,       color: 'hsl(195, 90%, 45%)'  }, // 30s: cyan
  { max: 50,       color: 'hsl(165, 90%, 40%)'  }, // 40s: aqua
  { max: 60,       color: 'hsl(120, 80%, 35%)'  }, // 50s: green
  { max: 70,       color: 'hsl(83,  90%, 43%)'  }, // 60s: yellow-green
  { max: 80,       color: 'hsl(45,  100%, 50%)' }, // 70s: yellow-gold
  { max: 90,       color: 'hsl(30,  100%, 50%)' }, // 80s: orange
  { max: 100,      color: 'hsl(0,   90%, 55%)'  }, // 90s: tomato red
  { max: 110,      color: 'hsl(0,   100%, 37%)' }, // 100s: red
  { max: 120,      color: 'hsl(0,   100%, 22%)' }, // 110s: brown
  { max: Infinity, color: 'hsl(0,   0%, 0%)'    }  // 120+: black
];

export function tempToColor(temp) {
  if (typeof temp !== 'number' || Number.isNaN(temp)) return null;
  const roundedTemp = Math.round(temp);
  const bucket = TEMP_COLORS.find((b) => roundedTemp < b.max);
  return bucket ? bucket.color : TEMP_COLORS[TEMP_COLORS.length - 1].color;
}

function applyHighlightColorToRoot(temp, color) {
  if (!color) return;
  const root = document.documentElement.style;
  root.setProperty('--msd-tulsa-temp-color', color);
  root.setProperty('--msd-highlight-color', color);
  if (typeof window !== 'undefined') {
    window.__MSD_TULSA_TEMP__ = { temp: Math.round(temp), color };
  }
}

function readCachedTulsaTemp() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.temp === 'number' && typeof parsed?.ts === 'number') {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedTulsaTemp(temp) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ temp, ts: Date.now() }));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTulsaCurrentTemp() {
  const url =
    `https://api.openweathermap.org/data/3.0/onecall` +
    `?lat=${TULSA_LAT}&lon=${TULSA_LON}` +
    `&appid=${OPENWEATHER_API_KEY}&units=imperial` +
    `&exclude=minutely,hourly,daily,alerts`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`OpenWeather Tulsa request failed (${res.status})`);
  }
  const data = await res.json();
  const temp = data?.current?.temp;
  if (typeof temp !== 'number' || Number.isNaN(temp)) {
    throw new Error('OpenWeather response missing current.temp');
  }
  return temp;
}

export function initTulsaTempHighlight({
  fallbackColor = '#0f62fe',
  refreshIntervalMs = DEFAULT_REFRESH_MS
} = {}) {
  // 1. Paint immediately from cache (or fallback) so there is zero color flash
  const cached = readCachedTulsaTemp();
  if (cached) {
    const cachedColor = tempToColor(cached.temp) || fallbackColor;
    applyHighlightColorToRoot(cached.temp, cachedColor);
    console.log(`🌡️ MSD Tulsa Temp (cached): ${Math.round(cached.temp)}°F → ${cachedColor}`);
  } else {
    document.documentElement.style.setProperty('--msd-highlight-color', fallbackColor);
    document.documentElement.style.setProperty('--msd-tulsa-temp-color', fallbackColor);
  }

  // 2. Refresh live Tulsa temperature if cache is stale or missing
  const refresh = async (force = false) => {
    const currentCache = readCachedTulsaTemp();
    if (!force && currentCache && Date.now() - currentCache.ts < refreshIntervalMs) {
      return;
    }
    try {
      const temp = await fetchTulsaCurrentTemp();
      const color = tempToColor(temp) || fallbackColor;
      writeCachedTulsaTemp(temp);
      applyHighlightColorToRoot(temp, color);
      console.log(`🌡️ MSD Tulsa Temp (live): ${Math.round(temp)}°F → ${color}`);
    } catch (err) {
      console.warn('[MSD Tulsa Temp] Could not refresh live temperature:', err.message);
    }
  };

  refresh(false);
  setInterval(() => refresh(true), refreshIntervalMs);
}
