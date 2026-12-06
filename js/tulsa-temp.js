// =============================================================================
// 🌡️ TULSA-TEMP.JS - Tulsa Current Temperature, Moon Rise/Set & 10° Color Buckets
// Ported from Weather App (weather_4_0) — Tulsa, OK ONLY
// =============================================================================

const TULSA_LAT = 36.10336;
const TULSA_LON = -95.92734;
const ONECALL_PROXY_URL = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const OPENWEATHER_API_KEY = 'd1a7fcdb2d6f38c6b216b37322444de9';

const CACHE_KEY = 'msd_tulsa_weather_cache_v2';
const DEFAULT_REFRESH_MS = 60 * 1000; // 1 minute (GoDaddy onecall-proxy.php caches upstream, so 1-min client polling is free)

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

function applyHighlightColorToRoot(payload, color, hoverTempOffset = 20) {
  if (!color) return;
  const hasTemp = typeof payload?.temp === 'number' && !Number.isNaN(payload.temp);
  const minus10Color = (hasTemp ? tempToColor(payload.temp - 10) : null) || color;
  const plus10Color = (hasTemp ? tempToColor(payload.temp + 10) : null) || color;
  let plus20Color = color;
  if (hasTemp) {
    const shiftedTemp = payload.temp + hoverTempOffset;
    // Guard 100°F+ summer afternoons from hitting the 120°+ pure-black bucket on hover
    plus20Color =
      Math.round(shiftedTemp) >= 120
        ? tempToColor(payload.temp - Math.abs(hoverTempOffset)) || color
        : tempToColor(shiftedTemp) || color;
  }
  const root = document.documentElement.style;
  root.setProperty('--msd-tulsa-temp-color', color);
  root.setProperty('--msd-highlight-color', color);
  root.setProperty('--msd-tulsa-temp-color-minus10', minus10Color);
  root.setProperty('--msd-highlight-color-minus10', minus10Color);
  root.setProperty('--msd-tulsa-temp-color-plus10', plus10Color);
  root.setProperty('--msd-highlight-color-plus10', plus10Color);
  root.setProperty('--msd-tulsa-temp-color-plus20', plus20Color);
  root.setProperty('--msd-highlight-color-plus20', plus20Color);
  if (typeof window !== 'undefined') {
    window.__MSD_TULSA_TEMP__ = {
      temp: hasTemp ? Math.round(payload.temp) : null,
      color,
      colorMinus10: minus10Color,
      colorPlus10: plus10Color,
      colorPlus20: plus20Color,
      moonPhase: payload?.moonPhase ?? null,
      moonrise: payload?.moonrise ?? null,
      moonset: payload?.moonset ?? null
    };
  }
}

