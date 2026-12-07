// =============================================================================
// 📱 IPHONE-BATTERY.JS - Split-Height iPhone + iPad Battery Cell (2 Half-Cards = 1x1)
// Reads live battery % & charging state pushed by Apple Shortcuts ->
// GoDaddy /api/watch-status.php?apple=1 (with seamless ?phone=1 fallback).
// Uses Randy's exact 10° Tulsa temp-color bracket mapping:
//   0-5%   -> 100° (Red)        + critical deep-red bg & pulsating red stroke
//   5-10%  ->  90° (Tomato Red)
//   10-15% ->  80° (Orange)
//   15-20% ->  70° (Yellow-Gold)
//   20-95% ->  50° (Green)
//   95-100%->  60° (Yellow-Green)
// =============================================================================

import { tempToColor } from './tulsa-temp.js';
import { formatSyncAgeLabel } from './watch-vitals.js';

const DEFAULT_APPLE_STATUS_URL = 'https://randymillerportfolio.com/api/watch-status.php?apple=1';
const CACHE_KEY_PHONE          = 'msd_iphone_battery_v1';
const CACHE_KEY_IPAD           = 'msd_ipad_battery_v1';

// Clean white energy spike / lightning bolt SVG (easily replaceable via MSD_IPHONE_CUSTOM_BOLT_SVG)
const DEFAULT_ENERGY_BOLT_SVG = `
  <svg class="msd-iphone-bolt-svg" viewBox="0 0 64 96" fill="currentColor" aria-hidden="true">
    <path d="M39.5 2L7 54h22.5L21 94l36-54H34.5L39.5 2z" />
  </svg>
`;

export function iphoneBatteryToTempColor(pct) {
  if (typeof pct !== 'number' || Number.isNaN(pct)) {
    return tempToColor(50) || 'hsl(120, 80%, 35%)';
  }
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  if (p <= 5)  return tempToColor(100) || 'hsl(0, 100%, 37%)';   // 0-5%   -> 100°
  if (p <= 10) return tempToColor(90)  || 'hsl(0, 90%, 55%)';    // 5-10%  -> 90°
  if (p <= 15) return tempToColor(80)  || 'hsl(30, 100%, 50%)';  // 10-15% -> 80°
  if (p <= 20) return tempToColor(70)  || 'hsl(45, 100%, 50%)';  // 15-20% -> 70°
  if (p < 95)  return tempToColor(50)  || 'hsl(120, 80%, 35%)';  // 20-95% -> 50°
  return tempToColor(60) || 'hsl(83, 90%, 43%)';                 // 95-100%-> 60°
}

function readCached(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.hasData) {
      const dev = String(parsed.device || '').toLowerCase();
      if (dev.includes('amazfit') || dev.includes('active max')) {
        localStorage.removeItem(key);
        return null;
      }
      return parsed;
    }
  } catch (_) {}
  return null;
}

function writeCached(key, data) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ ...data, clientSavedMs: Date.now() })
    );
  } catch (_) {}
}

