// =============================================================================
// 🚨 WEATHER-BANNERS.JS - Spontaneous Weather Banner Popup Cells for MSD
// Mirrors Weather 4.0's alert banner colors, icons, and live trigger rules
// (NWS/OpenWeather alerts, Great/Nice Weather, Temp Drop/Rise, Calendar).
// Appends active banners as temporary 16:10 cells at the bottom of #msdGrid.
// =============================================================================

const WEATHER_IMG_BASE = 'https://randymillerportfolio.com/weather/';

// Weather 4.0 exact banner color map
export const WEATHER_BANNER_COLORS = {
  'DEFAULT':                          'rgba(180, 28, 28, 0.85)',
  'AIR QUALITY':                      'rgba(18, 18, 22, 0.94)',
  'GREAT WEATHER ADVISORY':           'rgba(110, 170, 35, 0.88)',
  'NICE WEATHER ADVISORY':            'rgba(46, 204, 113, 0.78)',
  'TEMPERATURE DROP & RISE ADVISORY': 'rgba(142, 68, 173, 0.85)',
  'TEMPERATURE DROP/RISE ADVISORY':   'rgba(142, 68, 173, 0.85)',
  'TEMPERATURE DROP ADVISORY':        'rgba(41, 128, 185, 0.85)',
  'TEMPERATURE RISE ADVISORY':        'rgba(230, 126, 34, 0.85)',
  'DENSE FOG ADVISORY':               'rgba(128, 128, 128, 0.85)',
  'EXTREME HEAT WARNING':             'hsl(0, 90%, 35%)',
  'EXTREME HEAT WATCH':               'hsl(0, 90%, 25%)',
  'FLOOD ADVISORY':                   'hsl(195, 90%, 45%)',
  'FLOOD WATCH':                      'hsl(195, 90%, 55%)',
  'FLASH FLOOD WARNING':              'hsl(195, 90%, 38%)',
  'HEAT ADVISORY':                    'rgba(250, 38, 38, 0.85)',
  'SEVERE THUNDERSTORM WARNING':      'rgba(220, 38, 38, 0.88)',
  'SEVERE THUNDERSTORM WATCH':        'hsl(280, 90%, 50%)',
  'SPECIAL WEATHER STATEMENT':        'rgba(100, 130, 160, 0.85)',
  'TORNADO WARNING':                  'hsl(0, 90%, 35%)',
  'TORNADO WATCH':                    'hsl(0, 90%, 55%)',
  'WIND ADVISORY':                    'hsl(220, 90%, 38%)',
  'HIGH WIND WARNING':                'hsl(220, 90%, 32%)',
  'WINTER STORM WARNING':             'hsl(210, 85%, 45%)',
  'WINTER WEATHER ADVISORY':          'hsl(205, 75%, 52%)',
  'FREEZE WARNING':                   'hsl(215, 90%, 42%)',
  'FROST ADVISORY':                   'hsl(200, 75%, 50%)',
  'SPRING STARTS':                    'rgba(72, 187, 120, 0.85)',
  'SUMMER STARTS':                    'rgba(236, 151, 31, 0.88)',
  'FALL STARTS':                      'rgba(196, 98, 28, 0.88)',
  'WINTER STARTS':                    'rgba(52, 120, 198, 0.88)',
  'METEOR SHOWER':                    'rgba(78, 52, 168, 0.88)',
  'DST BEGINS':                       'rgba(46, 134, 193, 0.85)',
  'DST ENDS':                         'rgba(93, 109, 126, 0.88)',
  'SOLAR FLARE':                      'rgba(220, 70, 20, 0.88)',
  'SOLAR RADIATION STORM':            'rgba(195, 45, 45, 0.88)',
  'GEOMAGNETIC STORM':                'rgba(130, 50, 190, 0.88)',
  'RADIO BLACKOUT':                   'rgba(180, 40, 80, 0.88)',
  'SOLAR WIND GALE':                  'rgba(210, 105, 30, 0.88)'
};

