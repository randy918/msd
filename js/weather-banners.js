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

// Punchy 2-line poster titles inside the colored card so verbose NWS/forecast names
// never wrap to 3-4 lines or stretch card height (full official name still shows in modal)
const COMPACT_CARD_TITLES = {
  'TEMPERATURE DROP & RISE ADVISORY': ['TEMP SWING', 'ADVISORY'],
  'TEMPERATURE DROP/RISE ADVISORY':   ['TEMP SWING', 'ADVISORY'],
  'TEMPERATURE DROP ADVISORY':        ['TEMP DROP', 'ADVISORY'],
  'TEMPERATURE RISE ADVISORY':        ['TEMP RISE', 'ADVISORY'],
  'GREAT WEATHER ADVISORY':           ['GREAT DAY', 'ADVISORY'],
  'NICE WEATHER ADVISORY':            ['NICE DAY', 'ADVISORY'],
  'WINTER WEATHER ADVISORY':          ['WINTER', 'ADVISORY'],
  'WINTER STORM WARNING':             ['WINTER STORM', 'WARNING'],
  'SEVERE THUNDERSTORM WARNING':      ['SEVERE STORM', 'WARNING'],
  'SEVERE THUNDERSTORM WATCH':        ['SEVERE STORM', 'WATCH'],
  'SPECIAL WEATHER STATEMENT':        ['WEATHER', 'STATEMENT'],
  'EXTREME HEAT WARNING':             ['EXTREME HEAT', 'WARNING'],
  'EXTREME HEAT WATCH':               ['EXTREME HEAT', 'WATCH'],
  'FLASH FLOOD WARNING':              ['FLASH FLOOD', 'WARNING'],
  'HIGH WIND WARNING':                ['HIGH WIND', 'WARNING'],
  'DENSE FOG ADVISORY':               ['DENSE FOG', 'ADVISORY'],
  'SOLAR RADIATION STORM':            ['RADIATION', 'STORM'],
  'GEOMAGNETIC STORM':                ['GEOMAGNETIC', 'STORM'],
  'SOLAR WIND GALE':                  ['SOLAR WIND', 'GALE']
};

function formatCompactCardLines(eventName) {
  const upper = String(eventName || 'WEATHER ALERT').toUpperCase().trim().replace(/\s+/g, ' ');
  if (COMPACT_CARD_TITLES[upper]) {
    return COMPACT_CARD_TITLES[upper];
  }
  // Automatically split into 2 balanced lines if possible so card height stays crisp
  const words = upper.split(' ');
  if (words.length <= 1) return [upper];
  if (words.length === 2) return [words[0], words[1]];
  const last = words[words.length - 1];
  const firstPart = words.slice(0, -1).join(' ');
  return [firstPart, last];
}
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
const TEMP_CHANGE_ADVISORY_THRESHOLD_F = 15; // Exact Weather 4.0 rule: 15°F+ day-to-day High/Low shift (today vs tomorrow)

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

