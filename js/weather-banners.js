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
  'METEOR SHOWER':                    'rgba(45, 25, 75, 0.88)',
  'DST BEGINS':                       'rgba(46, 134, 193, 0.85)',
  'DST ENDS':                         'rgba(93, 109, 126, 0.88)',
  'SOLAR FLARE':                      'hsl(0, 100%, 37%)',
  'SOLAR RADIATION STORM':            'hsl(0, 100%, 37%)',
  'GEOMAGNETIC STORM':                'hsl(0, 100%, 37%)',
  'SOUTH IMF BZ':                     'hsl(0, 100%, 37%)',
  'RADIO BLACKOUT':                   'hsl(0, 100%, 37%)',
  'SOLAR WIND GALE':                  'hsl(0, 100%, 37%)'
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
  'METEOR SHOWER':                    'img/meteor-wat.svg',
  'DST BEGINS':                       'fa-solid fa-clock',
  'DST ENDS':                         'fa-solid fa-clock',
  'SOLAR FLARE':                      'fa-solid fa-sun',
  'SOLAR RADIATION STORM':            'fa-solid fa-radiation',
  'GEOMAGNETIC STORM':                'fa-solid fa-magnet',
  'SOUTH IMF BZ':                     'fa-solid fa-compass',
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
  'SEVERE SOLAR RADIATION STORM':     ['RADIATION', 'STORM'],
  'EXTREME SOLAR RADIATION STORM':    ['RADIATION', 'STORM'],
  'GEOMAGNETIC STORM':                ['GEOMAGNETIC', 'STORM'],
  'SEVERE GEOMAGNETIC STORM':         ['GEOMAGNETIC', 'STORM'],
  'EXTREME GEOMAGNETIC STORM':        ['GEOMAGNETIC', 'STORM'],
  'M-CLASS SOLAR FLARE':              ['M-CLASS', 'SOLAR FLARE'],
  'X-CLASS SOLAR FLARE':              ['X-CLASS', 'SOLAR FLARE'],
  'SEVERE SOUTH IMF BZ':              ['SOUTH IMF', 'Bz'],
  'EXTREME SOUTH IMF BZ':             ['SOUTH IMF', 'Bz'],
  'SEVERE RADIO BLACKOUT':            ['RADIO', 'BLACKOUT'],
  'EXTREME RADIO BLACKOUT':           ['RADIO', 'BLACKOUT'],
  'SOLAR WIND GALE':                  ['SOLAR WIND', 'GALE'],
  'SEVERE SOLAR WIND GALE':           ['SOLAR WIND', 'GALE'],
  'EXTREME SOLAR WIND GALE':          ['SOLAR WIND', 'GALE']
};

