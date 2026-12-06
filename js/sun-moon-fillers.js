// =============================================================================
// 🌅🌙 SUN-MOON-FILLERS.JS - Temporary 1x1 Gap-Filler Popup Cells for 4xN Grid
// Fills occasional 1x1 grid gaps (to complete a clean 4xN desktop / 2xN mobile
// rectangle) in strict priority order:
//   1. Next Sunrise  (#msdCellFillerSunrise)  — live Sun Sizzle rising from below
//   2. Next Sunset   (#msdCellFillerSunset)   — live Sun Sizzle setting from above
//   3. Next Moonrise (#msdCellFillerMoonrise) — current Moon Phase pic rising
//   4. Next Moonset  (#msdCellFillerMoonset)  — current Moon Phase pic setting
// Zero extra API or image downloads — reuses the in-memory NOAA GOES-19 Sun Sizzle
// frames from sun-sizzle.js and the active Moon Phase PNG from #msdDateMoonMask.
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

function parsePctToFrac(val, fallbackPct = 148) {
  const n = parseFloat(String(val || '').trim());
  return Number.isFinite(n) && n > 0 ? n / 100 : fallbackPct / 100;
}

function getFallbackMoonPhaseSrc(imageOffset = 0) {
  const synodicMonthDays = 29.53058867;
  const knownNewMoonMs   = Date.UTC(2000, 0, 6, 18, 14, 0);
  const elapsedDays      = (Date.now() - knownNewMoonMs) / 86400000;
  const phase            = (((elapsedDays % synodicMonthDays) + synodicMonthDays) % synodicMonthDays) / synodicMonthDays;
  const rawIndex         = Math.round(phase * 30);
  let imgIndex           = ((rawIndex + imageOffset) % 30) + 1;
  if (imgIndex < 1)  imgIndex += 30;
  if (imgIndex > 30) imgIndex -= 30;
  return `img/moon/2moon${String(imgIndex).padStart(2, '0')}.png`;
}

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

  let nextSunrise    = pickEarliestFuture('sunrise');
  let nextSunset     = pickEarliestFuture('sunset');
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
  weatherAppUrl = 'https://randymillerportfolio.com/weather/',
  loopSec = 208,
  loopPauseSec = 1.5,
  sunUseMovie = true,
  staggerPasses = true,
  desktopOrbHeight = '222%',
  mobileOrbHeight = '222%',
  sunInnerScale = '108%',
  sunOpacity = 0.88,
  moonOpacity = 0.82,
  moonDiscMatch = 0.72,
  moonColor = '#ffffff',
  moonImageOffset = 0,
  moduleBgTint = 'rgba(255, 255, 255, 0.04)'
} = {}) {
  const specs = [
    {
      key:        'sunrise',
      kind:       'sun',
      direction:  'rise', // bottom off-camera -> top off-camera
      phaseShift: 0.14,
      cellId:     'msdCellFillerSunrise',
      moduleId:   'msdModuleFillerSunrise',
      canvasId:   'msdFillerSunriseCanvas',
      hmId:       'msdFillerSunriseHm',
      ampmId:     'msdFillerSunriseAmpm',
      titleId:    'msdFillerSunriseTitle',
      fullTitle:  'NEXT SUNRISE',
      shortTitle: 'SUNRISE'
    },
    {
      key:        'sunset',
      kind:       'sun',
      direction:  'set',  // top off-camera -> bottom off-camera
      phaseShift: 0.38,
      cellId:     'msdCellFillerSunset',
      moduleId:   'msdModuleFillerSunset',
      canvasId:   'msdFillerSunsetCanvas',
      hmId:       'msdFillerSunsetHm',
      ampmId:     'msdFillerSunsetAmpm',
      titleId:    'msdFillerSunsetTitle',
      fullTitle:  'NEXT SUNSET',
      shortTitle: 'SUNSET'
    },
    {
      key:        'moonrise',
      kind:       'moon',
      direction:  'rise', // bottom off-camera -> top off-camera
      phaseShift: 0.62,
      cellId:     'msdCellFillerMoonrise',
      moduleId:   'msdModuleFillerMoonrise',
      canvasId:   'msdFillerMoonriseCanvas',
      hmId:       'msdFillerMoonriseHm',
      ampmId:     'msdFillerMoonriseAmpm',
      titleId:    'msdFillerMoonriseTitle',
      fullTitle:  'NEXT MOONRISE',
      shortTitle: 'MOONRISE'
    },
    {
      key:        'moonset',
      kind:       'moon',
      direction:  'set',  // top off-camera -> bottom off-camera
      phaseShift: 0.82,
      cellId:     'msdCellFillerMoonset',
      moduleId:   'msdModuleFillerMoonset',
      canvasId:   'msdFillerMoonsetCanvas',
      hmId:       'msdFillerMoonsetHm',
      ampmId:     'msdFillerMoonsetAmpm',
      titleId:    'msdFillerMoonsetTitle',
      fullTitle:  'NEXT MOONSET',
      shortTitle: 'MOONSET'
    }
  ];

  let latestDaily = readCachedDaily();
  let sunSizzleProvider = null;
  let cachedStillSunImg = null;

  // Shared offscreen buffers for Sun crossfade & optional Moon color tint
  const sunBlendCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const sunBlendCtx    = sunBlendCanvas ? sunBlendCanvas.getContext('2d', { alpha: false }) : null;
  const moonTintCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const moonTintCtx    = moonTintCanvas ? moonTintCanvas.getContext('2d') : null;
  let cachedMoonSrc    = '';
  let cachedMoonImg    = null;
  let cachedTintedKey  = '';

  const ensureMoonImage = () => {
    if (typeof document === 'undefined') return null;
    const dateMaskEl = document.getElementById('msdDateMoonMask');
    const desiredSrc = dateMaskEl?.dataset?.moonSrc || getFallbackMoonPhaseSrc(moonImageOffset);
    if (desiredSrc && desiredSrc !== cachedMoonSrc) {
      cachedMoonSrc = desiredSrc;
      cachedTintedKey = '';
      const img = new Image();
      img.onload = () => {
        cachedMoonImg = img;
      };
      img.src = desiredSrc;
    }
    return cachedMoonImg && cachedMoonImg.complete && cachedMoonImg.naturalWidth > 0
      ? cachedMoonImg
      : null;
  };

  const getTintedMoonDrawable = (moonImg) => {
    const cleanColor = String(moonColor || '#ffffff').trim().toLowerCase();
    if (!cleanColor || cleanColor === '#ffffff' || cleanColor === '#fff' || cleanColor === 'white' || !moonTintCtx) {
      return moonImg;
    }
    const key = `${cachedMoonSrc}::${cleanColor}`;
    if (cachedTintedKey !== key) {
      const w = moonImg.naturalWidth || 600;
      const h = moonImg.naturalHeight || 600;
      moonTintCanvas.width  = w;
      moonTintCanvas.height = h;
      moonTintCtx.clearRect(0, 0, w, h);
      moonTintCtx.globalCompositeOperation = 'source-over';
      moonTintCtx.drawImage(moonImg, 0, 0, w, h);
      moonTintCtx.globalCompositeOperation = 'source-in';
      moonTintCtx.fillStyle = moonColor;
      moonTintCtx.fillRect(0, 0, w, h);
      cachedTintedKey = key;
    }
    return moonTintCanvas;
  };

  const uiEntries = specs.map((s) => {
    const cellEl   = typeof document !== 'undefined' ? document.getElementById(s.cellId) : null;
    const modEl    = typeof document !== 'undefined' ? document.getElementById(s.moduleId) : null;
    const canvasEl = typeof document !== 'undefined' ? document.getElementById(s.canvasId) : null;
    const ctx      = canvasEl ? canvasEl.getContext('2d', { alpha: false }) : null;
    if (modEl && weatherAppUrl) {
      modEl.title = `${s.fullTitle} — Open Weather App`;
      modEl.addEventListener('click', () => {
        window.location.href = weatherAppUrl;
      });
    }
    return { ...s, cellEl, modEl, canvasEl, ctx };
  });

  const isEntryVisible = (entry) =>
    Boolean(
      entry.cellEl &&
      entry.canvasEl &&
      entry.ctx &&
      !entry.cellEl.classList.contains('is-hidden') &&
      entry.cellEl.style.display !== 'none'
    );

  let rafId = null;
  const animOriginMs = typeof performance !== 'undefined' ? performance.now() : 0;

  const paintVisibleCanvases = (nowMs = performance.now()) => {
    rafId = null;
    if (!enabled || (typeof document !== 'undefined' && document.hidden)) return;

    const visibleEntries = uiEntries.filter(isEntryVisible);
    if (visibleEntries.length === 0) return; // Zero CPU/GPU when no gap-filler popups are active!

    const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
    const orbHeightFrac = parsePctToFrac(isDesktop ? desktopOrbHeight : mobileOrbHeight, 148);
    const innerScaleFrac = parsePctToFrac(sunInnerScale, 108);
    const safeLoopSec = Math.max(2, Number(loopSec) || 24);
    const safePauseSec = Math.max(0, Number(loopPauseSec) || 0);
    const totalCycleMs = (safeLoopSec + safePauseSec) * 1000;
    const travelPortion = (safeLoopSec * 1000) / totalCycleMs;

    const rootStyles = typeof getComputedStyle === 'function' && document.documentElement
      ? getComputedStyle(document.documentElement)
      : null;
    const bgTop = rootStyles?.getPropertyValue('--msd-bg-color-top').trim() || 'hsl(270, 40%, 16%)';
    const bgBot = rootStyles?.getPropertyValue('--msd-bg-color-bottom').trim() || 'hsl(270, 40%, 6%)';
    const fixedBgEl = document.getElementById('fixed-bg');
    const bgRect = fixedBgEl
      ? fixedBgEl.getBoundingClientRect()
      : { top: 0, height: (typeof window !== 'undefined' && window.innerHeight) || 800 };

    // Prepare shared Sun composite once per frame if any Sun filler is visible
    let sunDrawable = null;
    const needSun = visibleEntries.some((e) => e.kind === 'sun');
    if (needSun && sunSizzleProvider?.getFrameState) {
      const { currentImg, prevImg, fadeT } = sunSizzleProvider.getFrameState();
      if (currentImg) {
        if (!sunUseMovie) {
          if (!cachedStillSunImg) cachedStillSunImg = currentImg;
          sunDrawable = cachedStillSunImg;
        } else if (fadeT < 1 && prevImg && sunBlendCtx) {
          const bw = currentImg.naturalWidth || 600;
          const bh = currentImg.naturalHeight || 600;
          if (sunBlendCanvas.width !== bw || sunBlendCanvas.height !== bh) {
            sunBlendCanvas.width  = bw;
            sunBlendCanvas.height = bh;
          }
          sunBlendCtx.globalCompositeOperation = 'source-over';
          sunBlendCtx.globalAlpha = 1;
          sunBlendCtx.drawImage(prevImg, 0, 0, bw, bh);
          sunBlendCtx.globalAlpha = fadeT;
          sunBlendCtx.drawImage(currentImg, 0, 0, bw, bh);
          sunDrawable = sunBlendCanvas;
        } else {
          sunDrawable = currentImg;
        }
      }
    }

    // Prepare shared Moon image once per frame if any Moon filler is visible
    const needMoon = visibleEntries.some((e) => e.kind === 'moon');
    const rawMoonImg = needMoon ? ensureMoonImage() : null;
    const moonDrawable = rawMoonImg ? getTintedMoonDrawable(rawMoonImg) : null;

    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2.5);

    for (const entry of visibleEntries) {
      const { canvasEl, ctx, kind, direction, phaseShift } = entry;
      const cRect = canvasEl.getBoundingClientRect();
      const cssW  = cRect.width;
      const cssH  = cRect.height;
      if (cssW < 2 || cssH < 2) continue;

      const pxW = Math.max(2, Math.round(cssW * dpr));
      const pxH = Math.max(2, Math.round(cssH * dpr));
      if (canvasEl.width !== pxW || canvasEl.height !== pxH) {
        canvasEl.width  = pxW;
        canvasEl.height = pxH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Paint exact viewport-aligned slice of MSD's fixed page gradient + card frost tint
      const gradY0 = bgRect.top - cRect.top;
      const gradY1 = gradY0 + Math.max(100, bgRect.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const grad = ctx.createLinearGradient(0, gradY0, 0, gradY1);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(1, bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      if (moduleBgTint) {
        ctx.fillStyle = moduleBgTint;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      // 2. Compute cyclic progress [0..1] across cell (with optional phase stagger)
      const shiftMs = staggerPasses ? phaseShift * totalCycleMs : 0;
      const cycleFrac = (((nowMs - animOriginMs + shiftMs) % totalCycleMs) + totalCycleMs) % totalCycleMs / totalCycleMs;

      if (cycleFrac <= travelPortion) {
        const p = cycleFrac / travelPortion; // 0 = start off-camera -> 1 = completely exited off-camera
        const orbDia = cssH * orbHeightFrac;
        const cx = cssW * 0.5;

        if (kind === 'sun' && sunDrawable) {
          const clipRadius   = orbDia * 0.5;
          const travelRadius = clipRadius + 2;
          const startY = direction === 'rise' ? cssH + travelRadius : -travelRadius;
          const endY   = direction === 'rise' ? -travelRadius : cssH + travelRadius;
          const cy     = startY + (endY - startY) * p;
          const imgSize = orbDia * innerScaleFrac;

          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, clipRadius, 0, Math.PI * 2);
          ctx.clip();
          ctx.globalCompositeOperation = 'lighten';
          ctx.globalAlpha = Math.max(0, Math.min(1, Number(sunOpacity) || 0.88));
          ctx.drawImage(sunDrawable, cx - imgSize * 0.5, cy - imgSize * 0.5, imgSize, imgSize);
          ctx.restore();
        } else if (kind === 'moon' && moonDrawable) {
          const safeMatch    = Math.max(0.2, Number(moonDiscMatch) || 0.72);
          const moonSize     = orbDia * safeMatch;
          const travelRadius = moonSize * 0.5 + 2;
          const startY = direction === 'rise' ? cssH + travelRadius : -travelRadius;
          const endY   = direction === 'rise' ? -travelRadius : cssH + travelRadius;
          const cy     = startY + (endY - startY) * p;

          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.max(0, Math.min(1, Number(moonOpacity) || 0.82));
          ctx.drawImage(moonDrawable, cx - moonSize * 0.5, cy - moonSize * 0.5, moonSize, moonSize);
          ctx.restore();
        }
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(paintVisibleCanvases);
  };

  const kickAnimation = () => {
    if (!enabled || rafId !== null || (typeof document !== 'undefined' && document.hidden)) return;
    if (uiEntries.some(isEntryVisible)) {
      rafId = requestAnimationFrame(paintVisibleCanvases);
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        kickAnimation();
      }
    });
  }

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
    kickAnimation();
  };

  const updateFromOneCall = (oneCallData) => {
    if (Array.isArray(oneCallData?.daily) && oneCallData.daily.length > 0) {
      latestDaily = oneCallData.daily;
      writeCachedDaily(latestDaily);
    }
    renderAll();
  };

  const fetchSharedOneCallIfNeeded = async () => {
    if (!enabled) return;
    const hasMoon = Array.isArray(latestDaily) && latestDaily.some((d) => d?.moonrise || d?.moonset);
    if (hasMoon) return;
    try {
      const res = await fetch(
        `${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.daily) && json.daily.length > 0) {
          updateFromOneCall(json);
        }
      }
    } catch {
      // Silent fallback; tulsa-temp.js also pushes rawData
    }
  };

  if (enabled) {
    renderAll();
    fetchSharedOneCallIfNeeded();
    setInterval(renderAll, 60 * 1000);
  }

  return {
    updateFromOneCall,
    refreshTitles: renderAll,
    kickAnimation,
    attachSunSizzle(controller) {
      sunSizzleProvider = controller || null;
      kickAnimation();
    }
  };
}
