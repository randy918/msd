// =============================================================================
// 🌤️ WEATHER-DEPICTIONS.JS - Edge-to-Edge 8-Day & 24-Hour Weather Depictions
// Mirrors Weather App (weather_8_0) 8-day & 24-hour depiction strips + labels
// positioned at the very top of MSD, parked just off-camera on initial load.
// =============================================================================

import { tempToColor } from './tulsa-temp.js';

const WEATHER_IMG_BASE_URL = 'https://randymillerportfolio.com/weather/img/';
const FALLBACK_IMG_URL     = `${WEATHER_IMG_BASE_URL}desc-rem.jpg`;
const SCROLL_SPEED_SEC     = 240; // Exact Weather App side-scroller speed

// ─── JCV Defaults (Synced with Weather App) ──────────────────────────────────
const DAILY_GRADIENT_OPACITY  = { top: 1.0, mid: 0.5, bot: 0.0 };
const HOURLY_GRADIENT_OPACITY = { top: 1.0, mid: 0.5, bot: 0.0 };

const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const _retainedPreloads = new Set();

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseHslString(hslStr) {
  if (!hslStr || typeof hslStr !== 'string') return null;
  const m = hslStr.match(/hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i);
  if (!m) return null;
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
}

function getConditionImageUrl(entry) {
  const desc = entry?.weather?.[0]?.description;
  if (desc && typeof desc === 'string') {
    const file = 'desc-' + desc.toLowerCase().trim().replace(/\s+/g, '-') + '.jpg';
    return WEATHER_IMG_BASE_URL + file;
  }
  return FALLBACK_IMG_URL;
}

function formatConditionTitle(desc) {
  if (!desc || typeof desc !== 'string') return '';
  return desc.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getSnowState(desc, weatherId) {
  const d = String(desc || '').toLowerCase().trim();
  const id = typeof weatherId === 'number' ? weatherId : Number(weatherId) || null;
  const isSnowId = id !== null && id >= 600 && id < 700;
  const isSnowDesc = d.includes('snow') || d.includes('sleet') || d.includes('flurr');
  if (!isSnowId && !isSnowDesc) return null;

  let intensity = 'medium';
  if (
    id === 600 || id === 612 || id === 615 || id === 620 ||
    d.includes('light') || d.includes('flurr')
  ) {
    intensity = 'light';
  } else if (
    id === 602 || id === 622 ||
    d.includes('heavy') || d.includes('blizzard')
  ) {
    intensity = 'heavy';
  }
  return { intensity, key: `snow:${intensity}` };
}

function getRainState(desc, weatherId) {
  const d = String(desc || '').toLowerCase().trim();
  const id = typeof weatherId === 'number' ? weatherId : Number(weatherId) || null;
  const isRainId = id !== null && (
    (id >= 300 && id < 400) ||
    (id >= 500 && id < 600) ||
    id === 200 || id === 201 || id === 202 || id === 230 || id === 231 || id === 232
  );
  const isRainDesc = d.includes('rain') || d.includes('drizzle') || d.includes('sprinkle');
  if (!isRainId && !isRainDesc) return null;
  if (d.includes('snow') && !d.includes('rain')) return null;

  let intensity = 'medium';
  if (
    id === 503 || id === 504 ||
    d.includes('very heavy') || d.includes('extreme')
  ) {
    intensity = 'extreme';
  } else if (
    id === 302 || id === 312 || id === 314 || id === 502 || id === 522 || id === 202 || id === 232 ||
    d.includes('heavy intensity') || d.includes('heavy rain') || d.includes('heavy drizzle')
  ) {
    intensity = 'heavy';
  } else if (
    id === 300 || id === 301 || id === 310 || id === 311 || id === 313 || id === 321 ||
    id === 500 || id === 520 || id === 200 || id === 230 ||
    d.includes('light') || d.includes('drizzle') || d.includes('sprinkle')
  ) {
    intensity = 'light';
  }
  return { intensity, key: `rain:${intensity}` };
}

function groupAdjacentEntries(list) {
  const groups = [];
  list.forEach((entry, index) => {
    const desc = entry?.weather?.[0]?.description || '';
    const weatherId = entry?.weather?.[0]?.id;
    const snowState = getSnowState(desc, weatherId);
    const rainState = snowState ? null : getRainState(desc, weatherId);
    const imgUrl = snowState ? snowState.key : (rainState ? rainState.key : getConditionImageUrl(entry));
    const prev = groups[groups.length - 1];
    if (prev && prev.key === imgUrl) {
      prev.span += 1;
    } else {
      groups.push({
        startIndex: index,
        span: 1,
        key: imgUrl,
        imgUrl,
        description: desc,
        snowState,
        rainState
      });
    }
  });
  return groups;
}

function applyScrollingImage(el, imgUrl) {
  const resolved = imgUrl || FALLBACK_IMG_URL;
  el.style.backgroundImage = `url('${resolved}')`;
  const delay = -Math.random() * SCROLL_SPEED_SEC;
  el.style.animation = `msd-depict-scroll ${SCROLL_SPEED_SEC}s linear infinite`;
  el.style.animationDelay = `${delay.toFixed(2)}s`;

  if (resolved !== FALLBACK_IMG_URL) {
    const preload = new Image();
    _retainedPreloads.add(preload);
    preload.onload = () => _retainedPreloads.delete(preload);
    preload.onerror = () => {
      _retainedPreloads.delete(preload);
      el.style.backgroundImage = `url('${FALLBACK_IMG_URL}')`;
    };
    preload.src = resolved;
  }
}

function applyPrecipitationOverlay(el, kind, intensity, span, isHourly) {
  // Match Weather App: NO scrolling photo behind animated snow/rain cells
  el.style.backgroundImage = 'none';
  el.style.animation = 'none';
  el.style.removeProperty('animation-delay');

  const countBase = kind === 'snow'
    ? (intensity === 'heavy' ? 22 : intensity === 'medium' ? 14 : 9)
    : (intensity === 'extreme' ? 18 : intensity === 'heavy' ? 13 : intensity === 'medium' ? 8 : 5);
  const count = Math.max(3, Math.round(countBase * span * (isHourly ? 0.5 : 1)));

  el.classList.add(kind === 'snow' ? 'is-snow-cell' : 'is-rain-cell');
  el.classList.add(`is-intensity-${intensity}`);

  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = kind === 'snow' ? 'msd-depict-flake' : 'msd-depict-drop';
    p.style.left = `${(Math.random() * 100).toFixed(2)}%`;
    p.style.animationDelay = `${(-Math.random() * (kind === 'snow' ? 6 : 2.5)).toFixed(2)}s`;
    if (kind === 'snow') {
      p.style.animationDuration = `${(3.6 + Math.random() * 3.0).toFixed(2)}s`;
      const size = (isHourly ? 0.14 : 0.22) + Math.random() * (isHourly ? 0.10 : 0.22);
      p.style.width = `${size.toFixed(2)}vw`;
      p.style.height = `${size.toFixed(2)}vw`;
      p.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2);
    } else {
      p.style.animationDuration = `${(0.75 + Math.random() * 0.65).toFixed(2)}s`;
      p.style.opacity = (0.28 + Math.random() * 0.35).toFixed(2);
    }
    el.appendChild(p);
  }

  // Subtle accumulated snow ridge along the bottom edge (matching Weather App)
  if (kind === 'snow') {
    const bank = document.createElement('span');
    bank.className = 'msd-depict-snow-bank';
    el.appendChild(bank);
  }
}