function formatNwsText(text, alertColor) {
  if (!text) return '<p>No detailed description available.</p>';

  let processed = String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  processed = processed.replace(/\n{2,}/g, ' @@@ ');
  processed = processed.replace(/(?:\s|\n)*[•*]\s+/g, ' @@@ * ');
  processed = processed.replace(/\n/g, ' ');
  processed = processed.toLowerCase();
  processed = processed.replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, sep, letter) => sep + letter.toUpperCase());

  const properNouns = [
    'Oklahoma', 'Kansas', 'Arkansas', 'Missouri', 'Texas', 'Osage Nation', 'AR', 'KS', 'MO', 'TX',
    'Tulsa', 'Osage', 'Washington', 'Nowata', 'Craig', 'Ottawa', 'Pawnee', 'Delaware', 'Adair',
    'Creek', 'Mayes', 'Rogers', 'Cherokee', 'Wagoner', 'Okmulgee', 'Muskogee', 'McIntosh',
    'Broken Arrow', 'Owasso', 'Bixby', 'Jenks', 'Sand Springs', 'Sapulpa', 'Claremore',
    'Tulsa International Airport', 'Bartlesville', 'Tahlequah', 'Pryor', 'Pawhuska',
    'NWS', 'CDT', 'CST', 'Doppler', 'National Weather Service', 'OK',
    'NOAA', 'SWPC', 'GOES', 'NASA', 'GPS', 'CME', 'IMF', 'Bz', 'Kp',
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
  ];
  properNouns.forEach((noun) => {
    const regex = new RegExp(`\\b${noun}\\b`, 'gi');
    processed = processed.replace(regex, noun);
  });

  processed = '<p>' + processed.replace(/\s*@@@\s*/g, '</p><p>') + '</p>';
  processed = processed.replace(/<p>[\s\S]*?<\/p>/gi, (match) => {
    const textOnly = match.replace(/<[^>]+>/g, '').replace(/&[a-zA-Z0-9#]+;/gi, '').trim();
    return textOnly.replace(/[^a-zA-Z0-9]/g, '') === '' ? '' : match;
  });
  processed = processed.replace(/<p>([^a-zA-Z]*)([a-z])/g, (m, nonLetters, letter) => '<p>' + nonLetters + letter.toUpperCase());

  const bulletStyle = alertColor ? ` style="color: ${alertColor};"` : '';
  processed = processed.replace(
    /<p>\s*[•*]+\s+/gi,
    `<p class="msd-alert-bullet"><span class="msd-alert-heavy-bullet"${bulletStyle}>&bull;</span>&nbsp;&nbsp;`
  );
  processed = processed.replace(/\b([1-9]|1[0-2])([0-5][0-9])\s*(am|pm)\b/gi, '$1:$2 $3');
  return processed;
}

function openWeatherAlertModal(banner) {
  if (!banner) return;
  let overlay = document.getElementById('msdAlertModalOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'msdAlertModalOverlay';
    overlay.className = 'msd-alert-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    document.body.appendChild(overlay);
  }

  let closeTimer = null;
  const closeModal = () => {
    overlay.classList.remove('is-active');
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      overlay.style.display = 'none';
      overlay.innerHTML = '';
    }, 320);
  };

  overlay.onclick = (e) => {
    if (Date.now() - (overlay._openedAt || 0) < 300) return;
    if (e.target === overlay) closeModal();
  };

  overlay._closeModalFn = closeModal;
  if (!overlay._hasEscListener) {
    overlay._hasEscListener = true;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-active')) {
        overlay._closeModalFn?.();
      }
    });
  }

  // Format title matching Weather 4.0 (pair word 2 & 3 with nbsp)
  const rawTitle = String(banner.event || 'Weather Alert').toUpperCase().replace(/\bBZ\b/g, 'Bz');
  const words = rawTitle.split(' ');
  if (words.length > 2) {
    words[1] = `${words[1]}&nbsp;${words[2]}`;
    words.splice(2, 1);
  }
  const titleHtml = words.join(' ');
  const color = banner.color || WEATHER_BANNER_COLORS.DEFAULT;
  const icon = banner.icon || '';
  const bodyHtml = formatNwsText(banner.description, color);

  let iconHtml = '';
  if (icon) {
    if (icon.startsWith('fa-')) {
      iconHtml = `<div class="msd-alert-modal-icon is-fa" style="color: ${color};"><i class="${icon}"></i></div>`;
    } else {
      const dropCls = banner.isTempDrop ? ' is-temp-drop' : '';
      iconHtml = `<div class="msd-alert-modal-icon is-mask${dropCls}" style="background-color: ${color}; -webkit-mask-image: url('${icon}'); mask-image: url('${icon}');"></div>`;
    }
  }

  overlay.innerHTML = `
    <div class="msd-alert-modal-content" style="border-top-color: ${color};">
      <button type="button" class="msd-alert-modal-close" aria-label="Close alert details">&times;</button>
      ${iconHtml}
      <div class="msd-alert-modal-title" style="color: ${color};">${titleHtml}</div>
      ${banner.modalSubtitle || banner.subtitle ? `<div class="msd-alert-modal-subtitle">${banner.modalSubtitle || banner.subtitle}</div>` : ''}
      <div class="msd-alert-modal-body">${bodyHtml}</div>
    </div>
  `;

  const closeBtn = overlay.querySelector('.msd-alert-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeModal();
    });
  }

  overlay._openedAt = Date.now();
  overlay.style.display = 'flex';
  void overlay.offsetWidth;
  requestAnimationFrame(() => {
    overlay.classList.add('is-active');
  });
}

const WEEKDAY_NAMES_FULL = [
  'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'
];
const MONTH_NAMES_SHORT = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
];

