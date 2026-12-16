// =============================================================================
// ☀️ SUN-SIZZLE.JS - Live NOAA GOES-19 SUVI "Sun Sizzle" Movie Player for MSD
// Renders NOAA GOES-19 SUVI frames via Retina HTML5 Canvas 2D with native
// CoreGraphics/Metal `globalCompositeOperation = 'lighten'` over the exact
// viewport-aligned MSD page gradient — eliminating iOS / iPadOS WebKit's
// CSS `mix-blend-mode` + `overflow: hidden` + `border-radius` black-circle bug
// while preserving 100% identical desktop & mobile visual quality.
// =============================================================================

import { getSunViewPref, saveSunViewPref, onViewPrefsSync } from './view-prefs.js';

const NOAA_SUVI_BASE_URL = 'https://cdn.star.nesdis.noaa.gov/GOES19/SUVI/FD';
const NOAA_SUVI_PAGE_URL = 'https://www.star.nesdis.noaa.gov/goes/SUVI_band.php';

/**
 * Parse a NOAA GOES-19 SUVI timestamp (YYYYDDDHHMMSS[t]) into UTC epoch ms.
 * Example: "20262572148075" -> Year 2026, Day-of-Year 257, 21:48:07 UTC
 */
export function parseSuviTimestampMs(urlOrTimestamp) {
  const match = String(urlOrTimestamp || '').match(/(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})/);
  if (!match) return null;

  const year   = parseInt(match[1], 10);
  const doy    = parseInt(match[2], 10);
  const hour   = parseInt(match[3], 10);
  const minute = parseInt(match[4], 10);
  const second = parseInt(match[5], 10);

  if (
    Number.isNaN(year) || Number.isNaN(doy) ||
    Number.isNaN(hour) || Number.isNaN(minute) || Number.isNaN(second)
  ) {
    return null;
  }

  return Date.UTC(year, 0, doy, hour, minute, second);
}

/**
 * Format the elapsed span between the oldest and newest frames into clean,
 * human-friendly English (e.g. "LAST 24 HRS", "LAST 7 HRS", "LAST 1 HR").
 */
export function formatSunSpanTitle(urls, fallbackHours = 12) {
  let hours = fallbackHours;

  if (Array.isArray(urls) && urls.length >= 2) {
    const startMs = parseSuviTimestampMs(urls[0]);
    const endMs   = parseSuviTimestampMs(urls[urls.length - 1]);
    if (startMs !== null && endMs !== null && endMs > startMs) {
      hours = (endMs - startMs) / 3600000;
    }
  }

  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    const unit = mins === 1 ? 'MIN' : 'MINS';
    return `LAST ${mins} ${unit}`;
  }

  const roundedHours = Math.max(1, Math.round(hours));
  const unit = roundedHours === 1 ? 'HR' : 'HRS';
  return `LAST ${roundedHours} ${unit}`;
}

function parsePctVar(val, fallback = 100) {
  const n = parseFloat(String(val || '').trim());
  return Number.isFinite(n) && n > 0 ? n / 100 : fallback / 100;
}

