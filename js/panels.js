// =============================================================================
// 🖼️ PANELS.JS - Orientation-Aware Heavy Ken Burns Comic Panel Gallery Cell
// Reads ./data/panels.json (images in img/panels/), plays random non-repeating
// panels with heavy orientation-aware Ken Burns sweeps:
//   - Wide horizontal panels sweep across their full horizontal span
//   - Tall vertical panels sweep across their full vertical span
//   - Balanced panels get bold zoom + diagonal pan + occasional resolving tilt
// Supports 1x1 -> 2x2 -> 3x3 -> 4x4 click-to-expand via EXPANDABLE_CAM_IDS.
// =============================================================================

import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';

const DEFAULT_CATALOG_URL  = './data/panels.json';
const RECENT_STORAGE_KEY   = 'msd_panels_recent_v1';

/**
 * Compute orientation-aware heavy Ken Burns keyframes using exact pixel cover math
 * so extreme horizontal panels sweep across their full width and extreme vertical
 * panels sweep across their full height without ever revealing black edges.
 */
function buildPanelSweepKeyframes({ imgW, imgH, boxW, boxH, intensity = 1.35, maxScaleCap = 2.65, durationMs = 24000, prevState = null }) {
  const safeBoxW = Math.max(1, boxW);
  const safeBoxH = Math.max(1, boxH);
  const safeImgW = Math.max(1, imgW);
  const safeImgH = Math.max(1, imgH);

  const imgAR = safeImgW / safeImgH;
  const boxAR = safeBoxW / safeBoxH;
  const ratio = imgAR / boxAR; // > 1 = wider than cell; < 1 = taller than cell

  const k = Math.max(0.4, Math.min(3.6, Number(intensity) || 1.35));

  // Determine orientation mode
  const isHorizontal = ratio >= 1.25;
  const isVertical   = ratio <= (1 / 1.25);

  // Pick a random sweep preset for strong visual variety
  const presets = isHorizontal
    ? ['pan-lr', 'pan-rl', 'push-pan', 'pull-pan']
    : isVertical
      ? ['pan-tb', 'pan-bt', 'push-pan', 'pull-pan']
      : ['diag', 'push-in', 'pull-out', 'tilt-drift'];
  const preset = presets[Math.floor(Math.random() * presets.length)];

  // Compute exact cover dimensions at scale = 1
  let coverW = safeBoxW;
  let coverH = safeBoxH;
  if (imgAR > boxAR) {
    coverH = safeBoxH;
    coverW = safeBoxH * imgAR;
  } else {
    coverW = safeBoxW;
    coverH = safeBoxW / imgAR;
  }

  // Resolution-aware zoom headroom:
  // High-res panels (tons of native pixel detail) earn much closer close-ups to savor ink & linework;
  // lower-res panels automatically clamp so they never over-zoom into soft/blurry pixels.
  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  const crispFactor = 1.0 + 0.12 * (dpr - 1);
  const nativeHeadroom = Math.min(safeImgW / Math.max(1, coverW), safeImgH / Math.max(1, coverH)) * crispFactor;

  const cap = Math.max(1.2, Number(maxScaleCap) || 2.65);
  const defaultMax = 1.0 + 0.36 * k;
  const hardHighResCap = Math.min(cap, 1.0 + 0.95 * k);
  const softLowResMin  = 1.06;

  const baseMaxScale = nativeHeadroom >= defaultMax
    ? Math.min(hardHighResCap, Math.max(defaultMax, nativeHeadroom * 0.92))
    : Math.max(softLowResMin, Math.min(defaultMax, nativeHeadroom));
  const baseMinScale = Math.min(1.0 + 0.08 * k, Math.max(1.0, baseMaxScale - 0.14));

  // Max safe pixel translation at a given scale (reserves slight margin for tilt)
  const getSafeLimits = (scale, tiltDeg = 0) => {
    const tiltReserve = Math.abs(tiltDeg) > 0.1 ? Math.max(safeBoxW, safeBoxH) * 0.045 : 0;
    const maxX = Math.max(0, (coverW * scale - safeBoxW) / 2 - tiltReserve);
    const maxY = Math.max(0, (coverH * scale - safeBoxH) / 2 - tiltReserve);
    return { maxX, maxY };
  };

  const rand = (min, max) => min + Math.random() * (max - min);
  const randSign = () => (Math.random() < 0.5 ? -1 : 1);

  const tiltChance = Math.min(0.45, 0.18 * k);
  const hasTilt = Math.random() < tiltChance;
  const maxTiltDeg = Math.min(4.2, 2.2 * k);
  const tilt = hasTilt ? randSign() * rand(0.9, maxTiltDeg) : 0;

  // Choose start and end scales/positions tailored to orientation
  let s0 = prevState ? prevState.s : rand(baseMinScale, baseMinScale + 0.14 * k);
  let s1 = rand(baseMinScale + 0.06 * k, baseMaxScale);

  if (preset === 'push-in' || preset === 'push-pan') {
    s0 = prevState ? prevState.s : rand(baseMinScale, baseMinScale + 0.08 * k);
    s1 = rand(baseMinScale + 0.22 * k, baseMaxScale + 0.12 * k);
  } else if (preset === 'pull-out' || preset === 'pull-pan') {
    s0 = prevState ? prevState.s : rand(baseMinScale + 0.24 * k, baseMaxScale + 0.1 * k);
    s1 = rand(baseMinScale, baseMinScale + 0.12 * k);
  }

  const lim0 = getSafeLimits(s0, tilt);
  const lim1 = getSafeLimits(s1, tilt);

  let x0 = prevState ? Math.max(-lim0.maxX, Math.min(lim0.maxX, prevState.x)) : 0;
  let y0 = prevState ? Math.max(-lim0.maxY, Math.min(lim0.maxY, prevState.y)) : 0;
  let x1 = 0;
  let y1 = 0;

  if (isHorizontal) {
    // Travel decisively across the full horizontal span (75%..100% of safe width)
    if (preset === 'pan-lr') {
      if (!prevState) x0 = lim0.maxX * rand(0.80, 1.0);
      x1 = -lim1.maxX * rand(0.80, 1.0);
    } else if (preset === 'pan-rl') {
      if (!prevState) x0 = -lim0.maxX * rand(0.80, 1.0);
      x1 = lim1.maxX * rand(0.80, 1.0);
    } else {
      const startSign = x0 >= 0 ? 1 : -1;
      if (!prevState) x0 = randSign() * lim0.maxX * rand(0.65, 1.0);
      x1 = -startSign * lim1.maxX * rand(0.65, 1.0);
    }
    if (!prevState) y0 = randSign() * lim0.maxY * rand(0.15, 0.75);
    y1 = randSign() * lim1.maxY * rand(0.25, 0.90);
  } else if (isVertical) {
    // Travel decisively across the full vertical span (75%..100% of safe height)
    if (preset === 'pan-tb') {
      if (!prevState) y0 = lim0.maxY * rand(0.80, 1.0);
      y1 = -lim1.maxY * rand(0.80, 1.0);
    } else if (preset === 'pan-bt') {
      if (!prevState) y0 = -lim0.maxY * rand(0.80, 1.0);
      y1 = lim1.maxY * rand(0.80, 1.0);
    } else {
      const startSign = y0 >= 0 ? 1 : -1;
      if (!prevState) y0 = randSign() * lim0.maxY * rand(0.65, 1.0);
      y1 = -startSign * lim1.maxY * rand(0.65, 1.0);
    }
    if (!prevState) x0 = randSign() * lim0.maxX * rand(0.15, 0.75);
    x1 = randSign() * lim1.maxX * rand(0.25, 0.90);
  } else {
    // Square / balanced panel: bold diagonal / push-pull sweep
    if (!prevState) {
      x0 = randSign() * lim0.maxX * rand(0.35, 0.95);
      y0 = randSign() * lim0.maxY * rand(0.35, 0.95);
    }
    const signX = x0 >= 0 ? -1 : 1;
    const signY = y0 >= 0 ? -1 : 1;
    x1 = signX * lim1.maxX * rand(0.45, 0.98);
    y1 = signY * lim1.maxY * rand(0.45, 0.98);
  }

  // Slight extra boost in sweep duration when traveling very far on extreme aspect ratios
  const travelDist = Math.hypot(x1 - x0, y1 - y0);
  const diag = Math.hypot(safeBoxW, safeBoxH);
  const durScale = Math.max(0.85, Math.min(1.55, 0.85 + (travelDist / Math.max(1, diag)) * 0.45));
  const finalDuration = Math.round(durationMs * durScale);

  const fmt = (x, y, s, rot = 0) =>
    `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;

  let keyframes;
  if (hasTilt) {
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const ms = (s0 + s1) / 2;
    keyframes = [
      { transform: fmt(x0, y0, s0, 0) },
      { transform: fmt(mx, my, ms, tilt), offset: 0.28 },
      { transform: fmt(x1, y1, s1, 0) }
    ];
  } else {
    keyframes = [
      { transform: fmt(x0, y0, s0, 0) },
      { transform: fmt(x1, y1, s1, 0) }
    ];
  }

  return {
    keyframes,
    durationMs: finalDuration,
    endState: { x: x1, y: y1, s: s1 },
    baseSize: { width: coverW, height: coverH }
  };
}

export function initPanelsModule({
  enabled = true,
  initialVisible = true,
  catalogUrl = DEFAULT_CATALOG_URL,
  catalogKey = 'panels',
  cellId = 'msdCellPanels',
  moduleId = 'msdModulePanels',
  imgAId = 'msdPanelsImgA',
  imgBId = 'msdPanelsImgB',
  titleId = 'msdPanelsTitle',
  timerDotId = 'msdPanelsTimerDot',
  titleText = 'PANELS',
  titleTooltip = null,
  onTitleClick = null,
  itemLabel = 'panel',
  recentStorageKey = RECENT_STORAGE_KEY,
  globalPrefix = 'msdPanels',
  catalogRefreshMs = 60000, // Passively re-check catalog JSON so added/removed files appear without reload
  intensity = 1.35,         // Single dial: raise for heavier Ken Burns, lower for subtler sweeps
  maxScaleCap = 2.65,       // High-res close-up zoom ceiling (raised for PICTURES)
  sweepDurationMs = 22000,  // Base sweep duration (auto-stretches on super-wide/tall panels)
  cycleSec = 52,            // Auto-rotate to next random item every N seconds
  dramaticChance = 0.10,    // Hawaii 5-0 dramatic fast zoom chance (0 = off, 0.10 = 10%)
  registerExpandableCell = null
} = {}) {
  const cellEl   = document.getElementById(cellId);
  const moduleEl = document.getElementById(moduleId);
  const imgA     = document.getElementById(imgAId);
  const imgB     = document.getElementById(imgBId);
  const titleEl    = document.getElementById(titleId);
  const timerDotEl = document.getElementById(timerDotId);

  if (!cellEl || !moduleEl || !imgA || !imgB) return null;

  const timerDot = createSubjectFacingTimerDot({
    dotEl: timerDotEl,
    ctrlCellEl: cellEl,
    subjectCellEl: cellEl
  });

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  if (typeof registerExpandableCell === 'function') {
    registerExpandableCell(cellId);
  }

  if (titleEl && titleText) {
    titleEl.textContent = titleText;
  }

  let catalog = [];
  let recent = [];
  let lastCatalogFetchMs = 0;
  let catalogFetchPromise = null;
  try {
    const saved = JSON.parse(localStorage.getItem(recentStorageKey) || '[]');
    if (Array.isArray(saved)) recent = saved.map(String);
  } catch (_) {}

  let activeLayer = 0; // 0 = imgA, 1 = imgB
  let currentUrl = null;
  let cycleTimer = null;
  let isVisible = Boolean(initialVisible);
  let currentIntensity = Number(intensity) || 1.35;
  let currentDramaticChance = Math.max(0, Math.min(1, Number(dramaticChance) ?? 0.10));

  if (!isVisible) {
    cellEl.style.display = 'none';
  }

  const getLayerEl = (idx) => (idx === 0 ? imgA : imgB);

  const pickNextUrl = () => {
    if (catalog.length === 0) return null;
    if (catalog.length === 1) return catalog[0];
    const noDupWindow = Math.max(1, Math.min(catalog.length - 1, Math.floor(catalog.length * 0.6)));
    const blocked = new Set(recent.slice(-noDupWindow));
    if (currentUrl) blocked.add(currentUrl);
    let eligible = catalog.filter((u) => !blocked.has(u));
    if (eligible.length === 0) {
      eligible = catalog.filter((u) => u !== currentUrl);
      if (eligible.length === 0) eligible = catalog;
    }
    const chosen = eligible[Math.floor(Math.random() * eligible.length)];
    recent.push(chosen);
    if (recent.length > catalog.length) recent = recent.slice(-catalog.length);
    try {
      localStorage.setItem(recentStorageKey, JSON.stringify(recent));
    } catch (_) {}
    return chosen;
  };

  // Crossfade + comic-cover color-hue transition driven by Web Animations API
  // AFTER full GPU image decode() so 5-7 MB panels never stall & skip the fade!
  const CROSSFADE_MS = 2600;

  const stopSweep = (el) => {
    el._msdPanelToken = (el._msdPanelToken || 0) + 1;
    if (el._msdPanelAnim) {
      try { el._msdPanelAnim.cancel(); } catch (_) {}
      el._msdPanelAnim = null;
    }
  };

  const stopFade = (el) => {
    if (el._msdFadeAnim) {
      try { el._msdFadeAnim.cancel(); } catch (_) {}
      el._msdFadeAnim = null;
    }
  };

  const startPanelSweep = (el, prevState = null) => {
    if (!el || !el.naturalWidth || !el.naturalHeight) return;
    stopSweep(el);
    const token = el._msdPanelToken;

    const run = (state) => {
      if (el._msdPanelToken !== token || !el.isConnected) return;
      const rect = moduleEl.getBoundingClientRect();
      if (rect.width <= 2 || rect.height <= 2) {
        setTimeout(() => run(state), 150);
        return;
      }

      const isDramatic = !state && currentDramaticChance > 0 && Math.random() < currentDramaticChance;
      const sweep = buildPanelSweepKeyframes({
        imgW: el.naturalWidth,
        imgH: el.naturalHeight,
        boxW: rect.width,
        boxH: rect.height,
        intensity: isDramatic ? Math.min(3.6, currentIntensity * 1.45) : currentIntensity,
        maxScaleCap,
        durationMs: isDramatic ? 3800 : sweepDurationMs,
        prevState: state
      });

      el.style.width = `${sweep.baseSize.width.toFixed(1)}px`;
      el.style.height = `${sweep.baseSize.height.toFixed(1)}px`;

      const oldAnim = el._msdPanelAnim;
      const anim = el.animate(sweep.keyframes, {
        duration: sweep.durationMs,
        easing: isDramatic ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'ease-in-out',
        fill: 'forwards'
      });
      el._msdPanelAnim = anim;
      if (oldAnim) {
        try { oldAnim.cancel(); } catch (_) {}
      }

      anim.finished.then(() => run(sweep.endState)).catch(() => {});
    };

    run(prevState);
  };

  const scheduleNext = () => {
    clearTimeout(cycleTimer);
    if (isVisible && cycleSec > 0 && catalog.length > 1) {
      const waitMs = cycleSec * 1000;
      timerDot.start(waitMs);
      cycleTimer = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          showNextPanel();
        } else {
          scheduleNext();
        }
      }, waitMs);
    } else {
      timerDot.stop();
    }
  };

  const refreshCatalog = () => {
    if (catalogFetchPromise) return catalogFetchPromise;
    lastCatalogFetchMs = Date.now();
    catalogFetchPromise = fetch(`${catalogUrl}?_t=${lastCatalogFetchMs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return catalog;
        const rawList = Array.isArray(data?.[catalogKey])
          ? data[catalogKey]
          : Array.isArray(data?.panels)
            ? data.panels
            : Array.isArray(data?.pictures)
              ? data.pictures
              : (Array.isArray(data) ? data : []);
        const nextList = rawList.filter((u) => typeof u === 'string' && u.trim().length > 0);
        if (nextList.length > 0) {
          catalog = nextList;
          const validSet = new Set(catalog);
          recent = recent.filter((u) => validSet.has(u));
        }
        return catalog;
      })
      .catch(() => catalog)
      .finally(() => {
        catalogFetchPromise = null;
      });
    return catalogFetchPromise;
  };

  const showNextPanel = (forcedUrl = null) => {
    const proceed = () => {
      const nextUrl = forcedUrl || pickNextUrl();
      if (!nextUrl) return;

      const nextIdx = activeLayer === 0 ? 1 : 0;
      const nextEl = getLayerEl(nextIdx);
      const prevEl = getLayerEl(activeLayer);

      const loader = new Image();
      loader.onload = () => {
        currentUrl = nextUrl;
        nextEl.src = nextUrl;

        const kick = () => {
          const isFirstPanel = !prevEl.classList.contains('is-active');
          stopFade(nextEl);
          stopFade(prevEl);
          startPanelSweep(nextEl, null);

          if (isFirstPanel || typeof nextEl.animate !== 'function') {
            nextEl.style.opacity = '1';
            nextEl.style.filter = 'hue-rotate(0deg)';
            prevEl.style.opacity = '0';
            nextEl.classList.add('is-active');
            prevEl.classList.remove('is-active');
          } else {
            // Keep BOTH panels explicitly visible during the dissolve so they genuinely overlap!
            nextEl.style.zIndex = '2';
            prevEl.style.zIndex = '1';
            nextEl.style.opacity = '0';
            prevEl.style.opacity = '1';
            nextEl.classList.add('is-active');
            prevEl.classList.remove('is-active');

            // Force layout flush right before starting the synchronized dual-layer dissolve
            void nextEl.offsetWidth;

            // Incoming: smooth opacity fade-in + Comic Cover color-hue twist
            const fadeIn = nextEl.animate(
              [
                { opacity: 0, filter: 'hue-rotate(0deg)' },
                { opacity: 0.5, filter: 'hue-rotate(180deg)', offset: 0.5 },
                { opacity: 1, filter: 'hue-rotate(360deg)' }
              ],
              { duration: CROSSFADE_MS, easing: 'ease-in-out', fill: 'forwards' }
            );
            nextEl._msdFadeAnim = fadeIn;
            fadeIn.finished.then(() => {
              if (nextEl._msdFadeAnim === fadeIn) {
                nextEl.style.opacity = '1';
                nextEl.style.filter = 'hue-rotate(0deg)';
                fadeIn.cancel();
                nextEl._msdFadeAnim = null;
              }
            }).catch(() => {});

            // Outgoing: hold solid momentarily while incoming ghosts in, then dissolve out with hue twist
            const fadeOut = prevEl.animate(
              [
                { opacity: 1, filter: 'hue-rotate(0deg)' },
                { opacity: 0.65, filter: 'hue-rotate(180deg)', offset: 0.45 },
                { opacity: 0, filter: 'hue-rotate(360deg)' }
              ],
              { duration: CROSSFADE_MS, easing: 'ease-in-out', fill: 'forwards' }
            );
            prevEl._msdFadeAnim = fadeOut;
            fadeOut.finished.then(() => {
              if (prevEl._msdFadeAnim === fadeOut) {
                prevEl.style.opacity = '0';
                prevEl.style.filter = 'hue-rotate(0deg)';
                fadeOut.cancel();
                prevEl._msdFadeAnim = null;
              }
              if (prevEl !== getLayerEl(activeLayer)) {
                stopSweep(prevEl);
              }
            }).catch(() => {});
          }

          activeLayer = nextIdx;
          moduleEl.classList.remove('is-panels-loading');
          scheduleNext();
        };

        // Pre-decode the high-res JPEG into GPU memory BEFORE kicking off the 2.6s dissolve
        // so the main thread never stalls and skips right past the crossfade!
        const runAfterDecode = () => {
          if (typeof nextEl.decode === 'function') {
            nextEl.decode().then(() => requestAnimationFrame(kick)).catch(() => requestAnimationFrame(kick));
          } else {
            requestAnimationFrame(kick);
          }
        };

        if (nextEl.complete && nextEl.naturalWidth > 0) {
          runAfterDecode();
        } else {
          nextEl.onload = runAfterDecode;
        }
      };
      loader.onerror = () => {
        // Skip broken/removed entry silently and keep cycling
        catalog = catalog.filter((u) => u !== nextUrl);
        if (catalog.length > 0) {
          showNextPanel();
        } else {
          refreshCatalog().then(() => {
            if (catalog.length > 0) showNextPanel();
          });
        }
      };
      loader.src = nextUrl;
    };

    if (!forcedUrl && catalogRefreshMs > 0 && Date.now() - lastCatalogFetchMs >= catalogRefreshMs) {
      refreshCatalog().finally(proceed);
    } else {
      proceed();
    }
  };

  // Re-fit Ken Burns cleanly when expanding/shrinking (1x -> 2x -> 3x -> 4x) or resizing
  let resizeTimer = null;
  const ro = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          const el = getLayerEl(activeLayer);
          if (el && el.classList.contains('is-active') && el.naturalWidth > 0) {
            startPanelSweep(el, null);
          }
        }, 160);
      })
    : null;
  if (ro) ro.observe(moduleEl);

  if (titleEl) {
    titleEl.style.cursor = 'pointer';
    titleEl.title = titleTooltip || `Click for next random ${itemLabel}`;
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof onTitleClick === 'function') {
        onTitleClick(e);
      } else {
        showNextPanel();
      }
    });
  }

  const setVisible = (nextVisible) => {
    const want = Boolean(nextVisible);
    if (want === isVisible) return isVisible;
    isVisible = want;
    if (!isVisible) {
      cellEl.style.display = 'none';
      clearTimeout(cycleTimer);
      timerDot.stop();
      stopSweep(imgA);
      stopSweep(imgB);
    } else {
      cellEl.style.display = '';
      const activeEl = getLayerEl(activeLayer);
      if (activeEl && activeEl.classList.contains('is-active') && activeEl.naturalWidth > 0) {
        startPanelSweep(activeEl, null);
        scheduleNext();
      } else {
        refreshCatalog().then(() => {
          if (catalog.length > 0) showNextPanel();
        });
      }
    }
    return isVisible;
  };

  // Load catalog and start when visible!
  if (isVisible) {
    refreshCatalog().then(() => {
      if (catalog.length > 0) {
        showNextPanel();
      }
    });
  }

  // Handy live tweak helpers: window.msdPanelsBurns(2.0) / window.msdPicturesBurns(2.0) / etc.
  const setIntensity = (newIntensity) => {
    const val = Number(newIntensity);
    if (Number.isFinite(val) && val > 0) {
      currentIntensity = Math.max(0.4, Math.min(3.6, val));
      const el = getLayerEl(activeLayer);
      if (el && el.classList.contains('is-active')) startPanelSweep(el, null);
      console.log(`🎬 ${titleText || 'Gallery'} Ken Burns intensity set to ${currentIntensity}`);
    }
    return currentIntensity;
  };
  const setDramatic = (chance) => {
    const val = Number(chance);
    if (Number.isFinite(val)) {
      currentDramaticChance = Math.max(0, Math.min(1, val));
      console.log(`🎬 ${titleText || 'Gallery'} dramatic Hawaii 5-0 chance set to ${(currentDramaticChance * 100).toFixed(0)}%`);
    }
    return currentDramaticChance;
  };
  const nextFn = () => showNextPanel();
  if (globalPrefix) {
    window[`${globalPrefix}Burns`] = setIntensity;
    window[`${globalPrefix}Dramatic`] = setDramatic;
    window[`${globalPrefix}Next`] = nextFn;
  }

  return {
    next: nextFn,
    refreshCatalog,
    setVisible,
    isVisible: () => isVisible,
    setIntensity,
    getCatalog: () => catalog.slice()
  };
}