function startOfLocalDayMs(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function formatBannerTiming(endUnixSec, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof endUnixSec !== 'number' || Number.isNaN(endUnixSec) || endUnixSec <= 0) {
    return {
      lines: ['ADVISORY'],
      modalSubtitle: 'ACTIVE ADVISORY'
    };
  }
  const endDate = new Date(endUnixSec * 1000);
  if (Number.isNaN(endDate.getTime())) {
    return {
      lines: ['ADVISORY'],
      modalSubtitle: 'ACTIVE ADVISORY'
    };
  }

  const nowDate = new Date(nowSec * 1000);
  const dayDiff = Math.round((startOfLocalDayMs(endDate) - startOfLocalDayMs(nowDate)) / 86400000);

  let h = endDate.getHours();
  const m = endDate.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const timePart = m === 0 ? `${h}${ampm}` : `${h}:${String(m).padStart(2, '0')}${ampm}`;
  const line1 = `UNTIL ${timePart}`;

  const weekday = WEEKDAY_NAMES_FULL[endDate.getDay()];
  const monthDay = `${MONTH_NAMES_SHORT[endDate.getMonth()]} ${endDate.getDate()}`;

  if (dayDiff <= 0) {
    return {
      lines: [line1],
      modalSubtitle: `${line1} TODAY`
    };
  }
  if (dayDiff === 1) {
    return {
      lines: [line1, 'TOMORROW'],
      modalSubtitle: `${line1} TOMORROW · ${weekday.slice(0, 3)} ${monthDay}`
    };
  }
  if (dayDiff <= 6) {
    return {
      lines: [line1, weekday],
      modalSubtitle: `${line1} ${weekday} · ${monthDay}`
    };
  }
  return {
    lines: [line1, monthDay],
    modalSubtitle: `${line1} · ${weekday.slice(0, 3)} ${monthDay}`
  };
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
    const timing = Array.isArray(raw.subtitleLines) && raw.subtitleLines.length > 0
      ? {
          lines: raw.subtitleLines,
          modalSubtitle: raw.modalSubtitle || raw.subtitleLines.join(' · ')
        }
      : raw.untilLabel
        ? { lines: [String(raw.untilLabel).toUpperCase()], modalSubtitle: raw.untilLabel }
        : formatBannerTiming(raw.end, nowSec);

    banners.push({
      id: key.replace(/[^A-Z0-9]+/g, '-').toLowerCase(),
      event: key,
      cardLines: formatCompactCardLines(key),
      subtitleLines: timing.lines,
      subtitle: timing.lines.join(' '),
      modalSubtitle: timing.modalSubtitle,
      color: style.color,
      icon: style.icon,
      isTempDrop: style.isTempDrop,
      start: typeof raw.start === 'number' && raw.start > 0 ? raw.start : null,
      end: typeof raw.end === 'number' && raw.end > 0 ? raw.end : null,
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
      const endTs = typeof sunset === 'number' ? sunset + DAYLIGHT_BUFFER_SEC : null;
      pushBanner({
        event: 'GREAT WEATHER ADVISORY',
        end: endTs,
        description:
          `Current conditions are exceptionally pleasant:\n` +
          `• Feels Like: ${Math.round(feelsLike)}°F\n` +
          `• Humidity: ${Math.round(humidity)}%\n` +
          `• Wind Speed: ${Math.round(windSpeed)} mph\n` +
          `• Sky: Cloud Shade\n\n` +
          `Perfect shaded weather to head outdoors and enjoy the day!`
      });
    } else if (isNice) {
      const endTs = typeof sunset === 'number' ? sunset + DAYLIGHT_BUFFER_SEC : null;
      pushBanner({
        event: 'NICE WEATHER ADVISORY',
        end: endTs,
        description:
          `Current conditions are nice and pleasant:\n` +
          `• Feels Like: ${Math.round(feelsLike)}°F\n` +
          `• Humidity: ${Math.round(humidity)}%\n` +
          `• Wind Speed: ${Math.round(windSpeed)} mph\n\n` +
          `Great conditions to spend some time outside.`
      });
    }
  }

  // 3. Temperature Drop / Rise Advisories (exact Weather 4.0 rule: Tomorrow's High/Low differs 15°F+ from Today's High/Low)
  const tomorrow = onecallData.daily?.[1];
  if (today?.temp && tomorrow?.temp) {
    const todayHigh = today.temp.max;
    const todayLow = today.temp.min;
    const tomorrowHigh = tomorrow.temp.max;
    const tomorrowLow = tomorrow.temp.min;

    if (
      typeof todayHigh === 'number' && typeof todayLow === 'number' &&
      typeof tomorrowHigh === 'number' && typeof tomorrowLow === 'number'
    ) {
      const diffHigh = tomorrowHigh - todayHigh;
      const diffLow = tomorrowLow - todayLow;

      const isHighDrop = diffHigh <= -TEMP_CHANGE_ADVISORY_THRESHOLD_F;
      const isHighRise = diffHigh >= TEMP_CHANGE_ADVISORY_THRESHOLD_F;
      const isLowDrop = diffLow <= -TEMP_CHANGE_ADVISORY_THRESHOLD_F;
      const isLowRise = diffLow >= TEMP_CHANGE_ADVISORY_THRESHOLD_F;

      const hasDrop = isHighDrop || isLowDrop;
      const hasRise = isHighRise || isLowRise;

      if (hasDrop || hasRise) {
        let eventTitle = 'TEMPERATURE DROP ADVISORY';
        if (hasDrop && hasRise) {
          eventTitle = 'TEMPERATURE DROP/RISE ADVISORY';
        } else if (hasRise) {
          eventTitle = 'TEMPERATURE RISE ADVISORY';
        }

        const changesText = [];
        if (isHighDrop) {
          changesText.push(`• High Temperature: Drops by ${Math.abs(Math.round(diffHigh))}°F tomorrow (from ${Math.round(todayHigh)}°F to ${Math.round(tomorrowHigh)}°F)`);
        } else if (isHighRise) {
          changesText.push(`• High Temperature: Rises by ${Math.round(diffHigh)}°F tomorrow (from ${Math.round(todayHigh)}°F to ${Math.round(tomorrowHigh)}°F)`);
        }

        if (isLowDrop) {
          changesText.push(`• Low Temperature: Drops by ${Math.abs(Math.round(diffLow))}°F tomorrow (from ${Math.round(todayLow)}°F to ${Math.round(tomorrowLow)}°F)`);
        } else if (isLowRise) {
          changesText.push(`• Low Temperature: Rises by ${Math.round(diffLow)}°F tomorrow (from ${Math.round(todayLow)}°F to ${Math.round(tomorrowLow)}°F)`);
        }

        pushBanner({
          event: eventTitle,
          sender_name: '24-Hour Forecast Analysis',
          subtitleLines: ['TOMORROW'],
          modalSubtitle: 'TOMORROW FORECAST SHIFT',
          description:
            `Significant day-to-day temperature change expected tomorrow:\n\n` +
            `• Today's Forecast: High ${Math.round(todayHigh)}°F / Low ${Math.round(todayLow)}°F\n` +
            `• Tomorrow's Forecast: High ${Math.round(tomorrowHigh)}°F / Low ${Math.round(tomorrowLow)}°F\n\n` +
            `Noteworthy Temperature Changes (${TEMP_CHANGE_ADVISORY_THRESHOLD_F}°F+ Shift):\n` +
            `${changesText.join('\n')}\n\n` +
            `Plan ahead for shifting weather conditions tomorrow!`
        });
      }
    }
  }

  return banners;
}