function formatCompactCardLines(eventName) {
  const upper = String(eventName || 'WEATHER ALERT').toUpperCase().trim().replace(/\s+/g, ' ');
  if (COMPACT_CARD_TITLES[upper]) {
    return COMPACT_CARD_TITLES[upper];
  }
  // Meteor shower banners: e.g. "GEMINID METEOR SHOWER OCCURRING" -> ["GEMINID", "METEORS"]
  const meteorMatch = upper.match(/^(.+?)\s+METEOR\s+SHOWER(?:\s+(?:OCCURRING|COMING))?$/);
  if (meteorMatch) {
    return [meteorMatch[1], 'METEORS'];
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

// Exact Weather 8.0 Astronomical Season Start timestamps (UTC)
const SEASON_EVENTS = {
  2025: { SPRING: '2025-03-20T09:01:00Z', SUMMER: '2025-06-20T22:42:00Z', FALL: '2025-09-22T14:19:00Z', WINTER: '2025-12-21T10:03:00Z' },
  2026: { SPRING: '2026-03-20T14:02:00Z', SUMMER: '2026-06-21T07:42:00Z', FALL: '2026-09-22T21:05:00Z', WINTER: '2026-12-21T19:50:00Z' },
  2027: { SPRING: '2027-03-20T19:59:00Z', SUMMER: '2027-06-21T13:42:00Z', FALL: '2027-09-23T03:01:00Z', WINTER: '2027-12-21T01:42:00Z' },
  2028: { SPRING: '2028-03-20T01:45:00Z', SUMMER: '2028-06-20T19:41:00Z', FALL: '2028-09-22T08:45:00Z', WINTER: '2028-12-21T07:33:00Z' },
  2029: { SPRING: '2029-03-20T07:37:00Z', SUMMER: '2029-06-21T01:29:00Z', FALL: '2029-09-22T14:37:00Z', WINTER: '2029-12-21T13:13:00Z' },
  2030: { SPRING: '2030-03-20T13:28:00Z', SUMMER: '2030-06-21T07:30:00Z', FALL: '2030-09-22T20:27:00Z', WINTER: '2030-12-21T19:09:00Z' }
};

// Exact Weather 8.0 Meteor Shower configuration & catalog
const METEOR_SHOWER_COUNTDOWN_HOURS = 12;
const METEOR_SHOWER_MAX_CLOUD_COVER = 30;
const METEOR_SHOWER_MOON_MIN_1 = 0.0;
const METEOR_SHOWER_MOON_MAX_1 = 0.35;
const METEOR_SHOWER_MOON_MIN_2 = 0.65;
const METEOR_SHOWER_MOON_MAX_2 = 1.0;
const METEOR_SHOWER_OCCURRING_LABEL = 'METEOR SHOWER OCCURRING';
const METEOR_SHOWER_COMING_LABEL = 'METEOR SHOWER COMING';

const POPULAR_METEOR_SHOWERS = [
  { name: 'Quadrantid', fullName: 'Quadrantid Meteor Shower', radiant: 'Boötes', peakMonth: 1, peakStartDay: 3, peakEndDay: 4, peakRatePerHour: 110, minLat: -10, maxLat: 90, description: "One of the year's best meteor showers, known for producing bright fireball meteors with persistent glowing trains." },
  { name: 'Lyrid', fullName: 'Lyrid Meteor Shower', radiant: 'Lyra', peakMonth: 4, peakStartDay: 21, peakEndDay: 22, peakRatePerHour: 20, minLat: -30, maxLat: 90, description: 'Fast and bright meteors from Comet Thatcher, often leaving luminous dust trails lasting several seconds.' },
  { name: 'Eta Aquariid', fullName: 'Eta Aquariid Meteor Shower', radiant: 'Aquarius', peakMonth: 5, peakStartDay: 5, peakEndDay: 6, peakRatePerHour: 50, minLat: -90, maxLat: 60, description: "Swift meteors originating from Halley's Comet, featuring high speeds and glowing vapor trains." },
  { name: 'Perseid', fullName: 'Perseid Meteor Shower', radiant: 'Perseus', peakMonth: 8, peakStartDay: 11, peakEndDay: 13, peakRatePerHour: 100, minLat: -30, maxLat: 90, description: "The summer's most famous meteor shower from Comet Swift-Tuttle, renowned for abundant fireballs and high rates." },
  { name: 'Orionid', fullName: 'Orionid Meteor Shower', radiant: 'Orion', peakMonth: 10, peakStartDay: 20, peakEndDay: 22, peakRatePerHour: 25, minLat: -90, maxLat: 90, description: "Debris left behind by Halley's Comet striking Earth's atmosphere at 41 miles per second with fine incandescent trails." },
  { name: 'Leonid', fullName: 'Leonid Meteor Shower', radiant: 'Leo', peakMonth: 11, peakStartDay: 17, peakEndDay: 18, peakRatePerHour: 15, minLat: -90, maxLat: 90, description: 'Historic meteor shower from Comet Tempel-Tuttle, celebrated for swift greenish meteors and historic meteor storms.' },
  { name: 'Geminid', fullName: 'Geminid Meteor Shower', radiant: 'Gemini', peakMonth: 12, peakStartDay: 13, peakEndDay: 14, peakRatePerHour: 120, minLat: -40, maxLat: 90, description: 'Widely regarded as the king of annual meteor showers, producing intensely bright, multicolored, slow-moving fireballs from asteroid 3200 Phaethon.' },
  { name: 'Ursid', fullName: 'Ursid Meteor Shower', radiant: 'Ursa Minor', peakMonth: 12, peakStartDay: 21, peakEndDay: 22, peakRatePerHour: 10, minLat: 0, maxLat: 90, description: 'Late December shower radiating from the Little Dipper near Polaris, best viewed in far northern skies.' }
];

// Exact Weather 8.0 Space Weather alert colors
const SPACE_WEATHER_SEVERE_COLOR  = 'hsl(0, 100%, 37%)';   // Level 4 / M-class vibrant red
const SPACE_WEATHER_EXTREME_COLOR = 'hsl(315, 100%, 50%)'; // Level 5 / X-class shocking magenta

const SWPC_ENDPOINTS = {
  xrays:    'https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json',
  protons:  'https://services.swpc.noaa.gov/json/goes/primary/integral-protons-plot-6-hour.json',
  kp:       'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
  magField: 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json',
  windSpd:  'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json'
};

function formatCountdownShort(diffMs) {
  const diffMinutes = Math.ceil(diffMs / 60000);
  if (diffMinutes >= 60) {
    const hours = Math.floor(diffMinutes / 60);
    return `IN ${hours} HOUR${hours > 1 ? 'S' : ''}`;
  }
  const mins = Math.max(1, diffMinutes);
  return `IN ${mins} MINUTE${mins > 1 ? 'S' : ''}`;
}

function getDstEvents(year) {
  const marchFirst = new Date(year, 2, 1);
  const marchOffset = (7 - marchFirst.getDay()) % 7;
  const dstStartDay = 1 + marchOffset + 7;
  const dstStartMs = new Date(year, 2, dstStartDay, 2, 0, 0).getTime();

  const novFirst = new Date(year, 10, 1);
  const novOffset = (7 - novFirst.getDay()) % 7;
  const dstEndDay = 1 + novOffset;
  const dstEndMs = new Date(year, 10, dstEndDay, 2, 0, 0).getTime();

  return { BEGINS: dstStartMs, ENDS: dstEndMs };
}

function checkMeteorShowerConditions(onecallData, nowSec) {
  if (!onecallData || typeof onecallData !== 'object') return null;

  const userLat = typeof onecallData.lat === 'number' ? onecallData.lat : 36.15;
  const now = new Date(nowSec * 1000);
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();

  const matchingShower = POPULAR_METEOR_SHOWERS.find((s) => {
    if (userLat < s.minLat || userLat > s.maxLat) return false;
    if (currentMonth === s.peakMonth) {
      return currentDay >= s.peakStartDay - 1 && currentDay <= s.peakEndDay + 1;
    }
    return false;
  });
  if (!matchingShower) return null;

  // Moon phase darkness check (avoid bright gibbous & full moon 0.35 - 0.65)
  const todayMoonPhase = onecallData.daily?.[0]?.moon_phase;
  if (typeof todayMoonPhase === 'number') {
    const isMoonDark =
      (todayMoonPhase >= METEOR_SHOWER_MOON_MIN_1 && todayMoonPhase <= METEOR_SHOWER_MOON_MAX_1) ||
      (todayMoonPhase >= METEOR_SHOWER_MOON_MIN_2 && todayMoonPhase <= METEOR_SHOWER_MOON_MAX_2);
    if (!isMoonDark) return null;
  }

  const todaySunset = onecallData.daily?.[0]?.sunset ?? onecallData.current?.sunset;
  const todaySunrise = onecallData.daily?.[0]?.sunrise ?? onecallData.current?.sunrise;
  const tomorrowSunrise = onecallData.daily?.[1]?.sunrise ?? (todaySunrise ? todaySunrise + 86400 : null);
  const isCurrentlyNight = todaySunset && todaySunrise
    ? (nowSec >= todaySunset || nowSec < todaySunrise)
    : (now.getHours() >= 20 || now.getHours() < 6);
  const currentClouds = onecallData.current?.clouds ?? 0;

  if (isCurrentlyNight && currentClouds <= METEOR_SHOWER_MAX_CLOUD_COVER) {
    return {
      active: true,
      state: 'OCCURRING',
      shower: matchingShower,
      viewingStart: todaySunset || nowSec,
      viewingEnd: (nowSec < todaySunrise ? todaySunrise : tomorrowSunrise) || (nowSec + 4 * 3600)
    };
  }

  // Otherwise check upcoming hourly forecast for a clear nighttime viewing window within 12 hrs
  const hourlyList = Array.isArray(onecallData.hourly) ? onecallData.hourly : [];
  let firstClearHourSec = null;
  let clearHourEndSec = null;
  for (let i = 0; i < hourlyList.length; i++) {
    const h = hourlyList[i];
    if (!h || typeof h.dt !== 'number' || h.dt < nowSec) continue;
    const hHour = new Date(h.dt * 1000).getHours();
    const isHourAtNight = hHour >= 20 || hHour < 6;
    if (isHourAtNight && typeof h.clouds === 'number' && h.clouds <= METEOR_SHOWER_MAX_CLOUD_COVER) {
      if (firstClearHourSec === null) {
        firstClearHourSec = h.dt;
        clearHourEndSec = h.dt + 3600;
      } else if (h.dt === clearHourEndSec) {
        clearHourEndSec = h.dt + 3600;
      }
    } else if (firstClearHourSec !== null) {
      break;
    }
  }

  if (firstClearHourSec !== null) {
    const diffSec = firstClearHourSec - nowSec;
    if (diffSec > 0 && diffSec <= METEOR_SHOWER_COUNTDOWN_HOURS * 3600) {
      return {
        active: true,
        state: 'COMING',
        shower: matchingShower,
        viewingStart: firstClearHourSec,
        viewingEnd: clearHourEndSec || (firstClearHourSec + 3 * 3600)
      };
    }
  }

  return null;
}

/**
 * Poll NOAA SWPC live JSON endpoints for the 6 Space Weather dials (worst 2 levels each).
 * Returns an array of raw banner objects ready for evaluateLiveWeatherBanners().
 */
async function fetchLiveSpaceWeatherAlerts() {
  const results = [];
  const fetchJson = async (url) => {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  const [xrays, protons, kpData, magField, windSpd] = await Promise.all([
    fetchJson(SWPC_ENDPOINTS.xrays),
    fetchJson(SWPC_ENDPOINTS.protons),
    fetchJson(SWPC_ENDPOINTS.kp),
    fetchJson(SWPC_ENDPOINTS.magField),
    fetchJson(SWPC_ENDPOINTS.windSpd)
  ]);

  // 1 & 2. GOES X-Ray Flux -> Solar Flare (M/X) & Radio Blackout (R4/R5)
  if (Array.isArray(xrays) && xrays.length > 0) {
    const primary = xrays.filter((d) => d && d.energy === '0.1-0.8nm' && typeof d.flux === 'number');
    const latest = primary[primary.length - 1];
    if (latest) {
      const flux = latest.flux;
      if (flux >= 1e-4) {
        const val = (flux / 1e-4).toFixed(1).replace(/\.0$/, '');
        results.push({
          event: 'X-CLASS SOLAR FLARE',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['EXTREME', `CLASS X${val}`],
          modalSubtitle: 'EXTREME RADIATION HAZARD · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An extreme X-class solar flare (X${val}) is currently detected in GOES primary X-ray flux.\n\n• Peak Flux: ${flux.toExponential(2)} W/m²\n• Impacts: High risk of radio blackouts, satellite drag, and radiation hazards.`
        });
      } else if (flux >= 1e-5) {
        const val = (flux / 1e-5).toFixed(1).replace(/\.0$/, '');
        results.push({
          event: 'M-CLASS SOLAR FLARE',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['SEVERE', `CLASS M${val}`],
          modalSubtitle: 'RADIO COMM ADVISORY · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An M-class solar flare (M${val}) is currently detected in GOES primary X-ray flux.\n\n• Peak Flux: ${flux.toExponential(2)} W/m²\n• Impacts: Brief HF radio blackouts and minor radiation storms possible.`
        });
      }

      if (flux >= 2e-3) {
        results.push({
          event: 'EXTREME RADIO BLACKOUT',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['R5 EXTREME'],
          modalSubtitle: 'TOTAL DAYSIDE BLACKOUT · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An extreme R5 Radio Blackout is in progress.\n\n• Impacts: Complete HF radio blackout across the sunlit side of Earth and severe navigation degradation.`
        });
      } else if (flux >= 1e-3) {
        results.push({
          event: 'SEVERE RADIO BLACKOUT',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['R4 SEVERE'],
          modalSubtitle: 'MAJOR DAYSIDE OUTAGE · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `A severe R4 Radio Blackout is in progress.\n\n• Impacts: Major HF radio communications outage on the sunlit side of Earth.`
        });
      }
    }
  }

  // 3. GOES Integral Protons -> Solar Radiation Storm (S4/S5)
  if (Array.isArray(protons) && protons.length > 0) {
    const primary = protons.filter((d) => d && d.energy === '>=10 MeV' && typeof d.flux === 'number');
    const latest = primary[primary.length - 1];
    if (latest) {
      const flux = latest.flux;
      if (flux >= 100000) {
        results.push({
          event: 'EXTREME SOLAR RADIATION STORM',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['S5 EXTREME'],
          modalSubtitle: 'EXTREME RADIATION DANGER · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An extreme S5 Solar Radiation Storm is detected (>=10 MeV proton flux: ${Math.round(flux)} pfu).\n\n• Impacts: Extreme radiation hazard for satellites and high-latitude aviation.`
        });
      } else if (flux >= 10000) {
        results.push({
          event: 'SEVERE SOLAR RADIATION STORM',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['S4 SEVERE'],
          modalSubtitle: 'SPACE BIOLOGICAL HAZARD · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `A severe S4 Solar Radiation Storm is detected (>=10 MeV proton flux: ${Math.round(flux)} pfu).\n\n• Impacts: Elevated radiation risk for polar flights and spacecraft electronics.`
        });
      }
    }
  }

  // 4. NOAA Planetary K-Index -> Geomagnetic Storm (G4/G5)
  if (Array.isArray(kpData) && kpData.length > 0) {
    const latest = kpData[kpData.length - 1];
    const kp = latest ? parseFloat(latest.Kp) : NaN;
    if (!Number.isNaN(kp)) {
      if (kp >= 9) {
        results.push({
          event: 'EXTREME GEOMAGNETIC STORM',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['G5 EXTREME', `KP ${kp.toFixed(1).replace(/\.0$/, '')}`],
          modalSubtitle: 'EXTREME GRID DANGER · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An extreme G5 Geomagnetic Storm is in progress (Kp ${kp.toFixed(1).replace(/\.0$/, '')}).\n\n• Impacts: Widespread power grid issues, GPS errors, and aurora visible far south.`
        });
      } else if (kp >= 8) {
        results.push({
          event: 'SEVERE GEOMAGNETIC STORM',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['G4 SEVERE', `KP ${kp.toFixed(1).replace(/\.0$/, '')}`],
          modalSubtitle: 'SEVERE GRID ISSUES · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `A severe G4 Geomagnetic Storm is in progress (Kp ${kp.toFixed(1).replace(/\.0$/, '')}).\n\n• Impacts: Possible voltage control problems, satellite orientation issues, and low-latitude aurora.`
        });
      }
    }
  }

  // 5. Solar Wind Magnetic Field -> South IMF Bz (Bz4/Bz5)
  if (Array.isArray(magField) && magField.length > 0) {
    const bzVal = parseFloat(magField[0]?.bz_gsm);
    if (!Number.isNaN(bzVal)) {
      if (bzVal < -20) {
        results.push({
          event: 'EXTREME SOUTH IMF BZ',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['BZ5 EXTREME', `${bzVal.toFixed(1).replace(/\.0$/, '')} nT`],
          modalSubtitle: 'EXTREME GEOMAGNETIC COUPLING · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `Extreme southward interplanetary magnetic field detected (Bz ${bzVal.toFixed(1)} nT).\n\n• Impacts: Strong solar wind energy coupling into Earth's magnetosphere.`
        });
      } else if (bzVal < -15) {
        results.push({
          event: 'SEVERE SOUTH IMF BZ',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['BZ4 SEVERE', `${bzVal.toFixed(1).replace(/\.0$/, '')} nT`],
          modalSubtitle: 'STRONG GEOMAGNETIC COUPLING · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `Severe southward interplanetary magnetic field detected (Bz ${bzVal.toFixed(1)} nT).\n\n• Impacts: Elevated likelihood of geomagnetic storming and aurora activity.`
        });
      }
    }
  }

  // 6. Solar Wind Speed -> Solar Wind Gale (W4/W5)
  if (Array.isArray(windSpd) && windSpd.length > 0) {
    const speedVal = parseFloat(windSpd[0]?.proton_speed);
    if (!Number.isNaN(speedVal)) {
      if (speedVal >= 800) {
        results.push({
          event: 'EXTREME SOLAR WIND GALE',
          color: SPACE_WEATHER_EXTREME_COLOR,
          subtitleLines: ['W5 EXTREME', `${Math.round(speedVal)} KM/S`],
          modalSubtitle: 'EXTREME SOLAR WIND · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `An extreme W5 Solar Wind Gale is impacting Earth's magnetosphere (${Math.round(speedVal)} km/s).\n\n• Impacts: High-speed solar wind stream driving strong magnetospheric compression.`
        });
      } else if (speedVal >= 700) {
        results.push({
          event: 'SEVERE SOLAR WIND GALE',
          color: SPACE_WEATHER_SEVERE_COLOR,
          subtitleLines: ['W4 SEVERE', `${Math.round(speedVal)} KM/S`],
          modalSubtitle: 'SEVERE SOLAR WIND · NOAA SWPC',
          sender_name: 'NOAA Space Weather Prediction Center',
          description: `A severe W4 Solar Wind Gale is impacting Earth's magnetosphere (${Math.round(speedVal)} km/s).\n\n• Impacts: Fast interplanetary plasma stream elevating geomagnetic storm potential.`
        });
      }
    }
  }

  return results;
}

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
  const bodyHtml = banner.modalHtml ? String(banner.modalHtml) : formatNwsText(banner.description, color);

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

  // 4. Astronomical Season Countdowns (within 24 hrs of equinox/solstice)
  const nowMs = nowSec * 1000;
  const nowYear = new Date(nowMs).getUTCFullYear();
  const yearSeasons = SEASON_EVENTS[nowYear];
  if (yearSeasons) {
    for (const [seasonName, eventIsoStr] of Object.entries(yearSeasons)) {
      const eventTimeMs = Date.parse(eventIsoStr);
      const diffMs = eventTimeMs - nowMs;
      if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
        const countdownStr = formatCountdownShort(diffMs);
        const localTime = new Date(eventTimeMs);
        const localTimeStr = localTime.toLocaleDateString('en-US', {
          weekday: 'long', month: 'long', day: 'numeric'
        }) + ' at ' + localTime.toLocaleTimeString('en-US', {
          hour: 'numeric', minute: '2-digit', hour12: true
        });
        pushBanner({
          event: `${seasonName} STARTS`,
          sender_name: 'Astronomical Season Countdown',
          start: nowSec,
          end: Math.floor(eventTimeMs / 1000),
          subtitleLines: [countdownStr],
          modalSubtitle: `${countdownStr} · ${localTimeStr.toUpperCase()}`,
          description:
            `The astronomical beginning of ${seasonName.charAt(0) + seasonName.slice(1).toLowerCase()} is approaching:\n\n` +
            `• Exact Local Start: ${localTimeStr}\n` +
            `• Time Remaining: ${countdownStr.toLowerCase()}\n\n` +
            `Prepare for the seasonal transition!`
        });
      }
    }
  }

  // 5. Daylight Saving Time Countdowns (within 24 hrs of 2 AM clock change)
  const dstEvents = getDstEvents(nowYear);
  for (const [eventType, eventTimeMs] of Object.entries(dstEvents)) {
    const diffMs = eventTimeMs - nowMs;
    if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
      const countdownStr = formatCountdownShort(diffMs);
      const localTime = new Date(eventTimeMs);
      const localTimeStr = localTime.toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric'
      }) + ' at ' + localTime.toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true
      });
      pushBanner({
        event: `DST ${eventType}`,
        sender_name: 'Daylight Saving Time Countdown',
        start: nowSec,
        end: Math.floor(eventTimeMs / 1000),
        subtitleLines: [countdownStr],
        modalSubtitle: `${countdownStr} · ${localTimeStr.toUpperCase()}`,
        description:
          `Daylight Saving Time ${eventType.toLowerCase()} soon:\n\n` +
          `• Exact Local Time: ${localTimeStr}\n` +
          `• Time Remaining: ${countdownStr.toLowerCase()}\n\n` +
          `Remember to adjust your clocks!`
      });
    }
  }

  // 6. Meteor Shower Live Event & Countdown Banners (exact Weather 8.0 rules)
  const meteorEvent = checkMeteorShowerConditions(onecallData, nowSec);
  if (meteorEvent && meteorEvent.active && meteorEvent.shower) {
    const { shower, viewingStart, viewingEnd, state } = meteorEvent;
    if (state === 'OCCURRING') {
      pushBanner({
        event: `${shower.name.toUpperCase()} ${METEOR_SHOWER_OCCURRING_LABEL}`,
        sender_name: 'Astronomical Meteor Shower Alert',
        start: viewingStart,
        end: viewingEnd,
        subtitleLines: ['OCCURRING'],
        modalSubtitle: 'PRIME VIEWING WINDOW OPEN NOW',
        description:
          `The ${shower.fullName} is currently active and visually observable under optimal clear, dark skies!\n\n` +
          `• Status: Prime visual viewing window open NOW\n` +
          `• Sky Conditions: Favorable (<= ${METEOR_SHOWER_MAX_CLOUD_COVER}% cloud cover)\n` +
          `• Moon Illumination: Dark skies (minimal moonlight interference)\n` +
          `• Radiant Constellation: Look toward ${shower.radiant}\n` +
          `• Peak Activity: Up to ~${shower.peakRatePerHour} meteors per hour\n\n` +
          `${shower.description}\n\n` +
          `Viewing Tips:\nLie flat on your back away from city lights, allowing 20-30 minutes for your eyes to adjust to the darkness. No telescope or binoculars required—shooting stars streak across wide expanses of the night sky.`
      });
    } else if (state === 'COMING') {
      const diffMs = Math.max(60000, (viewingStart - nowSec) * 1000);
      const countdownStr = formatCountdownShort(diffMs);
      const localTime = new Date(viewingStart * 1000);
      const localTimeStr = localTime.toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric'
      }) + ' at ' + localTime.toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true
      });
      pushBanner({
        event: `${shower.name.toUpperCase()} ${METEOR_SHOWER_COMING_LABEL}`,
        sender_name: 'Astronomical Meteor Shower Alert',
        start: nowSec,
        end: viewingStart,
        subtitleLines: ['COMING', countdownStr],
        modalSubtitle: `STARTS ${localTimeStr.toUpperCase()} (${countdownStr})`,
        description:
          `The ${shower.fullName} is approaching prime viewing conditions in your area!\n\n` +
          `• Expected Viewing Window: Starts ${localTimeStr} (${countdownStr.toLowerCase()})\n` +
          `• Forecasted Skies: Clear (<= ${METEOR_SHOWER_MAX_CLOUD_COVER}% cloud cover)\n` +
          `• Moon Illumination: Favorable dark skies\n` +
          `• Radiant Constellation: ${shower.radiant}\n` +
          `• Peak Activity: Up to ~${shower.peakRatePerHour} meteors per hour\n\n` +
          `${shower.description}\n\n` +
          `Prepare ahead: Scout a dark viewing location away from direct streetlights for the best viewing experience.`
      });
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
        /\b(SOLAR|GEOMAGNETIC|RADIO\s+BLACKOUT|IMF\s+BZ|METEOR\s+SHOWER|DST\s+(?:BEGINS|ENDS)|(?:SPRING|SUMMER|FALL|WINTER)\s+STARTS)\b/i.test(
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
    return true;
  }

  let latestOneCallData = null;
  let latestSpaceWeatherBanners = [];
  let spaceWeatherFetchInFlight = false;
  let latestBroadcastData = null;
  let broadcastFetchInFlight = false;

  const ACTIVE_BANNERS_URL = 'https://randymillerportfolio.com/api/active-banners.php';
  const BROADCAST_MAX_AGE_SEC = 30 * 60; // Trust Weather broadcast for 30 min; otherwise fall back to local checks

  function normalizeRawBanner(raw, nowSec = Math.floor(Date.now() / 1000)) {
    const key = String(raw?.event || '').toUpperCase().trim();
    if (!key) return null;
    const style = resolveBannerStyle(key, raw.color, raw.icon);
    let timing;
    if (Array.isArray(raw.subtitleLines) && raw.subtitleLines.length > 0) {
      timing = {
        lines: raw.subtitleLines,
        modalSubtitle: raw.modalSubtitle || raw.subtitleLines.join(' · ')
      };
    } else if (raw.countdown) {
      const upperCd = String(raw.countdown).toUpperCase().trim();
      timing = {
        lines: [upperCd],
        modalSubtitle: raw.modalSubtitle || upperCd
      };
    } else if (raw.end) {
      timing = formatBannerTiming(raw.end, nowSec);
    } else if (key.includes('METEOR SHOWER OCCURRING')) {
      timing = { lines: ['OCCURRING'], modalSubtitle: 'PRIME VIEWING WINDOW OPEN NOW' };
    } else if (raw.isSpaceWeather) {
      const cls = raw.spaceClass ? String(raw.spaceClass).toUpperCase() : '';
      timing = {
        lines: [cls ? `${cls} ALERT` : 'SPACE WEATHER'],
        modalSubtitle: raw.modalSubtitle || 'NOAA SWPC'
      };
    } else {
      timing = formatBannerTiming(null, nowSec);
    }

    return {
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
      modalHtml: raw.modalHtml || '',
      sender: raw.sender_name || ''
    };
  }

  function isBroadcastFresh() {
    if (!latestBroadcastData || !latestBroadcastData.hasData || !Array.isArray(latestBroadcastData.alerts)) {
      return false;
    }
    const updatedAtSec = Number(latestBroadcastData.updatedAtSec || 0);
    if (updatedAtSec <= 0) return false;
    const nowSec = Math.floor(Date.now() / 1000);
    return (nowSec - updatedAtSec) <= BROADCAST_MAX_AGE_SEC;
  }

  function recomputeAndRender() {
    const nowSec = Math.floor(Date.now() / 1000);
    let combined;
    if (isBroadcastFresh()) {
      // Single source of truth: use Weather app's live broadcast directly
      const fromBroadcast = latestBroadcastData.alerts
        .filter((a) => a && a.event && (!(typeof a.end === 'number' && a.end > 0) || a.end > nowSec))
        .map((a) => normalizeRawBanner(a, nowSec))
        .filter(Boolean);
      combined = testMode ? [...fromBroadcast, ...buildTestWeatherBanners()] : fromBroadcast;
    } else {
      // Fallback: evaluate locally so MSD never has a blind spot when no Weather tab is open
      const live = latestOneCallData ? evaluateLiveWeatherBanners(latestOneCallData) : [];
      const space = latestSpaceWeatherBanners
        .map((raw) => normalizeRawBanner(raw, nowSec))
        .filter(Boolean);
      combined = testMode
        ? [...live, ...space, ...buildTestWeatherBanners()]
        : [...live, ...space];
    }
    const changed = renderBanners(combined);
    syncBannerImminentStrokes();
    if (changed && typeof onLayoutChange === 'function') {
      onLayoutChange();
    }
  }

  async function refreshBroadcast() {
    if (broadcastFetchInFlight) return;
    broadcastFetchInFlight = true;
    try {
      const res = await fetch(ACTIVE_BANNERS_URL, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) {
        latestBroadcastData = data;
        recomputeAndRender();
      }
    } catch {
      // Endpoint not uploaded or offline -> seamlessly keep local fallback
    } finally {
      broadcastFetchInFlight = false;
    }
  }

  async function refreshSpaceWeather() {
    if (spaceWeatherFetchInFlight || isBroadcastFresh()) return;
    spaceWeatherFetchInFlight = true;
    try {
      latestSpaceWeatherBanners = await fetchLiveSpaceWeatherAlerts();
      recomputeAndRender();
    } finally {
      spaceWeatherFetchInFlight = false;
    }
  }

  function updateFromOneCall(onecallData) {
    latestOneCallData = onecallData || latestOneCallData;
    recomputeAndRender();
  }

  // If test mode is on, render the 2 example banner cells immediately on startup
  if (testMode) {
    renderBanners(buildTestWeatherBanners());
  }
  // Prefer Weather's single-source broadcast; poll fallback NOAA SWPC if broadcast is absent/stale
  refreshBroadcast();
  refreshSpaceWeather();
  const broadcastRefreshMs = Math.max(1, Number(config.broadcastRefreshMin) || 2) * 60 * 1000;
  const spaceWeatherRefreshMs = Math.max(1, Number(config.spaceWeatherRefreshMin) || 5) * 60 * 1000;
  setInterval(refreshBroadcast, broadcastRefreshMs);
  setInterval(refreshSpaceWeather, spaceWeatherRefreshMs);
  setInterval(syncBannerImminentStrokes, 15 * 1000);

  return {
    updateFromOneCall,
    refreshSpaceWeather,
    refreshBroadcast
  };
}
