// =============================================================================
// 🎥 KEN-BURNS.JS - Shared "Movies app" Ken Burns sweep for MSD photo cells
// Ported from the Movies app (movies2.js triggerKenBurnsSweep):
//   - random destination zoom between minScale and maxScale (starts at minScale)
//   - pan distance is clamped by the zoom level so black edges can never show
//     (safePan = (scale - 1) * 50 - 4.5; the 4.5% reserve covers the corners of a 3-degree tilt)
//   - every sweep travels 40%..100% of the max safe pan, random direction on X and Y
//   - a small chance of a resolving camera tilt (peaks at 20% of the sweep)
//   - linear pan/zoom with ease-out, held at the final frame
// =============================================================================

const cfg = {
  minScale: 1.22,
  maxScale: 1.55,
  desiredPan: 22,
  tiltProbability: 0.15,
  maxTilt: 3.0
};

export function configureKenBurns(overrides = {}) {
  Object.keys(cfg).forEach((k) => {
    const v = Number(overrides[k]);
    if (Number.isFinite(v)) cfg[k] = v;
  });
}

export function startKenBurns(el, durationMs = 20000) {
  if (!el || typeof el.animate !== 'function') return;
  if (el._msdKenBurns) {
    try { el._msdKenBurns.cancel(); } catch (_) {}
  }

  const s = cfg.minScale + Math.random() * Math.max(0, cfg.maxScale - cfg.minScale);
  let safePan = (s - 1) * 50 - 4.5;
  if (safePan < 0) safePan = 0;
  const maxPan = Math.min(cfg.desiredPan, safePan);

  const signX = Math.random() < 0.5 ? -1 : 1;
  const signY = Math.random() < 0.5 ? -1 : 1;
  const px = signX * (0.4 + Math.random() * 0.6) * maxPan;
  const py = signY * (0.4 + Math.random() * 0.6) * maxPan;

  const start = `scale(${cfg.minScale}) translate(0%, 0%) rotate(0deg)`;
  const target = `scale(${s.toFixed(2)}) translate(${px.toFixed(2)}%, ${py.toFixed(2)}%) rotate(0deg)`;

  let keyframes;
  if (Math.random() < cfg.tiltProbability) {
    const tilt = cfg.maxTilt * (Math.random() > 0.5 ? 1 : -1);
    const mid =
      `scale(${((cfg.minScale + s) / 2).toFixed(2)}) ` +
      `translate(${(px / 2).toFixed(2)}%, ${(py / 2).toFixed(2)}%) rotate(${tilt.toFixed(2)}deg)`;
    keyframes = [{ transform: start }, { transform: mid, offset: 0.2 }, { transform: target }];
  } else {
    keyframes = [{ transform: start }, { transform: target }];
  }

  el._msdKenBurns = el.animate(keyframes, { duration: durationMs, easing: 'ease-out', fill: 'forwards' });
}