/**
 * Two realistic test examples so you can immediately preview and tune banner cells on MSD.
 */
function buildTestWeatherBanners() {
  const now = new Date();
  const twoDaysOut3pm = Math.floor(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 15, 0, 0).getTime() / 1000
  );
  const eighteenMinsOut = Math.floor(Date.now() / 1000) + 18 * 60;
  const samples = [
    {
      event: 'WIND ADVISORY',
      end: twoDaysOut3pm,
      description:
        'THE NATIONAL WEATHER SERVICE IN TULSA HAS ISSUED A WIND ADVISORY.\n\n' +
        '* WINDS... South winds 20 to 30 mph with gusts up to 45 mph expected.\n' +
        '* WHERE... Tulsa, Osage, Rogers, Creek, and Wagoner Counties.\n' +
        '* IMPACTS... Gusty winds will blow around unsecured outdoor objects.'
    },
    {
      event: 'TORNADO WATCH',
      end: eighteenMinsOut,
      description:
        'THE NATIONAL WEATHER SERVICE HAS ISSUED TORNADO WATCH FOR TULSA, OSAGE, ROGERS, AND WAGONER COUNTIES UNTIL 800 PM CST.\n\n' +
        '* WHAT... Scattered severe thunderstorms capable of producing a few tornadoes, large hail up to ping pong ball size, and damaging wind gusts up to 70 mph.\n' +
        '* WHERE... Tulsa, Broken Arrow, Owasso, Bixby, Jenks, and Sand Springs.\n' +
        '* IMPACTS... Flying debris will be dangerous to those caught without shelter. Review your shelter plan and stay tuned to NWS updates.'
    }
  ];
  return samples.map((s) => {
    const style = resolveBannerStyle(s.event);
    const timing = formatBannerTiming(s.end);
    return {
      id: `test-${s.event.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      event: s.event,
      cardLines: formatCompactCardLines(s.event),
      subtitleLines: timing.lines,
      subtitle: timing.lines.join(' '),
      modalSubtitle: timing.modalSubtitle,
      description: s.description,
      color: style.color,
      icon: style.icon,
      isTempDrop: style.isTempDrop,
      start: typeof s.start === 'number' && s.start > 0 ? s.start : null,
      end: typeof s.end === 'number' && s.end > 0 ? s.end : null,
      isTest: true
    };
  });
}

export function initWeatherBannersModule(config = {}) {
  const {
    enabled = true,
    testMode = false,
    weatherAppUrl = 'https://randymillerportfolio.com/weather/',
    imminentRedEnabled = true,
    imminentWindowMin = 30,
    onLayoutChange = null,
    gridEl = document.getElementById('msdGrid')
  } = config;

  if (!enabled || !gridEl) {
    return { updateFromOneCall: () => {} };
  }

  let lastSignature = '';

  function syncBannerImminentStrokes() {
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = Math.max(1, Number(imminentWindowMin) || 30) * 60;
    let removedExpired = false;

    gridEl.querySelectorAll('.msd-cell-weather-banner').forEach((cellEl) => {
      const cardEl = cellEl.querySelector('.msd-module-weather-banner');
      if (!cardEl) return;
      const startSec = Number(cardEl.dataset.startSec || 0);
      const endSec   = Number(cardEl.dataset.endSec || 0);
      const isTest   = cardEl.dataset.isTest === '1';

      if (!isTest && endSec > 0 && nowSec >= endSec) {
        cellEl.remove();
        removedExpired = true;
        return;
      }

      const inFinalEndWindow = endSec > nowSec && (endSec - nowSec) <= windowSec;
      const inIncomingStartWindow = startSec > nowSec && (startSec - nowSec) <= windowSec;
      const shouldRed = Boolean(imminentRedEnabled && (inFinalEndWindow || inIncomingStartWindow));
      cardEl.classList.toggle('is-imminent-red', shouldRed);
    });

    if (removedExpired) {
      lastSignature = '';
      if (typeof onLayoutChange === 'function') onLayoutChange();
    }
  }

  function renderBanners(banners) {
    const list = Array.isArray(banners) ? banners : [];
    const sig = list
      .map((b) => `${b.id}|${b.event}|${(b.subtitleLines || [b.subtitle]).join('/')}|${b.color}`)
      .join(';;');
    if (sig === lastSignature) return;
    lastSignature = sig;

    // Remove any previously injected banner cells
    gridEl.querySelectorAll('.msd-cell-weather-banner').forEach((el) => el.remove());

    // Keep Wind weather banners adjacent to #msdCellWind, and other Tulsa weather banners near #msdCellDoppler
    let windAnchor  = document.getElementById('msdCellWind');
    let tulsaAnchor = document.getElementById('msdCellDoppler') || document.getElementById('msdCellTulsaSnow');

    list.forEach((banner) => {
      const subLines = Array.isArray(banner.subtitleLines) && banner.subtitleLines.length > 0
        ? banner.subtitleLines
        : [String(banner.subtitle || 'ADVISORY').toUpperCase()];
      const isTwoLine = subLines.length > 1;

      const cell = document.createElement('div');
      cell.className = `msd-cell msd-cell-weather-banner${isTwoLine ? ' is-two-line-title' : ''}`;
      cell.dataset.bannerId = banner.id;

      // 1) Invisible standard-cell sizer (16:10 card + 1-line title) locks max Y-size to 100.00%
      //    of a normal row cell; when isTwoLine is true, the real card automatically shortens by
      //    the exact pixel height of the 2nd title line + gap!
      const sizer = document.createElement('div');
      sizer.className = 'msd-banner-cell-sizer';
      sizer.setAttribute('aria-hidden', 'true');
      const moduleSizer = document.createElement('div');
      moduleSizer.className = 'msd-banner-module-sizer';
      const titleSizer = document.createElement('div');
      titleSizer.className = 'msd-cell-title';
      titleSizer.textContent = 'UNTIL';
      sizer.appendChild(moduleSizer);
      sizer.appendChild(titleSizer);

      // 2) Real interactive flex column constrained to exact sizer height
      const bodyCol = document.createElement('div');
      bodyCol.className = 'msd-banner-cell-body';

      const card = document.createElement('section');
      card.className = 'msd-module msd-module-weather-banner';
      card.setAttribute('aria-label', banner.event);
      card.title = `${banner.event} — Click for details`;
      card.style.setProperty('--msd-banner-bg', banner.color);
      if (typeof banner.start === 'number' && banner.start > 0) {
        card.dataset.startSec = String(banner.start);
      }
      if (typeof banner.end === 'number' && banner.end > 0) {
        card.dataset.endSec = String(banner.end);
      }
      if (banner.isTest) {
        card.dataset.isTest = '1';
      }
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        openWeatherAlertModal(banner);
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
      const cardLines = Array.isArray(banner.cardLines) && banner.cardLines.length > 0
        ? banner.cardLines
        : formatCompactCardLines(banner.event);
      cardLines.forEach((lineText) => {
        const lineSpan = document.createElement('span');
        lineSpan.className = 'msd-banner-card-line';
        lineSpan.textContent = lineText;
        title.appendChild(lineSpan);
      });
      stack.appendChild(title);

      card.appendChild(stack);

      const cellTitle = document.createElement('div');
      cellTitle.className = 'msd-cell-title msd-banner-cell-title';
      const cleanSubParts = subLines.map((s) => String(s || '').trim()).filter(Boolean);
      const oneLineSub = cleanSubParts.join(' · ');
      const multiLineSub = cleanSubParts.join('\n');
      cellTitle.textContent = oneLineSub;

      bodyCol.appendChild(card);
      bodyCol.appendChild(cellTitle);

      cell.appendChild(sizer);
      cell.appendChild(bodyCol);

      const isWindWeatherBanner =
        /\bWIND\b/i.test(banner.event) && !/\bSOLAR\s+WIND\b/i.test(banner.event);
      const isSpaceOrCalendarBanner =
        /\b(SOLAR|GEOMAGNETIC|RADIO\s+BLACKOUT|METEOR\s+SHOWER|DST\s+(?:BEGINS|ENDS)|(?:SPRING|SUMMER|FALL|WINTER)\s+STARTS)\b/i.test(
          banner.event
        );
      if (!isSpaceOrCalendarBanner) {
        cell.dataset.assocGroup = 'tulsaWeather';
      }
      if (isWindWeatherBanner) {
        cell.dataset.isWindBanner = '1';
      }
      if (isWindWeatherBanner && windAnchor && windAnchor.parentNode === gridEl) {
        windAnchor.after(cell);
        windAnchor = cell;
      } else if (!isSpaceOrCalendarBanner && tulsaAnchor && tulsaAnchor.parentNode === gridEl) {
        tulsaAnchor.after(cell);
        tulsaAnchor = cell;
      } else {
        gridEl.appendChild(cell);
      }

      if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
        window.msdFitCellTitle(cellTitle, {
          maxLines: 2,
          rawText: oneLineSub,
          multiLineText: multiLineSub
        });
      }

      // Smooth opacity fade-in (Rule #5)
      void cell.offsetWidth;
      requestAnimationFrame(() => {
        cell.classList.add('is-visible');
      });
    });
    syncBannerImminentStrokes();
  }

  function updateFromOneCall(onecallData) {
    const live = evaluateLiveWeatherBanners(onecallData);
    const combined = testMode ? [...live, ...buildTestWeatherBanners()] : live;
    renderBanners(combined);
    syncBannerImminentStrokes();
  }

  // If test mode is on, render the 2 example banner cells immediately on startup
  if (testMode) {
    renderBanners(buildTestWeatherBanners());
  }
  setInterval(syncBannerImminentStrokes, 15 * 1000);

  return {
    updateFromOneCall
  };
}