export function initIphoneBatteryModule({
  enabled = true,
  statusUrl = DEFAULT_APPLE_STATUS_URL,
  refreshIntervalMs = 10000,
  criticalThreshold = 5,
  customBoltSvgUrl = '',
  testMode = false,
  testPayload = null
} = {}) {
  const cellEl        = document.getElementById('msdCellIphone');
  const phoneModuleEl = document.getElementById('msdModuleIphone');
  const phoneBodyEl   = document.getElementById('msdIphoneBody');
  const ipadModuleEl  = document.getElementById('msdModuleIpad');
  const ipadBodyEl    = document.getElementById('msdIpadBody');
  const titleEl       = document.getElementById('msdIphoneTitle');

  if (!cellEl || !phoneModuleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }
  cellEl.style.display = '';

  let latestPhone = null;
  let latestIpad  = null;

  function computeLiveAgeSec(snap) {
    if (!snap || !snap.hasData) return null;
    if (typeof snap.receivedAtSec === 'number' && snap.receivedAtSec > 0) {
      return Math.max(0, Math.floor(Date.now() / 1000) - snap.receivedAtSec);
    }
    if (typeof snap.ageSeconds === 'number') {
      const elapsed = snap.clientSavedMs
        ? Math.max(0, Math.floor((Date.now() - snap.clientSavedMs) / 1000))
        : 0;
      return snap.ageSeconds + elapsed;
    }
    return 0;
  }

  function refreshAgeTitle() {
    if (!titleEl) return;
    if (testMode) {
      titleEl.textContent = '5 MINS AGO';
      titleEl.classList.add('is-today');
      return;
    }
    const ages = [computeLiveAgeSec(latestPhone), computeLiveAgeSec(latestIpad)].filter(
      (a) => typeof a === 'number' && !Number.isNaN(a)
    );
    if (ages.length === 0) {
      titleEl.textContent = 'IPHONE · IPAD';
      titleEl.classList.remove('is-today');
      return;
    }
    const freshestAge = Math.min(...ages);
    const { text, isFresh } = formatSyncAgeLabel(freshestAge);
    titleEl.textContent = text;
    titleEl.classList.toggle('is-today', isFresh);
  }

  function renderHalfCard(moduleEl, bodyEl, label, snap) {
    if (!moduleEl || !bodyEl) return;

    const boltMarkup = customBoltSvgUrl
      ? `<img class="msd-iphone-bolt-img" src="${customBoltSvgUrl}" alt="" draggable="false">`
      : DEFAULT_ENERGY_BOLT_SVG;

    if (!snap || !snap.hasData || typeof snap.batteryPct !== 'number') {
      moduleEl.classList.add('is-waiting');
      moduleEl.classList.remove('is-loaded', 'is-charging', 'is-critical');
      bodyEl.innerHTML = `
        <div class="msd-wbar-item is-h is-bar-bat is-iphone-bat" title="${label}: awaiting first Shortcut sync">
          <div class="msd-wbar-track">
            <div class="msd-wbar-fill" style="width: 0%;"></div>
            <div class="msd-wbar-overlay">
              <span class="msd-wbar-label">${label}</span>
            </div>
            <div class="msd-iphone-bolt-wrap" aria-hidden="true">${boltMarkup}</div>
          </div>
          <span class="msd-wbar-pct is-empty">--</span>
        </div>
      `;
      return;
    }

    const pct = Math.max(0, Math.min(100, Math.round(snap.batteryPct)));
    const barColor = iphoneBatteryToTempColor(pct);
    const isCharging = Boolean(snap.charging);

    moduleEl.classList.remove('is-waiting');
    moduleEl.classList.add('is-loaded');
    moduleEl.classList.toggle('is-charging', isCharging);
    moduleEl.classList.toggle('is-critical', pct <= criticalThreshold);
    moduleEl.style.setProperty('--msd-iphone-bat-color', barColor);

    bodyEl.innerHTML = `
      <div class="msd-wbar-item is-h is-bar-bat is-iphone-bat" title="${label} Battery: ${pct}%${isCharging ? ' (Charging)' : ''}">
        <div class="msd-wbar-track">
          <div class="msd-wbar-fill" style="width: ${pct}%; background: ${barColor};"></div>
          <div class="msd-wbar-overlay">
            <span class="msd-wbar-label">${label}</span>
          </div>
          <div class="msd-iphone-bolt-wrap" aria-hidden="true">${boltMarkup}</div>
        </div>
        <span class="msd-wbar-pct" style="color: ${barColor};">${pct}%</span>
      </div>
    `;
  }

  async function fetchLiveStatus() {
    if (testMode) {
      const nowSec = Math.floor(Date.now() / 1000);
      latestPhone = { hasData: true, batteryPct: 84, charging: true, receivedAtSec: nowSec, ...(testPayload?.phone || testPayload || {}) };
      latestIpad  = { hasData: true, batteryPct: 84, charging: true, receivedAtSec: nowSec, ...(testPayload?.ipad || {}) };
      renderHalfCard(phoneModuleEl, phoneBodyEl, 'IPHONE', latestPhone);
      renderHalfCard(ipadModuleEl, ipadBodyEl, 'IPAD', latestIpad);
      refreshAgeTitle();
      return;
    }

    try {
      const sep = statusUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${statusUrl}${sep}_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();

      // Combined ?apple=1 response ({ phone: {...}, ipad: {...} })
      if (json && (json.phone || json.ipad)) {
        if (json.phone && json.phone.hasData && typeof json.phone.batteryPct === 'number') {
          latestPhone = json.phone;
          writeCached(CACHE_KEY_PHONE, json.phone);
        }
        if (json.ipad && json.ipad.hasData && typeof json.ipad.batteryPct === 'number') {
          latestIpad = json.ipad;
          writeCached(CACHE_KEY_IPAD, json.ipad);
        }
        renderHalfCard(phoneModuleEl, phoneBodyEl, 'IPHONE', latestPhone || json.phone);
        renderHalfCard(ipadModuleEl, ipadBodyEl, 'IPAD', latestIpad || json.ipad);
        refreshAgeTitle();
        return;
      }

      // Backwards-compatible fallback if older ?phone=1 response arrives
      // (Reject Amazfit Watch payloads if GoDaddy still has pre-1.3 watch-status.php)
      const fallbackDevice = String(json?.device || '').toLowerCase();
      const isWatchPayload = fallbackDevice.includes('amazfit') || fallbackDevice.includes('active max');
      if (json && json.hasData && typeof json.batteryPct === 'number' && !isWatchPayload) {
        latestPhone = json;
        writeCached(CACHE_KEY_PHONE, json);
        renderHalfCard(phoneModuleEl, phoneBodyEl, 'IPHONE', latestPhone);
        renderHalfCard(ipadModuleEl, ipadBodyEl, 'IPAD', latestIpad);
        refreshAgeTitle();
      }
    } catch (_) {
      // Keep cached readouts on transient network hiccup
    }
  }

  // Instant warm paint from localStorage cache
  if (!testMode) {
    latestPhone = readCached(CACHE_KEY_PHONE);
    latestIpad  = readCached(CACHE_KEY_IPAD);
    renderHalfCard(phoneModuleEl, phoneBodyEl, 'IPHONE', latestPhone);
    renderHalfCard(ipadModuleEl, ipadBodyEl, 'IPAD', latestIpad);
    refreshAgeTitle();
  }

  fetchLiveStatus();

  if (refreshIntervalMs > 0) {
    setInterval(fetchLiveStatus, refreshIntervalMs);
  }
  setInterval(refreshAgeTitle, 30000);

  phoneModuleEl.addEventListener('click', fetchLiveStatus);
  ipadModuleEl?.addEventListener('click', fetchLiveStatus);

  return { refresh: fetchLiveStatus };
}
