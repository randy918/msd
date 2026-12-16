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

function getFreezingRainState(desc, weatherId) {
  const d = String(desc || '').toLowerCase().trim();
  const id = typeof weatherId === 'number' ? weatherId : Number(weatherId) || null;
  const isFreezingId = id === 511;
  const isFreezingDesc =
    d.includes('freezing rain') ||
    d.includes('freezing drizzle') ||
    d.includes('freezing') ||
    d.includes('ice storm') ||
    d.includes('glaze');
  if (!isFreezingId && !isFreezingDesc) return null;

  let intensity = 'medium';
  if (d.includes('light') || d.includes('drizzle')) {
    intensity = 'light';
  } else if (d.includes('heavy') || d.includes('extreme') || d.includes('ice storm')) {
    intensity = 'heavy';
  }
  return { intensity, key: `freezing:${intensity}` };
}

function getRainAndSnowState(desc, weatherId) {
  const d = String(desc || '').toLowerCase().trim();
  const id = typeof weatherId === 'number' ? weatherId : Number(weatherId) || null;
  const isMixId = id === 615 || id === 616;
  const hasRain = d.includes('rain') || d.includes('drizzle') || d.includes('sprinkle');
  const hasSnow = d.includes('snow') || d.includes('sleet') || d.includes('flurr');
  const isMixDesc = (hasRain && hasSnow) || d.includes('wintry mix');
  if (!isMixId && !isMixDesc) return null;

  let intensity = 'medium';
  if (id === 615 || d.includes('light') || d.includes('drizzle') || d.includes('flurr')) {
    intensity = 'light';
  } else if (d.includes('heavy') || d.includes('extreme')) {
    intensity = 'heavy';
  }
  return { intensity, key: `mix:${intensity}` };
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
    id === 302 || id === 312 || id === 314 || id === 502 || id === 503 || id === 504 || id === 522 || id === 202 || id === 232 ||
    d.includes('heavy') || d.includes('extreme')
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
    const freezingState = getFreezingRainState(desc, weatherId);
    const mixState = freezingState ? null : getRainAndSnowState(desc, weatherId);
    const snowState = (freezingState || mixState) ? null : getSnowState(desc, weatherId);
    const rainState = (freezingState || mixState || snowState) ? null : getRainState(desc, weatherId);
    const imgUrl = freezingState
      ? freezingState.key
      : mixState
        ? mixState.key
        : snowState
          ? snowState.key
          : rainState
            ? rainState.key
            : getConditionImageUrl(entry);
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
        freezingState,
        mixState,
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

// ─── Canvas Rain / Snow Animation Loop (Immune to prefers-reduced-motion) ────
const _activeCanvasControllers = new Set();
let _precipRafId = null;
let _precipLastTs = 0;

function _tickPrecipCanvases(ts) {
  if (_activeCanvasControllers.size === 0) {
    _precipRafId = null;
    _precipLastTs = 0;
    return;
  }
  const dt = _precipLastTs ? Math.min(0.05, (ts - _precipLastTs) / 1000) : 0.016;
  _precipLastTs = ts;

  for (const ctrl of Array.from(_activeCanvasControllers)) {
    if (!ctrl.canvas.isConnected) {
      _activeCanvasControllers.delete(ctrl);
      continue;
    }
    ctrl.stepAndDraw(dt);
  }
  _precipRafId = requestAnimationFrame(_tickPrecipCanvases);
}

function _ensurePrecipLoop() {
  if (!_precipRafId && _activeCanvasControllers.size > 0) {
    _precipRafId = requestAnimationFrame(_tickPrecipCanvases);
  }
}

export function mountPrecipCanvas(el, kind, intensity = 'medium', { span = 1, isHourly = false } = {}) {
  if (!el || (kind !== 'snow' && kind !== 'rain' && kind !== 'mix' && kind !== 'freezing')) return;
  const key = `${kind}:${intensity}:${span}:${isHourly ? 'h' : 'd'}`;
  const existing = el.querySelector(':scope > .msd-depict-precip-canvas');
  if (existing && existing.dataset.precipKey === key) {
    return;
  }
  if (existing) {
    existing.remove();
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'msd-depict-precip-canvas';
  canvas.dataset.precipKey = key;
  el.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let snowParticles = [];
  let rainParticles = [];
  let splashes = [];
  let crackBranches = [];
  let crackCycleElapsed = 0;
  const CRACK_CYCLE_SEC = 6.5;

  // 3 distinct rain levels for instant at-a-glance recognition:
  //   light  -> 0°  straight down, gentle pace, sparse
  //   medium -> +12° right slant, steady pace, moderate density
  //   heavy  -> +24° right slant, fast wind-driven sheets, dense
  const level = intensity === 'extreme' ? 'heavy' : intensity;
  const rainTiltDeg = level === 'heavy' ? 24 : level === 'medium' ? 12 : 0;
  const rainSlope   = Math.tan((rainTiltDeg * Math.PI) / 180);

  function makeSnowParticle(randomY) {
    return {
      x: Math.random(),
      y: randomY ? Math.random() : -0.05 - Math.random() * 0.15,
      r: (isHourly ? 0.85 : 1.1) + Math.random() * (isHourly ? 0.9 : 1.8),
      vy: 0.11 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.04,
      phase: Math.random() * Math.PI * 2,
      wobble: 0.012 + Math.random() * 0.02,
      alpha: 0.55 + Math.random() * 0.42
    };
  }

  function makeRainParticle(randomY) {
    const speedScale = level === 'heavy' ? 1.42 : level === 'medium' ? 1.05 : 0.78;
    const lenBase    = level === 'heavy' ? (isHourly ? 0.22 : 0.125) : level === 'medium' ? (isHourly ? 0.17 : 0.095) : (isHourly ? 0.13 : 0.072);
    const alphaBase  = level === 'heavy' ? 0.73 : level === 'medium' ? 0.68 : 0.62;
    return {
      x: Math.random() * (1 + rainSlope * 0.4) - rainSlope * 0.35,
      y: randomY ? Math.random() : -0.1 - Math.random() * 0.25,
      len: lenBase + Math.random() * (isHourly ? 0.06 : 0.045),
      vy: (0.95 + Math.random() * 0.45) * speedScale,
      alpha: alphaBase + Math.random() * 0.24
    };
  }

  function buildCrackNetwork() {
    crackBranches = [];
    const centerCountBase = level === 'heavy' ? 4 : level === 'medium' ? 3 : 2;
    const centerCount = Math.max(2, Math.round(centerCountBase * Math.max(1, span * 0.75)));
    for (let c = 0; c < centerCount; c++) {
      const cx = 0.12 + Math.random() * 0.76;
      const cy = 0.14 + Math.random() * 0.72;
      const centerStart = (c / centerCount) * 0.45 + Math.random() * 0.08;
      const armCount = (level === 'heavy' ? 5 : level === 'medium' ? 4 : 3);
      const baseRot = Math.random() * Math.PI * 2;
      for (let a = 0; a < armCount; a++) {
        let angle = baseRot + (a / armCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        let px = cx;
        let py = cy;
        const segCount = isHourly ? 4 : 6;
        const pts = [{ x: px, y: py }];
        for (let s = 0; s < segCount; s++) {
          angle += (Math.random() - 0.5) * 0.75;
          const step = (isHourly ? 0.11 : 0.085) * (0.7 + Math.random() * 0.6);
          px = Math.max(-0.05, Math.min(1.05, px + Math.cos(angle) * step));
          py = Math.max(-0.05, Math.min(1.05, py + Math.sin(angle) * step));
          pts.push({ x: px, y: py });

          // Fork a secondary hairline crack mid-arm
          if (s >= 1 && s < segCount - 1 && Math.random() < (level === 'heavy' ? 0.65 : 0.45)) {
            let bAngle = angle + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55);
            let bx = px;
            let by = py;
            const bPts = [{ x: bx, y: by }];
            const bSegs = isHourly ? 2 : 3;
            for (let bs = 0; bs < bSegs; bs++) {
              bAngle += (Math.random() - 0.5) * 0.6;
              const bStep = (isHourly ? 0.075 : 0.06) * (0.7 + Math.random() * 0.5);
              bx = Math.max(-0.05, Math.min(1.05, bx + Math.cos(bAngle) * bStep));
              by = Math.max(-0.05, Math.min(1.05, by + Math.sin(bAngle) * bStep));
              bPts.push({ x: bx, y: by });
            }
            crackBranches.push({
              pts: bPts,
              revealAt: Math.min(0.76, centerStart + (s / segCount) * 0.25 + 0.05),
              width: isHourly ? 0.75 : 0.95,
              alpha: 0.62 + Math.random() * 0.25
            });
          }
        }
        crackBranches.push({
          pts,
          revealAt: Math.min(0.72, centerStart + Math.random() * 0.12),
          width: isHourly ? 1.15 : 1.45,
          alpha: 0.84 + Math.random() * 0.16
        });
      }
    }
  }

  if (kind === 'snow' || kind === 'mix') {
    const snowBase = level === 'heavy' ? 28 : level === 'medium' ? 18 : 11;
    const snowScale = kind === 'mix' ? 0.65 : 1;
    const snowCount = Math.max(4, Math.round(snowBase * snowScale * span * (isHourly ? 0.55 : 1)));
    for (let i = 0; i < snowCount; i++) {
      snowParticles.push(makeSnowParticle(true));
    }
  }
  if (kind === 'rain' || kind === 'mix') {
    const rainBase = level === 'heavy' ? 20 : level === 'medium' ? 11 : 6;
    const rainScale = kind === 'mix' ? 0.65 : 1;
    const rainCount = Math.max(3, Math.round(rainBase * rainScale * span * (isHourly ? 0.55 : 1)));
    for (let i = 0; i < rainCount; i++) {
      rainParticles.push(makeRainParticle(true));
    }
  }
  if (kind === 'freezing') {
    buildCrackNetwork();
  }

  function resize() {
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height) return;
    width = w;
    height = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
  }

  function drawSnowBank() {
    const baseH = Math.max(2, height * 0.04);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    const bumps = Math.max(6, Math.round(width / 12));
    for (let i = 0; i <= bumps; i++) {
      const px = (i / bumps) * width;
      const py = height - baseH - Math.abs(Math.sin(i * 1.7 + span)) * baseH * 1.15;
      if (i === 0) ctx.lineTo(px, py);
      else {
        const prevX = ((i - 0.5) / bumps) * width;
        const midY = py - baseH * 0.35;
        ctx.quadraticCurveTo(prevX, midY, px, py);
      }
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function stepAndDrawSnow(dt) {
    for (const p of snowParticles) {
      p.phase += dt * 1.8;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(p.phase) * p.wobble) * dt;
      if (p.x < -0.04) p.x = 1.04;
      if (p.x > 1.04) p.x = -0.04;
      if (p.y > 1.02) {
        Object.assign(p, makeSnowParticle(false));
      }
      const px = p.x * width;
      const py = p.y * height;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha.toFixed(2)})`;
      ctx.fill();
    }
    drawSnowBank();
  }

  function stepAndDrawRain(dt) {
    ctx.lineWidth = level === 'heavy'
      ? (isHourly ? 1.30 : 1.82)
      : level === 'medium'
        ? (isHourly ? 1.20 : 1.62)
        : (isHourly ? 1.0 : 1.35);
    ctx.lineCap = 'round';
    const aspect = height / Math.max(1, width);
    for (const p of rainParticles) {
      const dyFrac = p.vy * dt;
      p.y += dyFrac;
      p.x += rainSlope * dyFrac * aspect;
      if (p.y > 1.05 || p.x > 1.15) {
        if (p.y > 1.05 && p.x >= 0 && p.x <= 1) {
          splashes.push({ x: p.x, life: 0, maxLife: 0.28 + Math.random() * 0.16 });
        }
        Object.assign(p, makeRainParticle(false));
      }
      const x1 = p.x * width;
      const y1 = p.y * height;
      const dyPx = p.len * height;
      const x2 = x1 - dyPx * rainSlope;
      const y2 = y1 - dyPx;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgba(0, 152, 255, ${p.alpha.toFixed(2)})`;
      ctx.stroke();
    }

    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        splashes.splice(i, 1);
        continue;
      }
      const t = s.life / s.maxLife;
      const rx = (2 + t * 5.5) * (isHourly ? 0.5 : 1);
      const ry = rx * 0.32;
      ctx.beginPath();
      ctx.ellipse(s.x * width, height - 1.5, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(40, 175, 255, ${((intensity === 'light' ? 0.55 : 0.42) * (1 - t)).toFixed(2)})`;
      ctx.stroke();
    }
  }

  function stepAndDrawFreezingCracks(dt) {
    crackCycleElapsed += dt;
    if (crackCycleElapsed >= CRACK_CYCLE_SEC) {
      crackCycleElapsed = 0;
      buildCrackNetwork();
    }
    const cycle = crackCycleElapsed / CRACK_CYCLE_SEC;
    // Hold peak cracked state 0.80..0.90, then fade cleanly 0.90..1.00
    const fadeOut = cycle > 0.90 ? Math.max(0, 1 - (cycle - 0.90) / 0.10) : 1;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const branch of crackBranches) {
      const localProgress = Math.max(0, Math.min(1, (cycle - branch.revealAt) / 0.18));
      if (localProgress <= 0) continue;

      const totalSegs = branch.pts.length - 1;
      const drawnSegs = localProgress * totalSegs;
      const fullSegs = Math.floor(drawnSegs);
      const partial = drawnSegs - fullSegs;

      ctx.beginPath();
      ctx.moveTo(branch.pts[0].x * width, branch.pts[0].y * height);
      for (let i = 1; i <= fullSegs; i++) {
        ctx.lineTo(branch.pts[i].x * width, branch.pts[i].y * height);
      }
      let tipX = branch.pts[fullSegs].x * width;
      let tipY = branch.pts[fullSegs].y * height;
      if (fullSegs < totalSegs && partial > 0) {
        const a = branch.pts[fullSegs];
        const b = branch.pts[fullSegs + 1];
        tipX = (a.x + (b.x - a.x) * partial) * width;
        tipY = (a.y + (b.y - a.y) * partial) * height;
        ctx.lineTo(tipX, tipY);
      }

      const alpha = branch.alpha * fadeOut;
      ctx.lineWidth = branch.width;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.stroke();

      // Subtle bright fracture tip while actively growing
      if (localProgress < 0.98 && fadeOut > 0.2) {
        ctx.beginPath();
        ctx.arc(tipX, tipY, branch.width * 1.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 220, 255, ${(0.75 * fadeOut).toFixed(2)})`;
        ctx.fill();
      }
    }
  }

  function stepAndDraw(dt) {
    if (width <= 0 || height <= 0) resize();
    if (width <= 0 || height <= 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (kind === 'snow') {
      stepAndDrawSnow(dt);
    } else if (kind === 'rain') {
      stepAndDrawRain(dt);
    } else if (kind === 'mix') {
      stepAndDrawRain(dt);
      stepAndDrawSnow(dt);
    } else if (kind === 'freezing') {
      stepAndDrawFreezingCracks(dt);
    }
  }

  requestAnimationFrame(resize);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(el);

  _activeCanvasControllers.add({ canvas, stepAndDraw, ro });
  _ensurePrecipLoop();
}

