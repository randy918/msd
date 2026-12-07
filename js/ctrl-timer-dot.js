// =============================================================================
// ◀ CTRL-TIMER-DOT.JS - 4-Side Subject-Pointing Border Countdown Triangle
// Ensures every controller cell's -10° temp-colored countdown triangle
// (#msdComicTimerDot, #msdPaperbackTimerDot, #msdNatureTimerDot) always glides
// along and points outward across whichever of its four border strokes
// ('top' | 'bottom' | 'left' | 'right') faces the subject cell it controls —
// moving TOP -> BOTTOM when vertical ('left' | 'right') and RIGHT -> LEFT when
// horizontal ('top' | 'bottom'), seamlessly re-orienting if the layout shifts!
// =============================================================================

const registeredDots = new Set();

export function computeFacingSide(ctrlCellEl, subjectCellEl, fallbackSide = 'bottom') {
  if (!ctrlCellEl || !subjectCellEl) return fallbackSide;
  if (
    ctrlCellEl.classList.contains('is-hidden') ||
    ctrlCellEl.style.display === 'none' ||
    subjectCellEl.classList.contains('is-hidden') ||
    subjectCellEl.style.display === 'none'
  ) {
    return fallbackSide;
  }

  const ctrlMod = ctrlCellEl.querySelector('.msd-module') || ctrlCellEl;
  const subjMod = subjectCellEl.querySelector('.msd-module') || subjectCellEl;
  const cr = ctrlMod.getBoundingClientRect();
  const sr = subjMod.getBoundingClientRect();

  if (cr.width <= 0 || cr.height <= 0 || sr.width <= 0 || sr.height <= 0) {
    return fallbackSide;
  }

  // 1. Vertical interval overlap (they share at least part of a horizontal row band) -> Left or Right
  const overlapY = Math.min(cr.bottom, sr.bottom) - Math.max(cr.top, sr.top);
  if (overlapY > 4) {
    if (sr.left >= cr.right - 4) return 'right';
    if (sr.right <= cr.left + 4) return 'left';
  }

  // 2. Horizontal interval overlap (they share at least part of a vertical column band) -> Top or Bottom
  const overlapX = Math.min(cr.right, sr.right) - Math.max(cr.left, sr.left);
  if (overlapX > 4) {
    if (sr.bottom <= cr.top + 4) return 'top';
    if (sr.top >= cr.bottom - 4) return 'bottom';
  }

  // 3. Diagonal / kitty-corner fallback -> face whichever border has the largest positive separation toward subject
  const candidates = [
    { side: 'right',  gap: sr.left - cr.right },
    { side: 'left',   gap: cr.left - sr.right },
    { side: 'top',    gap: cr.top - sr.bottom },
    { side: 'bottom', gap: sr.top - cr.bottom }
  ].sort((a, b) => b.gap - a.gap);

  return candidates[0] && candidates[0].gap > 0 ? candidates[0].side : fallbackSide;
}

export function createSubjectFacingTimerDot({
  dotEl,
  ctrlCellEl,
  subjectCellEl,
  defaultSide = 'bottom'
} = {}) {
  const trackEl = dotEl?.parentElement || null;
  let anim = null;
  let isRunning = false;
  let durationMs = 0;
  let startedAtPerf = 0;
  let currentSide = defaultSide;
  let renderedSide = '';
  let renderedSpan = 0;
  let rafId = 0;

  const cancelPendingRaf = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const applyRestingTransform = (side) => {
    if (!dotEl) return;
    const isVert = side === 'left' || side === 'right';
    dotEl.style.opacity = '0';
    dotEl.style.transform = isVert
      ? 'translate3d(-50%, 0px, 0)'
      : 'translate3d(0px, -50%, 0)';
  };

  const cancelAnim = () => {
    if (anim) {
      try { anim.cancel(); } catch (_) {}
      anim = null;
    }
  };

  const mountOrSync = (forceRestart = false) => {
    if (!dotEl || !trackEl) return;

    currentSide = computeFacingSide(ctrlCellEl, subjectCellEl, currentSide || defaultSide);
    if (trackEl.dataset.side !== currentSide) {
      trackEl.dataset.side = currentSide;
    }

    if (!isRunning || durationMs <= 0) {
      cancelAnim();
      applyRestingTransform(currentSide);
      renderedSide = currentSide;
      renderedSpan = 0;
      return;
    }

    const rect = trackEl.getBoundingClientRect();
    const isVert = currentSide === 'left' || currentSide === 'right';
    const spanPx = isVert ? rect.height : rect.width;

    if (spanPx <= 0) {
      cancelPendingRaf();
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        mountOrSync(true);
      });
      return;
    }

    if (
      !forceRestart &&
      anim &&
      renderedSide === currentSide &&
      Math.abs(spanPx - renderedSpan) <= 0.5
    ) {
      return;
    }

    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedMs = Math.max(0, Math.min(durationMs - 16, nowPerf - startedAtPerf));

    cancelAnim();

    const p03  = (spanPx * 0.03).toFixed(2);
    const p97  = (spanPx * 0.97).toFixed(2);
    const p100 = spanPx.toFixed(2);

    // Vertical ('left' | 'right' border): top (0px) -> bottom (spanPx)
    // Horizontal ('top' | 'bottom' border): right (spanPx) -> left (0px)
    const keyframes = isVert
      ? [
          { transform: 'translate3d(-50%, 0px, 0)',       opacity: 0, offset: 0 },
          { transform: `translate3d(-50%, ${p03}px, 0)`,  opacity: 1, offset: 0.03 },
          { transform: `translate3d(-50%, ${p97}px, 0)`,  opacity: 1, offset: 0.97 },
          { transform: `translate3d(-50%, ${p100}px, 0)`, opacity: 0, offset: 1 }
        ]
      : [
          { transform: `translate3d(${p100}px, -50%, 0)`, opacity: 0, offset: 0 },
          { transform: `translate3d(${p97}px, -50%, 0)`,  opacity: 1, offset: 0.03 },
          { transform: `translate3d(${p03}px, -50%, 0)`,  opacity: 1, offset: 0.97 },
          { transform: 'translate3d(0px, -50%, 0)',       opacity: 0, offset: 1 }
        ];

    anim = dotEl.animate(keyframes, {
      duration: durationMs,
      easing: 'linear',
      fill: 'forwards'
    });

    if (elapsedMs > 0 && anim) {
      try { anim.currentTime = elapsedMs; } catch (_) {}
    }

    renderedSide = currentSide;
    renderedSpan = spanPx;
  };

  const controller = {
    start(nextDurationMs) {
      cancelPendingRaf();
      if (!dotEl || !trackEl || !nextDurationMs || nextDurationMs <= 0) {
        this.stop();
        return;
      }
      isRunning = true;
      durationMs = nextDurationMs;
      startedAtPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      mountOrSync(true);
    },
    stop() {
      cancelPendingRaf();
      isRunning = false;
      durationMs = 0;
      cancelAnim();
      currentSide = computeFacingSide(ctrlCellEl, subjectCellEl, currentSide || defaultSide);
      if (trackEl && trackEl.dataset.side !== currentSide) {
        trackEl.dataset.side = currentSide;
      }
      applyRestingTransform(currentSide);
      renderedSide = currentSide;
      renderedSpan = 0;
    },
    syncSide() {
      mountOrSync(false);
    }
  };

  registeredDots.add(controller);
  return controller;
}

export function syncAllControllerTimerDots() {
  registeredDots.forEach((ctrl) => {
    try { ctrl.syncSide(); } catch (_) {}
  });
}
