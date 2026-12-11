// =============================================================================
// 🎥 KEN-BURNS.JS - Shared "Movies app" Ken Burns sweep for MSD photo cells
// Ported from the Movies app (movies2.js triggerKenBurnsSweep):
//   - random destination zoom between minScale and maxScale (starts at minScale)
//   - pan distance is clamped by the zoom level so black edges can never show
//     (safePan = (scale - 1) * 50 - 4.5; the 4.5% reserve covers the corners of a 3-degree tilt)
//   - every sweep travels 40%..100% of the max safe pan, random direction on X and Y
//   - a small chance of a resolving camera tilt (peaks at 20% of the sweep)
//   - linear pan/zoom with ease-out; when a sweep ends a NEW sweep continues from where it stopped,
//     so the photo keeps moving for as long as it is on screen (Movies re-triggers the same way)
// =============================================================================

const cfg = {
  minScale: 1.22,
  maxScale: 1.55,
  desiredPan: 22,
  tiltProbability: 0.15,
  maxTilt: 3.0,
  durationMs: 25000
};

export function configureKenBurns(overrides = {}) {
  Object.keys(cfg).forEach((k) => {
    const v = Number(overrides[k]);
    if (Number.isFinite(v)) cfg[k] = v;
  });
}

const fmt = (st, tilt = 0) =>
  `scale(${st.s.toFixed(2)}) translate(${st.px.toFixed(2)}%, ${st.py.toFixed(2)}%) rotate(${tilt.toFixed(2)}deg)`;

// Start (or restart) endless chained Ken Burns sweeps on an element.
export function startKenBurns(el) {
  if (!el || typeof el.animate !== 'function') return;
  el._msdKbToken = (el._msdKbToken || 0) + 1;
  const token = el._msdKbToken;
  if (el._msdKenBurns) {
    try { el._msdKenBurns.cancel(); } catch (_) {}
    el._msdKenBurns = null;
  }

  let prev = { s: cfg.minScale, px: 0, py: 0 };

  const sweep = () => {
    if (el._msdKbToken !== token || !el.isConnected) return;

    const s = cfg.minScale + Math.random() * Math.max(0, cfg.maxScale - cfg.minScale);
    let safePan = (s - 1) * 50 - 4.5;
    if (safePan < 0) safePan = 0;
    const maxPan = Math.min(cfg.desiredPan, safePan);
    const px = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6) * maxPan;
    const py = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6) * maxPan;
    const next = { s, px, py };

    let keyframes;
    if (Math.random() < cfg.tiltProbability) {
      const tilt = cfg.maxTilt * (Math.random() > 0.5 ? 1 : -1);
      const mid = { s: (prev.s + s) / 2, px: (prev.px + px) / 2, py: (prev.py + py) / 2 };
      keyframes = [{ transform: fmt(prev) }, { transform: fmt(mid, tilt), offset: 0.2 }, { transform: fmt(next) }];
    } else {
      keyframes = [{ transform: fmt(prev) }, { transform: fmt(next) }];
    }

    const old = el._msdKenBurns;
    const anim = el.animate(keyframes, { duration: cfg.durationMs, easing: 'ease-out', fill: 'forwards' });
    el._msdKenBurns = anim;
    if (old) {
      try { old.cancel(); } catch (_) {}
    }
    prev = next;
    anim.finished.then(sweep).catch(() => {});
  };

  sweep();
}