function applyPrecipitationOverlay(el, kind, intensity, span, isHourly) {
  // Match Weather App: NO scrolling photo behind animated snow/rain/mix/freezing cells
  el.style.backgroundImage = 'none';
  el.style.animation = 'none';
  el.style.removeProperty('animation-delay');
  const cls = kind === 'snow'
    ? 'is-snow-cell'
    : kind === 'mix'
      ? 'is-mix-cell'
      : kind === 'freezing'
        ? 'is-freezing-cell'
        : 'is-rain-cell';
  el.classList.add(cls);
  el.classList.add(`is-intensity-${intensity}`);
  mountPrecipCanvas(el, kind, intensity, { span, isHourly });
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

// ─── Weather Condition Tooltip (Exact Weather App Look) ─────────────────────
let _tooltipTimer = null;
let _lastTooltipTouchTime = 0;

function getTooltipEl() {
  let el = document.getElementById('msdDepictTooltip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'msdDepictTooltip';
    el.className = 'msd-depict-tooltip';
    el.setAttribute('role', 'tooltip');
    document.body.appendChild(el);
  }
  return el;
}

function hideConditionTooltip() {
  if (_tooltipTimer) {
    clearTimeout(_tooltipTimer);
    _tooltipTimer = null;
  }
  const el = document.getElementById('msdDepictTooltip');
  if (el) el.classList.remove('visible');
}

function showConditionTooltip(targetEl, text, autoHideMs = 3000) {
  if (!targetEl || !text) return;
  const tip = getTooltipEl();
  tip.textContent = text;
  tip.style.left = '0px';
  tip.style.top = '0px';
  tip.classList.add('visible');

  if (_tooltipTimer) {
    clearTimeout(_tooltipTimer);
    _tooltipTimer = null;
  }

  const rect = targetEl.getBoundingClientRect();
  const tipW = tip.offsetWidth || 100;
  const tipH = tip.offsetHeight || 30;
  const halfW = tipW / 2;
  const margin = 8;
  let targetX = rect.left + rect.width / 2;

  if (targetX - halfW < margin) {
    targetX = margin + halfW;
  } else if (targetX + halfW > window.innerWidth - margin) {
    targetX = window.innerWidth - margin - halfW;
  }
  tip.style.left = `${targetX}px`;

  if (rect.top - tipH < 10) {
    tip.style.top = `${rect.bottom}px`;
    tip.classList.add('tooltip-below');
  } else {
    tip.style.top = `${rect.top}px`;
    tip.classList.remove('tooltip-below');
  }

  if (autoHideMs > 0) {
    _tooltipTimer = setTimeout(hideConditionTooltip, autoHideMs);
  }
}

function attachConditionTooltipEvents(el, formattedDesc) {
  if (!el || !formattedDesc) return;
  el.dataset.weatherDesc = formattedDesc;
  el.style.cursor = 'pointer';
  el.addEventListener('touchstart', () => {
    _lastTooltipTouchTime = Date.now();
    showConditionTooltip(el, formattedDesc, 3000);
  }, { passive: true });
  el.addEventListener('mouseenter', () => {
    if (Date.now() - _lastTooltipTouchTime < 1000) return;
    showConditionTooltip(el, formattedDesc, 0);
  });
  el.addEventListener('mouseleave', () => {
    if (Date.now() - _lastTooltipTouchTime < 1000) return;
    hideConditionTooltip();
  });
  el.addEventListener('click', (e) => {
    if (Date.now() - _lastTooltipTouchTime < 800) {
      e.stopPropagation();
      return;
    }
    showConditionTooltip(el, formattedDesc, 3000);
    e.stopPropagation();
  });
}

// ─── Module Controller ───────────────────────────────────────────────────────

export function initWeatherDepictionsModule({ rootEl } = {}) {
  if (!rootEl) return null;

  // Prevent browser from restoring old scroll position a second after refresh
  if (typeof window !== 'undefined' && window.history && 'scrollRestoration' in window.history) {
    try {
      window.history.scrollRestoration = 'manual';
    } catch {
      // Ignore if restricted
    }
  }

  const SCROLL_STORE_KEY = 'msd_last_scroll_y';
  let userHasScrolledManually = false;
  let defaultScrollApplied    = false;
  let lastData                = null;
  let isApplyingAutoScroll    = false;
  let autoScrollTimer         = null;

  // Read saved scroll position from the previous view (captured before any auto-scroll)
  let initialSavedScrollY = null;
  try {
    const raw = sessionStorage.getItem(SCROLL_STORE_KEY);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      if (Number.isFinite(parsed) && parsed >= 0) {
        initialSavedScrollY = parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }

  function saveCurrentScrollY() {
    if (isApplyingAutoScroll || !defaultScrollApplied) return;
    try {
      sessionStorage.setItem(SCROLL_STORE_KEY, String(Math.round(window.scrollY || 0)));
    } catch {
      // Ignore storage errors
    }
  }

  // Build skeleton structure once
  rootEl.innerHTML = `
    <div class="msd-depict-demo-toggle" id="msdDepictDemoToggle" role="group" aria-label="Precipitation animation preview">
      <button type="button" class="msd-depict-demo-btn is-active" data-demo-mode="live">LIVE</button>
      <button type="button" class="msd-depict-demo-btn" data-demo-mode="mix">RAIN &amp; SNOW</button>
      <button type="button" class="msd-depict-demo-btn" data-demo-mode="freezing">FREEZING RAIN</button>
    </div>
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
      <div class="msd-depict-hourly-temp-labels" id="msdDepictHourlyTempLabels" hidden></div>
    </div>
  `;

  const dailyImagesEl     = rootEl.querySelector('#msdDepictDailyImages');
  const dailyGradientsEl  = rootEl.querySelector('#msdDepictDailyGradients');
  const dailyLabelsEl     = rootEl.querySelector('#msdDepictDailyLabels');
  const hourlyImagesEl    = rootEl.querySelector('#msdDepictHourlyImages');
  const hourlyGradientsEl = rootEl.querySelector('#msdDepictHourlyGradients');
  const hourlyLabelsEl     = rootEl.querySelector('#msdDepictHourlyLabels');
  const hourlyTempLabelsEl = rootEl.querySelector('#msdDepictHourlyTempLabels');
  const demoToggleEl       = rootEl.querySelector('#msdDepictDemoToggle');
  let activeDemoMode       = 'live'; // 'live' | 'mix' | 'freezing'

  function applyGroupVisual(cell, group, isHourly) {
    if (group.freezingState) {
      applyPrecipitationOverlay(cell, 'freezing', group.freezingState.intensity, group.span, isHourly);
    } else if (group.mixState) {
      applyPrecipitationOverlay(cell, 'mix', group.mixState.intensity, group.span, isHourly);
    } else if (group.snowState) {
      applyPrecipitationOverlay(cell, 'snow', group.snowState.intensity, group.span, isHourly);
    } else if (group.rainState) {
      applyPrecipitationOverlay(cell, 'rain', group.rainState.intensity, group.span, isHourly);
    } else {
      applyScrollingImage(cell, group.imgUrl);
    }
  }

  function buildDemoEntries(entries, mode, perLevelCount = 1) {
    if (mode !== 'mix' && mode !== 'freezing') return entries;
    const specs = mode === 'mix'
      ? [
          { id: 615, description: 'light rain and snow' },
          { id: 616, description: 'rain and snow' },
          { id: 616, description: 'heavy rain and snow' }
        ]
      : [
          { id: 511, description: 'light freezing rain' },
          { id: 511, description: 'freezing rain' },
          { id: 511, description: 'heavy freezing rain' }
        ];
    return entries.map((entry, idx) => {
      const tier = Math.floor(idx / perLevelCount);
      if (tier >= specs.length) return entry;
      return { ...entry, weather: [specs[tier]] };
    });
  }

  function setDemoMode(mode) {
    activeDemoMode = (mode === 'mix' || mode === 'freezing') ? mode : 'live';
    if (demoToggleEl) {
      demoToggleEl.querySelectorAll('.msd-depict-demo-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.demoMode === activeDemoMode);
      });
    }
    if (lastData) {
      renderDaily(lastData.daily);
      renderHourly(lastData);
    }
  }

  if (demoToggleEl) {
    demoToggleEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.msd-depict-demo-btn');
      if (!btn) return;
      const mode = btn.dataset.demoMode || 'live';
      setDemoMode(mode === activeDemoMode && mode !== 'live' ? 'live' : mode);
    });
  }

  function getOffCameraScrollTop() {
    if (rootEl.hidden || rootEl.offsetHeight <= 0) return 0;
    return Math.round(rootEl.getBoundingClientRect().height);
  }

  function applyDefaultScrollPosition({ force = false } = {}) {
    if (userHasScrolledManually && !force) return;
    const minTop = getOffCameraScrollTop();
    if (minTop <= 0) return;

    // Remember previous scroll position, but clamp so none of the 8/24 rows are exposed
    const targetTop = (!force && initialSavedScrollY !== null)
      ? Math.max(minTop, Math.round(initialSavedScrollY))
      : minTop;

    isApplyingAutoScroll = true;
    clearTimeout(autoScrollTimer);
    window.scrollTo({ top: targetTop, left: 0, behavior: 'instant' });
    defaultScrollApplied = true;
    autoScrollTimer = setTimeout(() => {
      isApplyingAutoScroll = false;
    }, 120);
  }

  let snapTimer               = null;
  let isSnapScrolling         = false;
  let snapRafId               = null;
  let lastScrollY             = window.scrollY || 0;
  let lastScrollDir           = 0; // 1 = down, -1 = up

  function cancelSnapGlide() {
    clearTimeout(snapTimer);
    if (snapRafId !== null) {
      cancelAnimationFrame(snapRafId);
      snapRafId = null;
    }
    isSnapScrolling = false;
  }

  function animateScrollTo(targetY, durationMs = 460) {
    cancelSnapGlide();
    const startY = window.scrollY || 0;
    const deltaY = targetY - startY;
    if (Math.abs(deltaY) <= 1) return;

    isSnapScrolling = true;
    const startTs = performance.now();

    function step(now) {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out quint/cubic hybrid — silky glide, zero sudden snap
      const eased = 1 - Math.pow(1 - t, 3);
      const nextY = startY + deltaY * eased;
      window.scrollTo({ top: nextY, left: 0, behavior: 'instant' });
      lastScrollY = nextY;

      if (t < 1 && isSnapScrolling) {
        snapRafId = requestAnimationFrame(step);
      } else {
        snapRafId = null;
        isSnapScrolling = false;
        saveCurrentScrollY();
      }
    }
    snapRafId = requestAnimationFrame(step);
  }

  function scheduleSnapGlide() {
    clearTimeout(snapTimer);
    if (isApplyingAutoScroll || isSnapScrolling || !defaultScrollApplied) return;
    const minTop = getOffCameraScrollTop();
    if (minTop <= 0) return;

    snapTimer = setTimeout(() => {
      if (isApplyingAutoScroll || isSnapScrolling) return;
      const y = window.scrollY || 0;
      const distToMin = Math.abs(y - minTop);
      if (distToMin <= 2) return;

      let target = null;
      if (y > 0 && y < minTop) {
        if (lastScrollDir > 0 && y >= minTop * 0.12) {
          target = minTop;
        } else if (lastScrollDir < 0 && y <= minTop * 0.88) {
          target = 0;
        } else {
          target = y >= minTop * 0.45 ? minTop : 0;
        }
      } else if (y > minTop && y <= minTop + Math.min(80, minTop * 0.35) && lastScrollDir < 0) {
        target = minTop;
      }

      if (target !== null && Math.abs(y - target) > 2) {
        const distRatio = Math.min(1, Math.abs(y - target) / Math.max(1, minTop));
        const duration = Math.round(280 + distRatio * 240);
        animateScrollTo(target, duration);
      }
    }, 180);
  }

  window.addEventListener('scroll', () => {
    const currY = window.scrollY || 0;
    if (currY !== lastScrollY) {
      lastScrollDir = currY > lastScrollY ? 1 : -1;
      lastScrollY = currY;
    }
    if (Date.now() - _lastTooltipTouchTime >= 150) {
      hideConditionTooltip();
    }
    if (isApplyingAutoScroll || !defaultScrollApplied) return;
    saveCurrentScrollY();
    if (!isSnapScrolling) {
      scheduleSnapGlide();
    }
  }, { passive: true });
  document.addEventListener('touchstart', (e) => {
    if (!e.target.closest('.msd-depict-daily-cell') && !e.target.closest('.msd-depict-hourly-cell')) {
      hideConditionTooltip();
    }
  }, { passive: true });
  window.addEventListener('pagehide', saveCurrentScrollY);
  window.addEventListener('beforeunload', saveCurrentScrollY);

  const markManualScroll = () => {
    userHasScrolledManually = true;
    cancelSnapGlide();
  };
  window.addEventListener('wheel', markManualScroll, { passive: true });
  window.addEventListener('touchstart', markManualScroll, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
      markManualScroll();
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    // Detect dragging the browser scrollbar itself
    if (e.clientX >= document.documentElement.clientWidth - 20) {
      markManualScroll();
    }
  }, { passive: true });

  window.addEventListener('load', () => {
    if (!userHasScrolledManually) {
      requestAnimationFrame(() => applyDefaultScrollPosition());
      setTimeout(() => applyDefaultScrollPosition(), 250);
    }
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted && !userHasScrolledManually) {
      requestAnimationFrame(() => applyDefaultScrollPosition());
    }
  });

  window.addEventListener('resize', () => {
    if (!userHasScrolledManually) {
      requestAnimationFrame(() => applyDefaultScrollPosition());
    }
  });

  function renderDaily(dailyList) {
    dailyImagesEl.innerHTML = '';
    dailyGradientsEl.innerHTML = '';
    dailyLabelsEl.innerHTML = '';

    const rawDays = (Array.isArray(dailyList) ? dailyList : []).slice(0, 8);
    if (rawDays.length === 0) return;
    const days = buildDemoEntries(rawDays, activeDemoMode, 1);

    const groups = groupAdjacentEntries(days);

    groups.forEach((group) => {
      const cell = document.createElement('div');
      cell.className = 'msd-depict-daily-cell';
      cell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const descTitle = formatConditionTitle(group.description);
      if (descTitle) attachConditionTooltipEvents(cell, descTitle);

      applyGroupVisual(cell, group, false);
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
    if (hourlyTempLabelsEl) {
      hourlyTempLabelsEl.innerHTML = '';
      hourlyTempLabelsEl.hidden = true;
    }

    const rawHours = getUpcomingHourly(oneCallData);
    if (rawHours.length === 0) return;
    const hours = buildDemoEntries(rawHours, activeDemoMode, 2);

    const groups = groupAdjacentEntries(hours);

    groups.forEach((group) => {
      const cell = document.createElement('div');
      cell.className = 'msd-depict-hourly-cell';
      cell.style.gridColumn = `${group.startIndex + 1} / span ${group.span}`;
      const descTitle = formatConditionTitle(group.description);
      if (descTitle) attachConditionTooltipEvents(cell, descTitle);

      applyGroupVisual(cell, group, true);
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

    const hasCurrentTemp = typeof oneCallData?.current?.temp === 'number' && !Number.isNaN(oneCallData.current.temp);
    const currentTempRounded = hasCurrentTemp ? Math.round(oneCallData.current.temp) : null;
    let prevBucket5 = currentTempRounded !== null ? Math.floor(currentTempRounded / 5) * 5 : null;
    let lastDisplayedTemp = null;
    let anyMilestone = false;
    const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    hours.forEach((h, idx) => {
      const lbl = document.createElement('div');
      const isNight = Boolean(h?.weather?.[0]?.icon && String(h.weather[0].icon).includes('n'));
      lbl.className = 'msd-depict-hourly-label' + (isNight ? ' is-night' : '');
      const dt = new Date((Number(h?.dt) || Date.now() / 1000) * 1000);
      const hr24 = dt.getHours();
      const hr12 = (hr24 % 12) || 12;
      lbl.textContent = String(hr12);
      hourlyLabelsEl.appendChild(lbl);

      if (hourlyTempLabelsEl) {
        const tLbl = document.createElement('div');
        tLbl.className = 'msd-depict-hourly-temp-label';
        const tempF = typeof h?.temp === 'number' && !Number.isNaN(h.temp) ? Math.round(h.temp) : null;
        let hasDegreeLabel = false;

        if (tempF !== null) {
          const bucket10 = Math.floor(tempF / 10) * 10;
          const bucket5 = Math.floor(tempF / 5) * 5;
          if (idx === 0) {
            const color = tempToColor(bucket10) || '#ffffff';
            tLbl.style.color = color;
            tLbl.innerHTML = `<span class="msd-depict-deg-ghost" aria-hidden="true">°</span>${bucket10}°`;
            lastDisplayedTemp = bucket10;
            anyMilestone = true;
            hasDegreeLabel = true;
          } else if (prevBucket5 !== null && bucket5 !== prevBucket5 && bucket5 !== lastDisplayedTemp) {
            const color = tempToColor(bucket5) || '#ffffff';
            tLbl.style.color = color;
            tLbl.innerHTML = `<span class="msd-depict-deg-ghost" aria-hidden="true">°</span>${bucket5}°`;
            lastDisplayedTemp = bucket5;
            anyMilestone = true;
            hasDegreeLabel = true;
          }
          prevBucket5 = bucket5;
        }

        if (!hasDegreeLabel && hr24 === 0) {
          tLbl.classList.add('is-midnight-day');
          tLbl.textContent = SHORT_DAYS[dt.getDay()] || '';
          anyMilestone = true;
        }

        hourlyTempLabelsEl.appendChild(tLbl);
      }
    });

    if (hourlyTempLabelsEl) {
      hourlyTempLabelsEl.hidden = !anyMilestone;
    }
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
      setTimeout(() => applyDefaultScrollPosition(), 350);
      setTimeout(() => applyDefaultScrollPosition(), 900);
    });
  }

  // Expose helper for quick manual testing/jumping
  window.msdScrollToDepictions = () => {
    userHasScrolledManually = true;
    animateScrollTo(0, 480);
  };
  window.msdScrollPastDepictions = () => {
    applyDefaultScrollPosition({ force: true });
  };
  window.msdDepictPrecipDemo = (mode = 'mix') => {
    setDemoMode(mode);
  };

  return {
    updateFromOneCall,
    applyDefaultScrollPosition,
    getOffCameraScrollTop,
    getLastData: () => lastData
  };
}
