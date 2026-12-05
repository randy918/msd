// =============================================================================
// 🌅🌙 SUN-MOON-FILLERS.JS - Temporary 1x1 Gap-Filler Popup Cells for 4xN Grid
// Fills occasional 1x1 grid gaps (to complete a clean 4xN desktop / 2xN mobile
// rectangle) in strict priority order:
//   1. Next Sunrise  (#msdCellFillerSunrise)
//   2. Next Sunset   (#msdCellFillerSunset)
//   3. Next Moonrise (#msdCellFillerMoonrise)
//   4. Next Moonset  (#msdCellFillerMoonset)
// Zero extra OpenWeather API asks — powered by Tulsa OneCall daily[0..4] with
// localStorage persistence + pure-JS Tulsa astronomical fallback.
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

function formatTulsaHmAmpm(epochSec) {
  if (typeof epochSec !== 'number' || !Number.isFinite(epochSec) || epochSec <= 0) {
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
    const dayPeriod = (parts.find((p) => p.type === 'dayPeriod')?.value || 'a').toLowerCase();
    return {
      hm: `${hour}:${minute}`,
      ampm: dayPeriod.startsWith('p') ? 'p' : 'a'
    };
  } catch {
    const d = new Date(epochSec * 1000);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'p' : 'a';
    h = h % 12 || 12;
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
      moonset: d?.moonset || 0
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

  let nextSunrise  = pickEarliestFuture('sunrise');
  let nextSunset   = pickEarliestFuture('sunset');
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

  return {
    sunrise:  nextSunrise,
    sunset:   nextSunset,
    moonrise: nextMoonrise,
    moonset:  nextMoonset
  };
}

export function initSunMoonFillersModule({
  enabled = true,
  weatherAppUrl = 'https://randymillerportfolio.com/weather/'
} = {}) {
  const specs = [
    {
      key: 'sunrise',
      cellId: 'msdCellFillerSunrise',
      moduleId: 'msdModuleFillerSunrise',
      hmId: 'msdFillerSunriseHm',
      ampmId: 'msdFillerSunriseAmpm',
      titleId: 'msdFillerSunriseTitle',
      fullTitle: 'NEXT SUNRISE',
      shortTitle: 'SUNRISE'
    },
    {
      key: 'sunset',
      cellId: 'msdCellFillerSunset',
      moduleId: 'msdModuleFillerSunset',
      hmId: 'msdFillerSunsetHm',
      ampmId: 'msdFillerSunsetAmpm',
      titleId: 'msdFillerSunsetTitle',
      fullTitle: 'NEXT SUNSET',
      shortTitle: 'SUNSET'
    },
    {
      key: 'moonrise',
      cellId: 'msdCellFillerMoonrise',
      moduleId: 'msdModuleFillerMoonrise',
      hmId: 'msdFillerMoonriseHm',
      ampmId: 'msdFillerMoonriseAmpm',
      titleId: 'msdFillerMoonriseTitle',
      fullTitle: 'NEXT MOONRISE',
      shortTitle: 'MOONRISE'
    },
    {
      key: 'moonset',
      cellId: 'msdCellFillerMoonset',
      moduleId: 'msdModuleFillerMoonset',
      hmId: 'msdFillerMoonsetHm',
      ampmId: 'msdFillerMoonsetAmpm',
      titleId: 'msdFillerMoonsetTitle',
      fullTitle: 'NEXT MOONSET',
      shortTitle: 'MOONSET'
    }
  ];

  let latestDaily = readCachedDaily();

  specs.forEach((s) => {
    const modEl = document.getElementById(s.moduleId);
    if (modEl && weatherAppUrl) {
      modEl.title = `${s.fullTitle} — Open Weather App`;
      modEl.addEventListener('click', () => {
        window.location.href = weatherAppUrl;
      });
    }
  });

  const renderAll = () => {
    if (!enabled) return;
    const nextEvents = findNextSunMoonEvents(latestDaily);
    specs.forEach((s) => {
      const hmEl    = document.getElementById(s.hmId);
      const ampmEl  = document.getElementById(s.ampmId);
      const titleEl = document.getElementById(s.titleId);
      const { hm, ampm } = formatTulsaHmAmpm(nextEvents[s.key]);
      if (hmEl) hmEl.textContent = hm;
      if (ampmEl) ampmEl.textContent = ampm;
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
  };

  // Initial paint immediately from cache / astronomical fallback
  renderAll();

  // Warm-fetch shared GoDaddy OneCall cache once if moonrise/moonset aren't cached yet
  if (enabled && (!latestDaily || !latestDaily[0]?.moonrise)) {
    fetch(`${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`, {
      cache: 'no-store'
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.daily) && json.daily.length > 0) {
          latestDaily = json.daily;
          writeCachedDaily(json.daily);
          renderAll();
        }
      })
      .catch(() => {});
  }

  // Re-evaluate every 30s so passing sunrise/sunset/moonrise/moonset rolls immediately to the next one
  if (enabled) {
    setInterval(renderAll, 30000);
  }

  return {
    updateFromOneCall(oneCallData) {
      if (Array.isArray(oneCallData?.daily) && oneCallData.daily.length > 0) {
        latestDaily = oneCallData.daily;
        writeCachedDaily(oneCallData.daily);
        renderAll();
      }
    },
    refreshTitles() {
      renderAll();
    }
  };
}