function applyGradientCellColors(gradCell, colors, { top, mid, bot }, varPrefix) {
  const valid = (colors || []).filter(Boolean);
  if (valid.length === 0) return;

  const allSame = valid.every((c) => c === valid[0]);
  if (allSame) {
    gradCell.classList.remove('multi-color-gradient');
    gradCell.style.removeProperty('background-image');
    gradCell.style.removeProperty('-webkit-mask-image');
    gradCell.style.removeProperty('mask-image');
    const hsl = parseHslString(valid[0]);
    if (hsl) {
      const [h, s, l] = hsl;
      gradCell.style.setProperty(`${varPrefix}-gradient-top`, `hsla(${h}, ${s}%, ${l}%, ${top})`);
      gradCell.style.setProperty(`${varPrefix}-gradient-mid`, `hsla(${h}, ${s}%, ${l}%, ${mid})`);
      gradCell.style.setProperty(`${varPrefix}-gradient-bottom`, `hsla(${h}, ${s}%, ${l}%, ${bot})`);
    } else {
      gradCell.style.setProperty(`${varPrefix}-gradient-top`, valid[0]);
      gradCell.style.setProperty(`${varPrefix}-gradient-mid`, valid[0]);
      gradCell.style.setProperty(`${varPrefix}-gradient-bottom`, 'transparent');
    }
  } else {
    const n = valid.length;
    const stops = [];
    for (let k = 0; k < n; k++) {
      const startPct = k === 0 ? 0 : ((k + 0.25) / n) * 100;
      const endPct   = k === n - 1 ? 100 : ((k + 0.75) / n) * 100;
      stops.push(`${valid[k]} ${startPct.toFixed(2)}%`);
      stops.push(`${valid[k]} ${endPct.toFixed(2)}%`);
    }
    gradCell.classList.add('multi-color-gradient');
    gradCell.style.backgroundImage = `linear-gradient(to right, ${stops.join(', ')})`;
    gradCell.style.setProperty(`${varPrefix}-mask-top`, `rgba(0, 0, 0, ${top})`);
    gradCell.style.setProperty(`${varPrefix}-mask-mid`, `rgba(0, 0, 0, ${mid})`);
    gradCell.style.setProperty(`${varPrefix}-mask-bottom`, `rgba(0, 0, 0, ${bot})`);
  }
}