function readCachedTulsaWeather() {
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

function writeCachedTulsaWeather(payload) {
  try {
    // Strip heavy rawData before saving to localStorage; keep live rawData in memory for banners
    const { rawData: _omit, ...slim } = payload || {};
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...slim, ts: Date.now() }));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTulsaWeather() {
  const proxyUrl =
    `${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`;
  const directUrl =
    `https://api.openweathermap.org/data/3.0/onecall` +
    `?lat=${TULSA_LAT}&lon=${TULSA_LON}` +
    `&appid=${OPENWEATHER_API_KEY}&units=imperial` +
    `&exclude=minutely`;

  let data = null;

  // 1. Try shared GoDaddy Sub-API cache first (shares 5-min buffer with Weather app)
  try {
    const proxyRes = await fetch(proxyUrl, { cache: 'no-store' });
    if (proxyRes.ok) {
      const proxyJson = await proxyRes.json();
      if (typeof proxyJson?.current?.temp === 'number') {
        data = proxyJson;
        if (proxyJson._proxy) {
          const p = proxyJson._proxy;
          console.log(
            `☁️ MSD GoDaddy Sub-API: ${p.cache_status} (age ${p.cache_age_seconds}s) | ` +
            `Calls today: ${p.calls_today}/${p.daily_limit} (${p.calls_remaining} left)`
          );
        }
      }
    }
  } catch (err) {
    console.warn('[MSD Tulsa Weather] GoDaddy Sub-API unreachable, falling back to direct OpenWeather:', err.message);
  }

  // 2. Automatic direct OpenWeather fallback if proxy is unavailable
  if (!data) {
    const res = await fetch(directUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`OpenWeather Tulsa request failed (${res.status})`);
    }
    data = await res.json();
  }

  const temp = data?.current?.temp;
  if (typeof temp !== 'number' || Number.isNaN(temp)) {
    throw new Error('OpenWeather response missing current.temp');
  }
  const today = data?.daily?.[0] || {};
  const curr  = data?.current || {};
  return {
    temp,
    moonPhase: typeof today.moon_phase === 'number' ? today.moon_phase : null,
    moonrise: typeof today.moonrise === 'number' ? today.moonrise : null,
    moonset: typeof today.moonset === 'number' ? today.moonset : null,
    windSpeed: typeof curr.wind_speed === 'number' ? curr.wind_speed : null,
    windGust: typeof curr.wind_gust === 'number' ? curr.wind_gust : null,
    windDeg: typeof curr.wind_deg === 'number' ? curr.wind_deg : null,
    proxy: data?._proxy || null,
    rawData: data
  };
}

export function initTulsaTempHighlight({
  fallbackColor = '#0f62fe',
  hoverTempOffset = 20,
  refreshIntervalMs = DEFAULT_REFRESH_MS,
  onUpdate = null
} = {}) {
  // 1. Paint immediately from cache (or fallback) so there is zero color flash
  const cached = readCachedTulsaWeather();
  if (cached) {
    const cachedColor = tempToColor(cached.temp) || fallbackColor;
    applyHighlightColorToRoot(cached, cachedColor, hoverTempOffset);
    if (typeof onUpdate === 'function') {
      onUpdate({ ...cached, color: cachedColor, source: 'cache' });
    }
    console.log(`🌡️ MSD Tulsa Weather (cached): ${Math.round(cached.temp)}°F → ${cachedColor}`);
  } else {
    document.documentElement.style.setProperty('--msd-highlight-color', fallbackColor);
    document.documentElement.style.setProperty('--msd-tulsa-temp-color', fallbackColor);
  }

  // 2. Refresh live Tulsa weather if cache is stale or missing
  let inFlight = false;
  const refresh = async (force = false) => {
    if (inFlight) return false;
    const currentCache = readCachedTulsaWeather();
    if (!force && currentCache && Date.now() - currentCache.ts < refreshIntervalMs) {
      return false;
    }
    inFlight = true;
    try {
      const weather = await fetchTulsaWeather();
      const color = tempToColor(weather.temp) || fallbackColor;
      writeCachedTulsaWeather(weather);
      applyHighlightColorToRoot(weather, color, hoverTempOffset);
      if (typeof onUpdate === 'function') {
        onUpdate({ ...weather, color, source: force ? 'manual' : 'live' });
      }
      console.log(`🌡️ MSD Tulsa Weather (${force ? 'refresh' : 'live'}): ${Math.round(weather.temp)}°F → ${color}`);
      return true;
    } catch (err) {
      console.warn('[MSD Tulsa Weather] Could not refresh live data:', err.message);
      return false;
    } finally {
      inFlight = false;
    }
  };

  // Always fetch once on startup so live alerts/banners populate immediately
  // (localStorage cache strips rawData; GoDaddy proxy caches upstream so this is free)
  refresh(true);
  setInterval(() => refresh(true), refreshIntervalMs);

  // 3. Auto-refresh when returning to the tab/app after sleeping past the refresh interval
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refresh(false);
      }
    });
  }

  return {
    refreshNow: () => refresh(true)
  };
}