// Weather 4.0 exact banner icon map (hosted live on Weather app + FA fallback)
export const WEATHER_BANNER_ICONS = {
  'DEFAULT':                          'img/default-wat.svg',
  'GREAT WEATHER ADVISORY':           'img/sun-wat.svg',
  'NICE WEATHER ADVISORY':            'img/sun-wat.svg',
  'TEMPERATURE DROP & RISE ADVISORY': 'img/heat-wat.svg',
  'TEMPERATURE DROP/RISE ADVISORY':   'img/heat-wat.svg',
  'TEMPERATURE DROP ADVISORY':        'img/heat-wat.svg',
  'TEMPERATURE RISE ADVISORY':        'img/heat-wat.svg',
  'DENSE FOG ADVISORY':               'img/fog-wat.svg',
  'EXTREME HEAT WARNING':             'img/heat-wat.svg',
  'EXTREME HEAT WATCH':               'img/heat-wat.svg',
  'FLOOD ADVISORY':                   'img/flood-wat.svg',
  'FLOOD WATCH':                      'img/flood-wat.svg',
  'FLASH FLOOD WARNING':              'img/flood-wat.svg',
  'HEAT ADVISORY':                    'img/heat-wat.svg',
  'SEVERE THUNDERSTORM WARNING':      'img/thun-wat.svg',
  'SEVERE THUNDERSTORM WATCH':        'img/thun-wat.svg',
  'SPECIAL WEATHER STATEMENT':        'img/thun-wat.svg',
  'TORNADO WARNING':                  'img/thun-wat.svg',
  'TORNADO WATCH':                    'img/thun-wat.svg',
  'WIND ADVISORY':                    'img/wind-wat.svg',
  'HIGH WIND WARNING':                'img/wind-wat.svg',
  'SPRING STARTS':                    'fa-solid fa-seedling',
  'SUMMER STARTS':                    'fa-solid fa-sun',
  'FALL STARTS':                      'fa-solid fa-leaf',
  'WINTER STARTS':                    'fa-solid fa-snowflake',
  'METEOR SHOWER':                    'fa-solid fa-meteor',
  'DST BEGINS':                       'fa-solid fa-clock',
  'DST ENDS':                         'fa-solid fa-clock',
  'SOLAR FLARE':                      'fa-solid fa-sun',
  'SOLAR RADIATION STORM':            'fa-solid fa-radiation',
  'GEOMAGNETIC STORM':                'fa-solid fa-magnet',
  'RADIO BLACKOUT':                   'fa-solid fa-tower-broadcast',
  'SOLAR WIND GALE':                  'fa-solid fa-wind'
};

// Weather 4.0 Great/Nice Weather thresholds
const GREAT_WEATHER_TEMP_MIN = 68;
const GREAT_WEATHER_TEMP_MAX = 80;
const GREAT_WEATHER_HUMIDITY_MAX = 65;
const GREAT_WEATHER_WIND_MAX = 20;

const NICE_WEATHER_TEMP_MIN = 60;
const NICE_WEATHER_TEMP_MAX = 85;
const NICE_WEATHER_HUMIDITY_MAX = 75;
const NICE_WEATHER_WIND_MAX = 25;

const DAYLIGHT_BUFFER_SEC = 3600; // 1 hr before sunrise / after sunset
const TEMP_SWING_THRESHOLD_F = 20;

function resolveBannerStyle(eventName, explicitColor = '', explicitIcon = '') {
  const upper = String(eventName || '').toUpperCase().trim();
  let color = explicitColor || WEATHER_BANNER_COLORS.DEFAULT;
  if (!explicitColor) {
    for (const [key, val] of Object.entries(WEATHER_BANNER_COLORS)) {
      if (key !== 'DEFAULT' && upper.includes(key)) {
        color = val;
        break;
      }
    }
  }

  let icon = explicitIcon || WEATHER_BANNER_ICONS.DEFAULT;
  if (!explicitIcon) {
    for (const [key, val] of Object.entries(WEATHER_BANNER_ICONS)) {
      if (key !== 'DEFAULT' && upper.includes(key)) {
        icon = val;
        break;
      }
    }
  }

  const iconUrl = icon.startsWith('fa-') || icon.startsWith('http')
    ? icon
    : `${WEATHER_IMG_BASE}${icon}`;

  let category = 'WEATHER ALERT';
  if (upper.includes('GREAT WEATHER') || upper.includes('NICE WEATHER') || upper.includes('TEMPERATURE DROP') || upper.includes('TEMPERATURE RISE')) {
    category = 'ADVISORY';
  } else if (upper.includes('SOLAR') || upper.includes('GEOMAGNETIC') || upper.includes('RADIO BLACKOUT') || upper.includes('IMF')) {
    category = 'SPACE WEATHER';
  } else if (upper.includes('STARTS') || upper.includes('METEOR') || upper.includes('DST ')) {
    category = 'CALENDAR';
  }

  return { color, icon: iconUrl, category, isTempDrop: upper.includes('TEMPERATURE DROP') };
}