function getUpcomingHourly(oneCallData) {
  const raw = Array.isArray(oneCallData?.hourly) ? oneCallData.hourly : [];
  if (raw.length === 0) return [];
  const nowSec = Math.floor(Date.now() / 1000);
  const currentHourSec = Math.floor(nowSec / 3600) * 3600;
  const idx = raw.findIndex((h) => Number(h?.dt) >= currentHourSec);
  if (idx > 0) return raw.slice(idx, idx + 24);
  return raw.slice(0, 24);
}

// ─── Module Controller ───────────────────────────────────────────────────────

export function initWeatherDepictionsModule({ rootEl } = {}) {
  if (!rootEl) return null;

  let userHasScrolledManually = false;
  let defaultScrollApplied    = false;
  let lastData                = null;
  let isApplyingAutoScroll    = false;
  let autoScrollTimer         = null;

  // Build skeleton structure once
  rootEl.innerHTML = `
    <div class="msd-depict-daily-block" aria-label="8-Day Weather Depictions">
      <div class="msd-depict-daily-wrapper">
        <div class="msd-depict-daily-images" id="msdDepictDailyImages"></div>
        <div class="msd-depict-daily-gradients" id="msdDepictDailyGradients"></div>
      </div>
      <div class="msd-depict-daily-labels" id="msdDepictDailyLabels"></div>
    </div>
    <div class="msd-depict-hourly-block" aria-label="24-Hour Weather Depictions">
      <div class="msd-depict-hourly-wrapper">
        <div class="msd-depict-hourly-images" id="msdDepictHourlyImages"></div>
        <div class="msd-depict-hourly-gradients" id="msdDepictHourlyGradients"></div>
      </div>
      <div class="msd-depict-hourly-labels" id="msdDepictHourlyLabels"></div>
    </div>
  `;

  const dailyImagesEl     = rootEl.querySelector('#msdDepictDailyImages');
  const dailyGradientsEl  = rootEl.querySelector('#msdDepictDailyGradients');
  const dailyLabelsEl     = rootEl.querySelector('#msdDepictDailyLabels');
  const hourlyImagesEl    = rootEl.querySelector('#msdDepictHourlyImages');
  const hourlyGradientsEl = rootEl.querySelector('#msdDepictHourlyGradients');
  const hourlyLabelsEl    = rootEl.querySelector('#msdDepictHourlyLabels');

  function getOffCameraScrollTop() {
    if (rootEl.hidden || rootEl.offsetHeight <= 0) return 0;
    return Math.round(rootEl.getBoundingClientRect().height);
  }

  function applyDefaultScrollPosition({ force = false } = {}) {
    if (userHasScrolledManually && !force) return;
    const targetTop = getOffCameraScrollTop();
    if (targetTop <= 0) return;

    isApplyingAutoScroll = true;
    clearTimeout(autoScrollTimer);
    window.scrollTo({ top: targetTop, left: 0, behavior: 'instant' });
    defaultScrollApplied = true;
    autoScrollTimer = setTimeout(() => {
      isApplyingAutoScroll = false;
    }, 120);
  }

  window.addEventListener('scroll', () => {
    if (isApplyingAutoScroll) return;
    if (defaultScrollApplied) {
      userHasScrolledManually = true;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!userHasScrolledManually) {
      requestAnimationFrame(() => applyDefaultScrollPosition());
    }
  });

  function renderDaily(dailyList) {
    dailyImagesEl.innerHTML = '';
    dailyGradientsEl.innerHTML = '';
    dailyLabelsEl.innerHTML = '';

    const days = (Array.isArray(dailyList) ? dailyList : []).slice(0, 8);
    if (days.length === 0) return;

    const groups = groupAdjacentEntries(days);

    groups.forEach((group) => {
      const cell = document.createElement('div');
      cell.className = 'msd-depict-daily-cell';
      cell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const title = formatConditionTitle(group.description);
      if (title) cell.title = title;

      if (group.snowState) {
        applyPrecipitationOverlay(cell, 'snow', group.snowState.intensity, group.span, false);
      } else if (group.rainState) {
        applyPrecipitationOverlay(cell, 'rain', group.rainState.intensity, group.span, false);
      } else {
        applyScrollingImage(cell, group.imgUrl);
      }
      dailyImagesEl.appendChild(cell);

      // Low-temp reflection gradient overlay (matching Weather App)
      const gradCell = document.createElement('div');
      gradCell.className = 'msd-depict-daily-grad';
      gradCell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const colors = [];
      for (let k = 0; k < group.span; k++) {
        const d = days[group.startIndex + k];
        const lowF = typeof d?.temp?.min === 'number' ? Math.round(d.temp.min) : null;
        colors.push(lowF !== null ? tempToColor(lowF) : null);
      }
      applyGradientCellColors(gradCell, colors, DAILY_GRADIENT_OPACITY, '--msd-depict-daily');
      dailyGradientsEl.appendChild(gradCell);
    });

    days.forEach((d) => {
      const lbl = document.createElement('div');
      lbl.className = 'msd-depict-daily-label';
      const dt = new Date((Number(d?.dt) || Date.now() / 1000) * 1000);
      const dayInit = DAY_INITIALS[dt.getDay()] || '';
      const dateNum = dt.getDate();
      lbl.innerHTML = `<span class="msd-depict-day-letter">${dayInit}</span><span class="msd-depict-day-num">${dateNum}</span>`;
      dailyLabelsEl.appendChild(lbl);
    });
  }

  function renderHourly(oneCallData) {
    hourlyImagesEl.innerHTML = '';
    hourlyGradientsEl.innerHTML = '';
    hourlyLabelsEl.innerHTML = '';

    const hours = getUpcomingHourly(oneCallData);
    if (hours.length === 0) return;

    const groups = groupAdjacentEntries(hours);

    groups.forEach((group) => {
      const cell = document.createElement('div');
      cell.className = 'msd-depict-hourly-cell';
      cell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const title = formatConditionTitle(group.description);
      if (title) cell.title = title;

      if (group.snowState) {
        applyPrecipitationOverlay(cell, 'snow', group.snowState.intensity, group.span, true);
      } else if (group.rainState) {
        applyPrecipitationOverlay(cell, 'rain', group.rainState.intensity, group.span, true);
      } else {
        applyScrollingImage(cell, group.imgUrl);
      }
      hourlyImagesEl.appendChild(cell);

      // Hourly-temp reflection gradient overlay (matching Weather App)
      const gradCell = document.createElement('div');
      gradCell.className = 'msd-depict-hourly-grad';
      gradCell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const colors = [];
      for (let k = 0; k < group.span; k++) {
        const h = hours[group.startIndex + k];
        const tempF = typeof h?.temp === 'number' ? Math.round(h.temp) : null;
        colors.push(tempF !== null ? tempToColor(tempF) : null);
      }
      applyGradientCellColors(gradCell, colors, HOURLY_GRADIENT_OPACITY, '--msd-depict-hourly');
      hourlyGradientsEl.appendChild(gradCell);
    });

    hours.forEach((h) => {
      const lbl = document.createElement('div');
      const isNight = Boolean(h?.weather?.[0]?.icon && String(h.weather[0].icon).includes('n'));
      lbl.className = 'msd-depict-hourly-label' + (isNight ? ' is-night' : '');
      const dt = new Date((Number(h?.dt) || Date.now() / 1000) * 1000);
      const hr12 = (dt.getHours() % 12) || 12;
      lbl.textContent = String(hr12);
      hourlyLabelsEl.appendChild(lbl);
    });
  }

  function updateFromOneCall(oneCallData) {
    if (!oneCallData || typeof oneCallData !== 'object') return;
    lastData = oneCallData;

    renderDaily(oneCallData.daily);
    renderHourly(oneCallData);

    rootEl.hidden = false;
    rootEl.classList.add('is-ready');

    // Park the depictions just off-camera until the user scrolls up manually
    requestAnimationFrame(() => {
      applyDefaultScrollPosition();
      setTimeout(() => applyDefaultScrollPosition(), 80);
    });
  }

  // Expose helper for quick manual testing/jumping
  window.msdScrollToDepictions = () => {
    userHasScrolledManually = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  window.msdScrollPastDepictions = () => {
    applyDefaultScrollPosition({ force: true });
  };

  return {
    updateFromOneCall,
    applyDefaultScrollPosition,
    getOffCameraScrollTop,
    getLastData: () => lastData
  };
}