export function initSunSizzleModule(config = {}) {
  const {
    enabled = true,
    band = 'Fe195',
    playbackMode = 'pingpong',
    pauseEndMs = 150,
    autoRefreshMs = 3 * 60 * 1000,
    zoomStepPercent = 25,
    zoomMaxSteps = 8,
    blendMode = 'lighten',
    sunOpacity = 1,
    bgColorTop = 'hsl(270, 40%, 16%)',
    bgColorBottom = 'hsl(270, 40%, 6%)',
    moduleBgTint = 'rgba(255, 255, 255, 0.04)',
    hoverBgColor = '#000000',
    desktop = {},
    mobile = {},
    moduleEl = document.getElementById('msdModuleSun'),
    cellEl = document.getElementById('msdCellSun'),
    frameEl = document.getElementById('msdSunFrame'),
    canvasEl = document.getElementById('msdSunCanvas'),
    zoomInBtn = document.getElementById('msdSunZoomIn'),
    zoomOutBtn = document.getElementById('msdSunZoomOut'),
    titleEl = document.getElementById('msdSunTitle'),
    onAvailabilityChange = null
  } = config;

  if (!enabled || !moduleEl || !frameEl || !canvasEl) {
    return { refreshNow: () => {}, getFrameState: () => ({ currentImg: null, prevImg: null, fadeT: 1 }) };
  }

  const ctx = canvasEl.getContext('2d', { alpha: false });
  if (!ctx) {
    return { refreshNow: () => {}, getFrameState: () => ({ currentImg: null, prevImg: null, fadeT: 1 }) };
  }

  // Reusable offscreen buffer for zero-dip frame crossfades prior to `lighten` composite
  const blendCanvas = document.createElement('canvas');
  const blendCtx    = blendCanvas.getContext('2d', { alpha: false });

  const getModeConfig = () => {
    const isDesktop = window.innerWidth >= 1024;
    const src = isDesktop ? desktop : mobile;
    return {
      isDesktop,
      resolution: src.resolution || (isDesktop ? '1200x1200' : '600x600'),
      fetchLength: Math.max(60, Math.min(720, src.fetchLength ?? 720)),
      frameStep: Math.max(1, Math.round(src.frameStep ?? 5)),
      frameCount: Math.max(2, Math.round(src.frameCount ?? 144)),
      fps: Math.max(1, src.fps ?? 16),
      crossfadeMs: Math.max(0, src.crossfadeMs ?? 50),
      sunHeightFrac: parsePctVar(src.sunHeight, 112),
      innerScaleFrac: parsePctVar(src.innerScale, 108)
    };
  };

  let preloadedImages = [];
  let sizzleIndex = 0;
  let sizzleDirection = 1;
  let stepTimerId = null;
  let hasRevealed = false;
  let isFetching = false;
  let isSunAvailable = false;
  let consecutiveFetchFailures = 0;
  let lastSpanTitle = titleEl?.textContent?.trim() || 'LAST 12 HRS';

  const setSunPopupVisible = (available) => {
    const next = Boolean(available);
    if (!cellEl) return;
    const wasHidden = cellEl.classList.contains('is-hidden');
    if (next) {
      cellEl.classList.remove('is-hidden');
      cellEl.setAttribute('aria-hidden', 'false');
      if (wasHidden) {
        void cellEl.offsetWidth;
      }
      cellEl.classList.add('is-visible');
    } else {
      cellEl.classList.remove('is-visible');
      cellEl.classList.add('is-hidden');
      cellEl.setAttribute('aria-hidden', 'true');
      cellEl.style.removeProperty('grid-column');
      cellEl.style.removeProperty('grid-row');
    }
    if (isSunAvailable !== next || wasHidden === next) {
      isSunAvailable = next;
      if (typeof onAvailabilityChange === 'function') {
        onAvailabilityChange(next);
      }
    }
  };

  // Active solar frame state & crossfade state
  let currentDrawImg = null;
  let prevDrawImg = null;
  let crossfadeStartMs = 0;
  let crossfadeDurMs = 0;
  let animRafId = null;

  // Desktop mouse-only hover darken state (0 -> 1)
  let hoverTarget = 0;
  let hoverCurrent = 0;
  let hoverLastMs = 0;

  // Zoom & pan state + smooth 220ms zoom interpolation
  const initialSunPref = getSunViewPref();
  let zoomStep = Math.min(zoomMaxSteps, Math.max(0, initialSunPref.step || 0));
  let panXPct = zoomStep > 0 ? (initialSunPref.panX || 0) : 0;
  let panYPct = zoomStep > 0 ? (initialSunPref.panY || 0) : 0;

  function getScaleForStep(step) {
    return 1 + step * (zoomStepPercent / 100);
  }

  let renderScale = getScaleForStep(zoomStep);
  let renderPanX  = panXPct;
  let renderPanY  = panYPct;
  let viewAnimFrom = null;
  let viewAnimStartMs = 0;
  const VIEW_ANIM_MS = 220;

  let hasUserAdjustedSun = false;
  let isPointerDown = false;
  let didDrag = false;
  let suppressNextClick = false;
  let activePointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartPanXPct = 0;
  let dragStartPanYPct = 0;

  const isImgReady = (img) => Boolean(img && img.complete && img.naturalWidth > 0);

  const getBaseCircleDiameter = () => {
    const cellH = moduleEl.clientHeight || 1;
    return cellH * getModeConfig().sunHeightFrac;
  };

  const revealFrame = () => {
    if (!hasRevealed) {
      hasRevealed = true;
      frameEl.classList.add('is-loaded');
    }
  };

  const paintCanvas = (nowMs = performance.now()) => {
    if (document.hidden) return;
    const cRect = canvasEl.getBoundingClientRect();
    const cssW  = cRect.width;
    const cssH  = cRect.height;
    if (cssW < 2 || cssH < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pxW = Math.max(2, Math.round(cssW * dpr));
    const pxH = Math.max(2, Math.round(cssH * dpr));
    if (canvasEl.width !== pxW || canvasEl.height !== pxH) {
      canvasEl.width  = pxW;
      canvasEl.height = pxH;
    }

    let needMoreFrames = false;

    // 1. Update smooth zoom/reset interpolation if active
    if (viewAnimFrom) {
      const elapsed = nowMs - viewAnimStartMs;
      if (elapsed >= VIEW_ANIM_MS) {
        renderScale = getScaleForStep(zoomStep);
        renderPanX  = panXPct;
        renderPanY  = panYPct;
        viewAnimFrom = null;
      } else {
        const t = Math.max(0, Math.min(1, elapsed / VIEW_ANIM_MS));
        const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
        const tgtScale = getScaleForStep(zoomStep);
        renderScale = viewAnimFrom.scale + (tgtScale - viewAnimFrom.scale) * ease;
        renderPanX  = viewAnimFrom.panX + (panXPct - viewAnimFrom.panX) * ease;
        renderPanY  = viewAnimFrom.panY + (panYPct - viewAnimFrom.panY) * ease;
        needMoreFrames = true;
      }
    }

    // 2. Update smooth desktop mouse hover darken (0 <-> 1 over ~260ms)
    if (Math.abs(hoverCurrent - hoverTarget) > 0.004) {
      const dt = hoverLastMs > 0 ? Math.min(64, nowMs - hoverLastMs) : 16;
      const step = dt / 260;
      if (hoverCurrent < hoverTarget) {
        hoverCurrent = Math.min(hoverTarget, hoverCurrent + step);
      } else {
        hoverCurrent = Math.max(hoverTarget, hoverCurrent - step);
      }
      hoverLastMs = nowMs;
      needMoreFrames = true;
    } else {
      hoverCurrent = hoverTarget;
      hoverLastMs = 0;
    }

    // 3. Evaluate frame crossfade progress
    let fadeT = 1;
    if (prevDrawImg && crossfadeDurMs > 0) {
      const elapsed = nowMs - crossfadeStartMs;
      if (elapsed < crossfadeDurMs) {
        fadeT = Math.max(0, Math.min(1, elapsed / crossfadeDurMs));
        needMoreFrames = true;
      } else {
        prevDrawImg = null;
        fadeT = 1;
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // STEP A: Paint exact viewport-aligned slice of MSD's fixed page gradient + card frost tint
    const fixedBgEl = document.getElementById('fixed-bg');
    const bgRect    = fixedBgEl ? fixedBgEl.getBoundingClientRect() : { top: 0, height: window.innerHeight || 800 };
    const gradY0    = bgRect.top - cRect.top;
    const gradY1    = gradY0 + Math.max(100, bgRect.height);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const grad = ctx.createLinearGradient(0, gradY0, 0, gradY1);
    grad.addColorStop(0, bgColorTop);
    grad.addColorStop(1, bgColorBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);

    if (moduleBgTint) {
      ctx.fillStyle = moduleBgTint;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    if (hoverCurrent > 0.002 && hoverBgColor) {
      ctx.save();
      ctx.globalAlpha = hoverCurrent;
      ctx.fillStyle = hoverBgColor;
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.restore();
    }

    // STEP B: Composite circular-cropped NOAA Sun frame via native Canvas2D `lighten`
    if (isImgReady(currentDrawImg)) {
      const { sunHeightFrac, innerScaleFrac } = getModeConfig();
      const baseDia = cssH * sunHeightFrac;
      const panXPx  = (renderPanX / 100) * baseDia;
      const panYPx  = (renderPanY / 100) * baseDia;
      const drawDia = baseDia * renderScale;
      const imgSize = drawDia * innerScaleFrac;
      const cx      = cssW * 0.5 + panXPx;
      const cy      = cssH * 0.5 + panYPx;

      let srcToComposite = currentDrawImg;
      if (fadeT < 1 && isImgReady(prevDrawImg) && blendCtx) {
        const bw = currentDrawImg.naturalWidth || 600;
        const bh = currentDrawImg.naturalHeight || 600;
        if (blendCanvas.width !== bw || blendCanvas.height !== bh) {
          blendCanvas.width  = bw;
          blendCanvas.height = bh;
        }
        blendCtx.globalCompositeOperation = 'source-over';
        blendCtx.globalAlpha = 1;
        blendCtx.drawImage(prevDrawImg, 0, 0, bw, bh);
        blendCtx.globalAlpha = fadeT;
        blendCtx.drawImage(currentDrawImg, 0, 0, bw, bh);
        srcToComposite = blendCanvas;
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, drawDia * 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalCompositeOperation = blendMode || 'lighten';
      ctx.globalAlpha = Math.max(0, Math.min(1, Number(sunOpacity) || 1));
      ctx.drawImage(srcToComposite, cx - imgSize * 0.5, cy - imgSize * 0.5, imgSize, imgSize);
      ctx.restore();
    }

    ctx.restore();

    if (needMoreFrames && !animRafId) {
      animRafId = requestAnimationFrame((ts) => {
        animRafId = null;
        paintCanvas(ts);
      });
    }
  };

  const requestPaint = () => {
    if (animRafId || document.hidden) return;
    animRafId = requestAnimationFrame((ts) => {
      animRafId = null;
      paintCanvas(ts);
    });
  };

  // Show live full-res frame immediately while the historical loop fetches
  const initialRes = getModeConfig().resolution;
  const starterImg = new Image();
  starterImg.onload = () => {
    if (!currentDrawImg) {
      currentDrawImg = starterImg;
      revealFrame();
      requestPaint();
    }
  };
  starterImg.src = `${NOAA_SUVI_BASE_URL}/${band}/${initialRes}.jpg`;

  function getNextStep(curIdx, curDir, total) {
    if (total <= 1) return { idx: 0, dir: 1, isEnd: true };
    if (playbackMode === 'pingpong') {
      let newDir = curDir;
      let nextIdx = curIdx;
      let isEnd = false;
      if (newDir === 1) {
        if (curIdx >= total - 1) {
          newDir = -1;
          nextIdx = total - 2;
          isEnd = true;
        } else {
          nextIdx = curIdx + 1;
        }
      } else {
        if (curIdx <= 0) {
          newDir = 1;
          nextIdx = 1;
          isEnd = true;
        } else {
          nextIdx = curIdx - 1;
        }
      }
      return { idx: Math.max(0, Math.min(total - 1, nextIdx)), dir: newDir, isEnd };
    }
    const isEnd = curIdx >= total - 1;
    const nextIdx = (curIdx + 1) % total;
    return { idx: nextIdx, dir: 1, isEnd };
  }

  function runSizzleStep() {
    if (document.hidden || preloadedImages.length <= 1) {
      stepTimerId = setTimeout(runSizzleStep, 400);
      return;
    }

    const total = preloadedImages.length;
    const step = getNextStep(sizzleIndex, sizzleDirection, total);
    const nextImg = preloadedImages[step.idx];

    if (!isImgReady(nextImg)) {
      stepTimerId = setTimeout(runSizzleStep, 50);
      return;
    }

    const { fps, crossfadeMs } = getModeConfig();
    let delay = Math.max(30, Math.round(1000 / fps));
    if (step.isEnd && pauseEndMs > 0) delay += pauseEndMs;
    const fadeDuration = Math.min(crossfadeMs, Math.round(delay * 0.7));

    prevDrawImg = currentDrawImg;
    currentDrawImg = nextImg;
    crossfadeStartMs = performance.now();
    crossfadeDurMs = fadeDuration;

    sizzleIndex = step.idx;
    sizzleDirection = step.dir;
    revealFrame();
    requestPaint();

    // Decode upcoming frame ahead of time for silky playback
    const cueStep = getNextStep(sizzleIndex, sizzleDirection, total);
    const cueImg = preloadedImages[cueStep.idx];
    if (cueImg && typeof cueImg.decode === 'function' && cueImg.src && !cueImg._decoded) {
      cueImg._decoded = true;
      cueImg.decode().catch(() => {});
    }

    stepTimerId = setTimeout(runSizzleStep, delay);
  }

  function startLoopIfNeeded() {
    if (stepTimerId || preloadedImages.length <= 1) return;
    const { fps } = getModeConfig();
    const initDelay = Math.max(30, Math.round(1000 / fps));
    stepTimerId = setTimeout(runSizzleStep, initDelay);
  }

  function applyNewFrameUrls(rawUrls) {
    const uniqueUrls = Array.from(new Set(rawUrls)).sort();
    if (uniqueUrls.length < 2) return;

    const { isDesktop, frameStep, frameCount } = getModeConfig();
    const steppedUrls = frameStep > 1
      ? uniqueUrls.filter((_, idx) => (uniqueUrls.length - 1 - idx) % frameStep === 0)
      : uniqueUrls;

    const frameLimit = Math.max(2, Math.min(steppedUrls.length, frameCount));
    const selectedUrls = steppedUrls.slice(-frameLimit);

    lastSpanTitle = formatSunSpanTitle(selectedUrls, 12);
    if (titleEl && zoomStep === 0) {
      titleEl.textContent = lastSpanTitle;
    }

    let loaded = 0;
    let succeeded = 0;
    let failed = 0;
    const newImages = selectedUrls.map(() => {
      const imgObj = new Image();
      imgObj.onload = () => {
        loaded++;
        if (imgObj.naturalWidth > 0) succeeded++;
        else failed++;
      };
      imgObj.onerror = () => {
        loaded++;
        failed++;
      };
      return imgObj;
    });

    let loadIdx = 0;
    const batchSize = isDesktop ? 10 : 4;
    const batchDelayMs = isDesktop ? 50 : 150;

    function loadNextBatch() {
      for (let b = 0; b < batchSize && loadIdx < selectedUrls.length; b++, loadIdx++) {
        newImages[loadIdx].src = selectedUrls[loadIdx];
      }
      if (loadIdx < selectedUrls.length) {
        setTimeout(loadNextBatch, batchDelayMs);
      }
    }
    loadNextBatch();

    const minReady = Math.min(3, selectedUrls.length);
    const swapWhenReady = () => {
      if (succeeded >= minReady) {
        const wasEmpty = preloadedImages.length === 0;
        preloadedImages = newImages;
        setSunPopupVisible(true);
        if (wasEmpty) {
          sizzleIndex = 0;
          sizzleDirection = 1;
          if (isImgReady(newImages[0])) {
            currentDrawImg = newImages[0];
          }
          revealFrame();
          requestPaint();
          startLoopIfNeeded();
        } else {
          sizzleIndex = Math.max(0, Math.min(preloadedImages.length - 1, sizzleIndex));
        }
      } else if (loaded >= selectedUrls.length && succeeded < 2) {
        // Every frame URL failed to load (e.g. NOAA CDN outage) — hide popup until GOES returns
        preloadedImages = [];
        currentDrawImg = null;
        prevDrawImg = null;
        setSunPopupVisible(false);
      } else {
        setTimeout(swapWhenReady, 200);
      }
    };
    swapWhenReady();
  }

  async function refreshLiveSizzleFrames() {
    if (isFetching) return;
    isFetching = true;
    try {
      const { fetchLength, resolution } = getModeConfig();
      const url = `${NOAA_SUVI_PAGE_URL}?sat=G19&band=${encodeURIComponent(band)}&length=${fetchLength}&_t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`NOAA SUVI HTTP ${res.status}`);
      const html = await res.text();

      const regex = new RegExp(
        `src=['"]https:\\/\\/cdn\\.star\\.nesdis\\.noaa\\.gov\\/GOES19\\/SUVI\\/FD\\/${band}\\/([0-9]+)_GOES19-SUVI-${band}-[a-zA-Z0-9x]+\\.jpg['"]`,
        'g'
      );
      const matches = [...html.matchAll(regex)];
      if (matches.length >= 2) {
        consecutiveFetchFailures = 0;
        const timestamps = Array.from(new Set(matches.map((m) => m[1]))).sort();
        const rawUrls = timestamps.map(
          (ts) => `${NOAA_SUVI_BASE_URL}/${band}/${ts}_GOES19-SUVI-${band}-${resolution}.jpg`
        );
        console.log(
          `☀️ MSD Sun Sizzle (${band} @ ${resolution}): ${rawUrls.length} live NOAA frames -> ${formatSunSpanTitle(rawUrls)}`
        );
        applyNewFrameUrls(rawUrls);
      } else {
        throw new Error('NOAA SUVI returned empty or <2 frames');
      }
    } catch (err) {
      consecutiveFetchFailures++;
      if (preloadedImages.length === 0 || consecutiveFetchFailures >= 2) {
        preloadedImages = [];
        currentDrawImg = null;
        prevDrawImg = null;
        setSunPopupVisible(false);
      }
      console.warn('☀️ MSD Sun Sizzle unavailable (hiding popup until GOES returns):', err);
    } finally {
      isFetching = false;
    }
  }

  function clampPan(nextXPct, nextYPct, step = zoomStep) {
    if (step <= 0 || !moduleEl) {
      return { x: 0, y: 0 };
    }
    const scale = getScaleForStep(step);
    const baseDia = getBaseCircleDiameter();
    const cellW = moduleEl.clientWidth || baseDia;
    const cellH = moduleEl.clientHeight || baseDia;
    const scaledDia = baseDia * scale;

    const maxPanXPx = Math.max((scale - 1) * baseDia * 0.35, (scaledDia - cellW) / 2);
    const maxPanYPx = Math.max((scale - 1) * baseDia * 0.35, (scaledDia - cellH) / 2);
    const maxXPct = (maxPanXPx / baseDia) * 100;
    const maxYPct = (maxPanYPx / baseDia) * 100;

    return {
      x: Math.max(-maxXPct, Math.min(maxXPct, nextXPct)),
      y: Math.max(-maxYPct, Math.min(maxYPct, nextYPct))
    };
  }

  function updateSunTitle() {
    if (!titleEl) return;
    if (zoomStep > 0) {
      const pct = Math.round(getScaleForStep(zoomStep) * 100);
      titleEl.textContent = `${pct}% MAGNIFICATION`;
      titleEl.classList.add('is-resettable');
      titleEl.title = 'Click to reset to default view';
    } else {
      titleEl.textContent = lastSpanTitle;
      titleEl.classList.remove('is-resettable');
      titleEl.removeAttribute('title');
    }
  }

  function applyZoomAndPan({ animate = false } = {}) {
    const clamped = clampPan(panXPct, panYPct, zoomStep);
    panXPct = clamped.x;
    panYPct = clamped.y;

    if (animate) {
      viewAnimFrom = { scale: renderScale, panX: renderPanX, panY: renderPanY };
      viewAnimStartMs = performance.now();
    } else {
      viewAnimFrom = null;
      renderScale = getScaleForStep(zoomStep);
      renderPanX  = panXPct;
      renderPanY  = panYPct;
    }

    moduleEl.classList.toggle('is-zoomed', zoomStep > 0);
    if (zoomOutBtn) zoomOutBtn.disabled = zoomStep <= 0;
    if (zoomInBtn) zoomInBtn.disabled = zoomStep >= zoomMaxSteps;
    updateSunTitle();
    requestPaint();
  }

  function resetToDefaultView() {
    if (zoomStep === 0 && panXPct === 0 && panYPct === 0) return;
    hasUserAdjustedSun = true;
    zoomStep = 0;
    panXPct = 0;
    panYPct = 0;
    applyZoomAndPan({ animate: true });
    saveSunViewPref({ step: 0, panX: 0, panY: 0 });
  }

  if (titleEl) {
    titleEl.addEventListener('click', () => {
      resetToDefaultView();
    });
  }

  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (zoomStep < zoomMaxSteps) {
        hasUserAdjustedSun = true;
        zoomStep += 1;
        applyZoomAndPan({ animate: true });
        saveSunViewPref({ step: zoomStep, panX: panXPct, panY: panYPct });
      }
    });
  }

  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (zoomStep > 0) {
        hasUserAdjustedSun = true;
        zoomStep -= 1;
        if (zoomStep === 0) {
          panXPct = 0;
          panYPct = 0;
        }
        applyZoomAndPan({ animate: true });
        saveSunViewPref({ step: zoomStep, panX: panXPct, panY: panYPct });
      }
    });
  }

  // Mouse-only hover black background (never sticks on iPhone / iPad touch taps!)
  moduleEl.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      hoverTarget = 1;
      hoverLastMs = performance.now();
      requestPaint();
    }
  });
  moduleEl.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' || hoverTarget > 0) {
      hoverTarget = 0;
      hoverLastMs = performance.now();
      requestPaint();
    }
  });

  // Capture-phase click guard so dragging never triggers refresh click
  moduleEl.addEventListener(
    'click',
    (e) => {
      if (suppressNextClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressNextClick = false;
      }
    },
    true
  );

  moduleEl.addEventListener('pointerdown', (e) => {
    if (zoomStep <= 0) return;
    if (e.target && e.target.closest && e.target.closest('.msd-sun-controls')) return;
    if (e.button !== undefined && e.button !== 0) return;

    isPointerDown = true;
    didDrag = false;
    activePointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartPanXPct = panXPct;
    dragStartPanYPct = panYPct;

    moduleEl.classList.add('is-dragging');
    if (typeof moduleEl.setPointerCapture === 'function') {
      try { moduleEl.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  moduleEl.addEventListener('pointermove', (e) => {
    if (!isPointerDown || e.pointerId !== activePointerId || zoomStep <= 0) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (!didDrag && Math.hypot(dx, dy) > 3) {
      didDrag = true;
    }
    const baseDia = getBaseCircleDiameter();
    const nextXPct = dragStartPanXPct + (dx / baseDia) * 100;
    const nextYPct = dragStartPanYPct + (dy / baseDia) * 100;
    const clamped = clampPan(nextXPct, nextYPct, zoomStep);
    panXPct = clamped.x;
    panYPct = clamped.y;
    viewAnimFrom = null;
    renderPanX = panXPct;
    renderPanY = panYPct;
    requestPaint();
  });

  const endDrag = (e) => {
    if (!isPointerDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;
    isPointerDown = false;
    if (didDrag) {
      hasUserAdjustedSun = true;
      saveSunViewPref({ step: zoomStep, panX: panXPct, panY: panYPct });
      suppressNextClick = true;
      setTimeout(() => { suppressNextClick = false; }, 0);
    }
    moduleEl.classList.remove('is-dragging');
    if (activePointerId !== null && typeof moduleEl.releasePointerCapture === 'function') {
      try { moduleEl.releasePointerCapture(activePointerId); } catch (_) {}
    }
    activePointerId = null;
  };

  moduleEl.addEventListener('pointerup', endDrag);
  moduleEl.addEventListener('pointercancel', endDrag);

  // Keep viewport-aligned gradient slice locked to #fixed-bg on scroll, resize & layout shifts
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint, { passive: true });
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(requestPaint);
    ro.observe(moduleEl);
  }

  applyZoomAndPan({ animate: false });

  onViewPrefsSync(() => {
    if (hasUserAdjustedSun || isPointerDown) return;
    const cloudPref = getSunViewPref();
    zoomStep = Math.min(zoomMaxSteps, Math.max(0, cloudPref.step || 0));
    panXPct = zoomStep > 0 ? (cloudPref.panX || 0) : 0;
    panYPct = zoomStep > 0 ? (cloudPref.panY || 0) : 0;
    applyZoomAndPan({ animate: false });
  });

  refreshLiveSizzleFrames();
  setInterval(refreshLiveSizzleFrames, autoRefreshMs);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      requestPaint();
      refreshLiveSizzleFrames();
    }
  });

  return {
    refreshNow: refreshLiveSizzleFrames,
    getFrameState() {
      const nowMs = performance.now();
      let fadeT = 1;
      if (prevDrawImg && crossfadeDurMs > 0) {
        const elapsed = nowMs - crossfadeStartMs;
        if (elapsed < crossfadeDurMs) {
          fadeT = Math.max(0, Math.min(1, elapsed / crossfadeDurMs));
        }
      }
      return {
        currentImg: isImgReady(currentDrawImg) ? currentDrawImg : null,
        prevImg: fadeT < 1 && isImgReady(prevDrawImg) ? prevDrawImg : null,
        fadeT
      };
    }
  };
}