/**
 * Evaluate live Weather 4.0 banners from the shared OneCall payload.
 */
export function evaluateLiveWeatherBanners(onecallData) {
  const banners = [];
  if (!onecallData || typeof onecallData !== 'object') return banners;

  const nowSec = Math.floor(Date.now() / 1000);
  const seenEvents = new Set();

  const pushBanner = (raw) => {
    const event = String(raw?.event || '').trim();
    if (!event) return;
    const key = event.toUpperCase();
    if (seenEvents.has(key)) return;
    seenEvents.add(key);
    const style = resolveBannerStyle(event, raw.color, raw.icon);
    banners.push({
      id: key.replace(/[^A-Z0-9]+/g, '-').toLowerCase(),
      event: key,
      category: raw.category || style.category,
      color: style.color,
      icon: style.icon,
      isTempDrop: style.isTempDrop,
      description: raw.description || '',
      sender: raw.sender_name || ''
    });
  };

  // 1. Official NWS / OpenWeather alerts[]
  const rawAlerts = Array.isArray(onecallData.alerts) ? onecallData.alerts : [];
  rawAlerts.forEach((a) => {
    if (!a || !a.event) return;
    if (typeof a.end === 'number' && a.end > 0 && a.end < nowSec) return;
    pushBanner(a);
  });

  // 2. Great Weather / Nice Weather Advisories (exact Weather 4.0 rules)
  const curr = onecallData.current || {};
  const today = onecallData.daily?.[0] || {};
  const feelsLike = curr.feels_like ?? curr.temp;
  const humidity = curr.humidity;
  const windSpeed = curr.wind_speed;
  const weatherId = curr.weather?.[0]?.id;
  const weatherDesc = String(curr.weather?.[0]?.description || '').toLowerCase().trim();
  const sunrise = today.sunrise;
  const sunset = today.sunset;

  const isDaylightOrTwilight =
    typeof sunrise === 'number' && typeof sunset === 'number'
      ? nowSec >= sunrise - DAYLIGHT_BUFFER_SEC && nowSec < sunset + DAYLIGHT_BUFFER_SEC
      : true;

  const hasPrecip =
    (typeof weatherId === 'number' && weatherId >= 200 && weatherId < 700) ||
    (curr.rain && Object.keys(curr.rain).length > 0) ||
    (curr.snow && Object.keys(curr.snow).length > 0);
  const isBadAtmosphere = typeof weatherId === 'number' && weatherId >= 700 && weatherId < 800;

  if (
    typeof feelsLike === 'number' &&
    typeof humidity === 'number' &&
    typeof windSpeed === 'number' &&
    isDaylightOrTwilight &&
    !hasPrecip &&
    !isBadAtmosphere
  ) {
    const isGreat =
      feelsLike >= GREAT_WEATHER_TEMP_MIN &&
      feelsLike <= GREAT_WEATHER_TEMP_MAX &&
      humidity < GREAT_WEATHER_HUMIDITY_MAX &&
      windSpeed < GREAT_WEATHER_WIND_MAX &&
      weatherDesc !== 'clear sky';

    const isNice =
      feelsLike >= NICE_WEATHER_TEMP_MIN &&
      feelsLike <= NICE_WEATHER_TEMP_MAX &&
      humidity <= NICE_WEATHER_HUMIDITY_MAX &&
      windSpeed <= NICE_WEATHER_WIND_MAX;

    if (isGreat) {
      pushBanner({ event: 'GREAT WEATHER ADVISORY' });
    } else if (isNice) {
      pushBanner({ event: 'NICE WEATHER ADVISORY' });
    }
  }

  // 3. Temperature Drop / Rise Advisories (20°F+ swing within next 24h)
  const hourly = Array.isArray(onecallData.hourly) ? onecallData.hourly.slice(0, 24) : [];
  if (typeof curr.temp === 'number' && hourly.length > 2) {
    let minNext = curr.temp;
    let maxNext = curr.temp;
    hourly.forEach((h) => {
      if (typeof h?.temp === 'number') {
        if (h.temp < minNext) minNext = h.temp;
        if (h.temp > maxNext) maxNext = h.temp;
      }
    });
    const hasBigDrop = curr.temp - minNext >= TEMP_SWING_THRESHOLD_F;
    const hasBigRise = maxNext - curr.temp >= TEMP_SWING_THRESHOLD_F;
    if (hasBigDrop && hasBigRise) {
      pushBanner({ event: 'TEMPERATURE DROP & RISE ADVISORY' });
    } else if (hasBigDrop) {
      pushBanner({ event: 'TEMPERATURE DROP ADVISORY' });
    } else if (hasBigRise) {
      pushBanner({ event: 'TEMPERATURE RISE ADVISORY' });
    }
  }

  return banners;
}

