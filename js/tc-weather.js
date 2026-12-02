// =============================================================================
// ❄️ TC-WEATHER.JS - Traverse City, Michigan Live Weather Cell
// Top 1/3: "TC 42°" (colored in Traverse City's own 10° temp bracket)
// Bottom 2/3: Cleanly reserved blank for future Traverse City data (snow, etc.)
// Title underneath: Live Michigan time, e.g. "MICH 7:43 AM"
// =============================================================================

import { tempToColor } from './tulsa-temp.js';

const TC_LAT             = 44.7631;
const TC_LON             = -85.6206;
const TC_TZ              = 'America/Detroit';
const ONECALL_PROXY_URL  = 'https://randymillerportfolio.com/api/onecall-proxy.php';
const CACHE_KEY          = 'msd_tc_weather_cache_v1';

function formatMichTitleTime() {
  try {
    const clock = new Intl.DateTimeFormat('en-US', {
      timeZone: TC_TZ,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
      .format(new Date())
      .toUpperCase();
    return `MICH ${clock}`;
  } catch (_) {
    return 'MICH';
  }
}

function readCachedTc() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.temp === 'number') return parsed;
  } catch (_) {}
  return null;
}

function writeCachedTc(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, ts: Date.now() }));
  } catch (_) {}
}

export function initTcWeatherModule({
  enabled = true,
  refreshIntervalMs = 5 * 60 * 1000
} = {}) {
  const cellEl   = document.getElementById('msdCellTcWeather');
  const moduleEl = document.getElementById('msdModuleTcWeather');
  const tempEl   = document.getElementById('msdTcTempVal');
  const titleEl  = document.getElementById('msdTcTitle');

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  const updateTitleClock = () => {
    if (titleEl) titleEl.textContent = formatMichTitleTime();
  };

  const renderTemp = (tempNum) => {
    if (typeof tempNum !== 'number' || Number.isNaN(tempNum)) return;
    const rounded = Math.round(tempNum);
    const color = tempToColor(rounded) || '#ffffff';
    if (tempEl) {
      tempEl.textContent = `${rounded}°`;
      tempEl.style.color = color;
    }
    moduleEl.classList.add('is-loaded');
  };

  const fetchTcWeather = async () => {
    try {
      const url = `${ONECALL_PROXY_URL}?lat=${TC_LAT}&lon=${TC_LON}&units=imperial&_t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const t = json?.current?.temp;
      if (typeof t === 'number' && !Number.isNaN(t)) {
        writeCachedTc({ temp: t });
        renderTemp(t);
      }
    } catch (_) {
      // Keep cached temp on transient network hiccup
    }
  };

  // Warm paint from cache + live clock immediately
  updateTitleClock();
  const cached = readCachedTc();
  if (cached) renderTemp(cached.temp);

  fetchTcWeather();

  if (refreshIntervalMs > 0) {
    setInterval(fetchTcWeather, refreshIntervalMs);
  }
  setInterval(updateTitleClock, 15000);

  moduleEl.addEventListener('click', () => {
    fetchTcWeather();
    updateTitleClock();
  });

  return { refresh: fetchTcWeather };
}
