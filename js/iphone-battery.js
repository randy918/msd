// =============================================================================
// 📱 IPHONE-BATTERY.JS - Dedicated iPhone Battery Cell ("iphone-battery")
// Reads live battery % pushed by Apple Shortcuts -> GoDaddy /api/watch-status.php?phone=1
// Uses Randy's exact 10° Tulsa temp-color bracket mapping:
//   0-5%   -> 100° (Red)
//   5-10%  ->  90° (Tomato Red)
//   10-15% ->  80° (Orange)
//   15-20% ->  70° (Yellow-Gold)
//   20-95% ->  50° (Green)
//   95-100%->  60° (Yellow-Green)
// =============================================================================

import { tempToColor } from './tulsa-temp.js';
import { formatSyncAgeLabel } from './watch-vitals.js';

const DEFAULT_PHONE_STATUS_URL = 'https://randymillerportfolio.com/api/watch-status.php?phone=1';
const CACHE_KEY                = 'msd_iphone_battery_v1';

// Clean white "typical" energy spike / lightning bolt SVG (easily replaceable later with custom SVG)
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

function readCachedPhone() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.hasData) return parsed;
  } catch (_) {}
  return null;
}

function writeCachedPhone(data) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...data, clientSavedMs: Date.now() })
    );
  } catch (_) {}
}

export function initIphoneBatteryModule({
  enabled = true,
  statusUrl = DEFAULT_PHONE_STATUS_URL,
  refreshIntervalMs = 60000,
  customBoltSvgUrl = '',
  testMode = false,
  testPayload = null
} = {}) {
  const cellEl   = document.getElementById('msdCellIphone');
  const moduleEl = document.getElementById('msdModuleIphone');
  const bodyEl   = document.getElementById('msdIphoneBody');
  const titleEl  = document.getElementById('msdIphoneTitle');

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  let latestSnapshot = null;

  function computeLiveAgeSec(snap) {
    if (!snap) return null;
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
    if (!latestSnapshot || !latestSnapshot.hasData) {
      titleEl.textContent = 'IPHONE';
      titleEl.classList.remove('is-today');
      return;
    }
    if (testMode) {
      titleEl.textContent = 'IPHONE · TEST';
      titleEl.classList.add('is-today');
      return;
    }
    const ageSec = computeLiveAgeSec(latestSnapshot);
    const { text, isFresh } = formatSyncAgeLabel(ageSec);
    titleEl.textContent = text;
    titleEl.classList.toggle('is-today', isFresh);
  }

  function renderSnapshot(snap) {
    if (!snap || !snap.hasData || typeof snap.batteryPct !== 'number') {
      moduleEl.classList.add('is-waiting');
      moduleEl.classList.remove('is-loaded', 'is-charging');
      if (bodyEl) {
        bodyEl.innerHTML = `<div class="msd-watch-waiting">AWAITING IPHONE</div>`;
      }
      refreshAgeTitle();
      return;
    }

    latestSnapshot = snap;
    const pct = Math.max(0, Math.min(100, Math.round(snap.batteryPct)));
    const barColor = iphoneBatteryToTempColor(pct);
    const isCharging = Boolean(snap.charging);

    moduleEl.classList.remove('is-waiting');
    moduleEl.classList.add('is-loaded');
    moduleEl.classList.toggle('is-charging', isCharging);
    moduleEl.style.setProperty('--msd-iphone-bat-color', barColor);

    const boltMarkup = customBoltSvgUrl
      ? `<img class="msd-iphone-bolt-img" src="${customBoltSvgUrl}" alt="" draggable="false">`
      : DEFAULT_ENERGY_BOLT_SVG;

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="msd-wbar-item is-h is-bar-bat is-iphone-bat" title="iPhone Battery: ${pct}%${isCharging ? ' (Charging)' : ''}">
          <div class="msd-wbar-track">
            <div class="msd-wbar-fill" style="width: ${pct}%; background: ${barColor};"></div>
            <div class="msd-wbar-overlay">
              <span class="msd-wbar-label">IPHONE</span>
            </div>
          </div>
          <span class="msd-wbar-pct" style="color: ${barColor};">${pct}%</span>
        </div>
        <div class="msd-iphone-bolt-wrap" aria-hidden="true">
          ${boltMarkup}
        </div>
      `;
    }

    refreshAgeTitle();
  }

  async function fetchLiveStatus() {
    if (testMode) {
      const sample = {
        hasData: true,
        batteryPct: 86,
        charging: true,
        receivedAtSec: Math.floor(Date.now() / 1000),
        ...(testPayload || {})
      };
      renderSnapshot(sample);
      return;
    }

    try {
      const sep = statusUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${statusUrl}${sep}_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.hasData && typeof json.batteryPct === 'number') {
        writeCachedPhone(json);
        renderSnapshot(json);
      } else if (!latestSnapshot) {
        renderSnapshot(json);
      }
    } catch (_) {
      // Keep cached readout on transient network hiccup
    }
  }

  // Instant warm paint from localStorage cache
  if (!testMode) {
    const cached = readCachedPhone();
    if (cached) renderSnapshot(cached);
  }

  fetchLiveStatus();

  if (refreshIntervalMs > 0) {
    setInterval(fetchLiveStatus, refreshIntervalMs);
  }
  setInterval(refreshAgeTitle, 30000);

  moduleEl.addEventListener('click', () => {
    fetchLiveStatus();
  });

  return { refresh: fetchLiveStatus };
}