/**
 * Two realistic test examples so you can immediately preview and tune banner cells on MSD.
 */
function buildTestWeatherBanners() {
  const samples = [
    { event: 'TORNADO WATCH', category: 'WEATHER ALERT' },
    { event: 'NICE WEATHER ADVISORY', category: 'ADVISORY' }
  ];
  return samples.map((s) => {
    const style = resolveBannerStyle(s.event);
    return {
      id: `test-${s.event.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      event: s.event,
      category: s.category || style.category,
      color: style.color,
      icon: style.icon,
      isTempDrop: style.isTempDrop,
      isTest: true
    };
  });
}

export function initWeatherBannersModule(config = {}) {
  const {
    enabled = true,
    testMode = false,
    weatherAppUrl = 'https://randymillerportfolio.com/weather/',
    gridEl = document.getElementById('msdGrid')
  } = config;

  if (!enabled || !gridEl) {
    return { updateFromOneCall: () => {} };
  }

  let lastSignature = '';

  function renderBanners(banners) {
    const list = Array.isArray(banners) ? banners : [];
    const sig = list.map((b) => `${b.id}|${b.event}|${b.color}`).join(';;');
    if (sig === lastSignature) return;
    lastSignature = sig;

    // Remove any previously injected banner cells
    gridEl.querySelectorAll('.msd-cell-weather-banner').forEach((el) => el.remove());

    list.forEach((banner) => {
      const cell = document.createElement('div');
      cell.className = 'msd-cell msd-cell-weather-banner';
      cell.dataset.bannerId = banner.id;

      const card = document.createElement('section');
      card.className = 'msd-module msd-module-weather-banner';
      card.setAttribute('aria-label', banner.event);
      card.title = `${banner.event} — Open Weather App`;
      card.style.setProperty('--msd-banner-bg', banner.color);
      card.addEventListener('click', () => {
        window.location.href = weatherAppUrl;
      });

      const stack = document.createElement('div');
      stack.className = 'msd-banner-stack';

      if (banner.icon.startsWith('fa-')) {
        const iconEl = document.createElement('i');
        iconEl.className = `${banner.icon} msd-banner-fa-icon`;
        iconEl.setAttribute('aria-hidden', 'true');
        stack.appendChild(iconEl);
      } else {
        const img = document.createElement('img');
        img.className = `msd-banner-icon${banner.isTempDrop ? ' is-temp-drop' : ''}`;
        img.src = banner.icon;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.draggable = false;
        stack.appendChild(img);
      }

      const title = document.createElement('div');
      title.className = 'msd-banner-title';
      title.textContent = banner.event;
      stack.appendChild(title);

      card.appendChild(stack);

      const cellTitle = document.createElement('div');
      cellTitle.className = 'msd-cell-title';
      cellTitle.textContent = banner.isTest ? `${banner.category} · TEST` : banner.category;

      cell.appendChild(card);
      cell.appendChild(cellTitle);
      gridEl.appendChild(cell);

      // Smooth opacity fade-in (Rule #5)
      void cell.offsetWidth;
      requestAnimationFrame(() => {
        cell.classList.add('is-visible');
      });
    });
  }

  function updateFromOneCall(onecallData) {
    const live = evaluateLiveWeatherBanners(onecallData);
    const combined = testMode ? [...live, ...buildTestWeatherBanners()] : live;
    renderBanners(combined);
  }

  // If test mode is on, render the 2 example banner cells immediately on startup
  if (testMode) {
    renderBanners(buildTestWeatherBanners());
  }

  return {
    updateFromOneCall
  };
}
