// =============================================================================
// ⌚ WATCH-VITALS.JS - Amazfit Active Max Live Storage, RAM & Battery Module
// Reads 5-min telemetry pushed by eco-sync -> GoDaddy /api/watch-status.php
// =============================================================================

import { tempToColor } from './tulsa-temp.js';

const DEFAULT_STATUS_URL = 'https://randymillerportfolio.com/api/watch-status.php';
const CACHE_KEY          = 'msd_active_max_vitals_v1';
const RING_CIRCUMFERENCE = 2 * Math.PI * 45; // r=45 in 100x100 viewBox -> 282.743

export function batteryPctToTempColor(pct) {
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

function cleanNumber(val, decimals = 1) {
  return Number(val.toFixed(decimals)).toString();
}

export function formatBytesSplit(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) {
    return null;
  }
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) {
    const num = gb >= 10 ? cleanNumber(gb, 1) : cleanNumber(gb, 2);
    return { value: num, unit: 'GB' };
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    const num = mb >= 10 ? String(Math.round(mb)) : cleanNumber(mb, 1);
    return { value: num, unit: 'MB' };
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return { value: String(kb), unit: 'KB' };
}

export function formatSyncAgeLabel(ageSeconds) {
  if (typeof ageSeconds !== 'number' || Number.isNaN(ageSeconds) || ageSeconds < 0) {
    return { text: 'ACTIVE MAX', isFresh: false };
  }
  if (ageSeconds < 90) {
    return { text: 'SYNCED JUST NOW', isFresh: true };
  }
  const mins = Math.round(ageSeconds / 60);
  if (mins < 60) {
    const unit = mins === 1 ? 'MIN' : 'MINS';
    return { text: `${mins} ${unit} AGO`, isFresh: mins <= 6 };
  }
  const hoursRaw = ageSeconds / 3600;
  if (hoursRaw < 24) {
    const hStr = hoursRaw >= 10 ? String(Math.round(hoursRaw)) : cleanNumber(hoursRaw, 1);
    const unit = hStr === '1' ? 'HOUR' : 'HOURS';
    return { text: `${hStr} ${unit} AGO`, isFresh: false };
  }
  const daysStr = cleanNumber(ageSeconds / 86400, 1);
  const unit = daysStr === '1' ? 'DAY' : 'DAYS';
  return { text: `${daysStr} ${unit} AGO`, isFresh: false };
}

function readCachedVitals() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.hasData) return parsed;
  } catch (_) {}
  return null;
}

function writeCachedVitals(data) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...data, clientSavedMs: Date.now() })
    );
  } catch (_) {}
}

export function initWatchVitalsModule({
  enabled = true,
  statusUrl = DEFAULT_STATUS_URL,
  refreshIntervalMs = 60000,
  barOrientation = 'h',
  barStyle = 'stacked',
  testMode = false,
  testPayload = null
} = {}) {
  const cellEl   = document.getElementById('msdCellWatch');
  const moduleEl = document.getElementById('msdModuleWatch');
  const barsEl   = document.getElementById('msdWatchBars');
  const titleEl  = document.getElementById('msdWatchTitle');

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }
  cellEl.style.display = '';

  const orientation = String(barOrientation || 'h').toLowerCase() === 'v' ? 'v' : 'h';
  if (barsEl) {
    barsEl.classList.toggle('is-bars-h', orientation === 'h');
    barsEl.classList.toggle('is-bars-v', orientation === 'v');
  }

  let latestSnapshot = null;

  function computeLiveAgeSec(snap) {
    if (!snap) return null;
    if (typeof snap.receivedAtSec === 'number' && snap.receivedAtSec > 0) {
      return Math.max(0, Math.floor(Date.now() / 1000) - snap.receivedAtSec);
    }
    if (typeof snap.ageSeconds === 'number') {
      const elapsedSinceSave = snap.clientSavedMs
        ? Math.max(0, Math.floor((Date.now() - snap.clientSavedMs) / 1000))
        : 0;
      return snap.ageSeconds + elapsedSinceSave;
    }
    return 0;
  }

  function compactBytes(bytes) {
    const sp = formatBytesSplit(bytes);
    if (!sp) return '';
    return `${sp.value}${sp.unit[0]}`;
  }

  function buildWatchBarsData(snap) {
    const batPct =
      typeof snap.batteryPct === 'number' && !Number.isNaN(snap.batteryPct)
        ? Math.max(0, Math.min(100, Math.round(snap.batteryPct)))
        : null;

    const total = typeof snap.storageTotalBytes === 'number' && snap.storageTotalBytes > 0 ? snap.storageTotalBytes : null;
    const free  = typeof snap.storageFreeBytes === 'number' && snap.storageFreeBytes >= 0 ? snap.storageFreeBytes : null;
    const wf    = typeof snap.watchfaceBytes === 'number' && snap.watchfaceBytes >= 0 ? snap.watchfaceBytes : null;
    const sysExplicit = typeof snap.systemBytes === 'number' && snap.systemBytes >= 0 ? snap.systemBytes : null;
    const apps  = typeof snap.appBytes === 'number' && snap.appBytes >= 0 ? snap.appBytes : 0;
    const music = typeof snap.musicBytes === 'number' && snap.musicBytes >= 0 ? snap.musicBytes : 0;

    const freePct = total && free !== null ? Math.max(0, Math.min(100, Math.round((free / total) * 100))) : null;
    const wfPctRaw = total && wf !== null ? (wf / total) * 100 : null;
    const wfPct = wfPctRaw !== null ? Math.max(0, Math.min(100, Math.round(wfPctRaw))) : null;

    let sysBytes = null;
    if (total && free !== null) {
      const usedExcludingWf = Math.max(0, total - free - (wf || 0));
      sysBytes = sysExplicit !== null ? Math.max(sysExplicit + apps + music, usedExcludingWf) : usedExcludingWf;
    } else if (sysExplicit !== null) {
      sysBytes = sysExplicit + apps + music;
    }
    const sysPct = total && sysBytes !== null ? Math.max(0, Math.min(100, Math.round((sysBytes / total) * 100))) : null;

    const rows = [
      {
        key: 'bat',
        labelH: 'WATCH',
        labelV: 'WATCH',
        pct: batPct !== null ? batPct : 0,
        fillPct: batPct !== null ? batPct : 0,
        valueText: batPct !== null ? `${batPct}%` : '--',
        tooltip: batPct !== null ? `Watch Battery: ${batPct}%` : 'Watch Battery'
      },
      {
        key: 'free',
        labelH: free !== null ? `FREE · ${compactBytes(free)}` : 'FREE',
        labelV: 'FREE',
        pct: freePct !== null ? freePct : 0,
        fillPct: freePct !== null ? freePct : 0,
        valueText: freePct !== null ? `${freePct}%` : '--',
        tooltip: free !== null && total ? `Free Storage: ${compactBytes(free)} of ${compactBytes(total)} (${freePct}%)` : 'Free Storage'
      },
      {
        key: 'faces',
        labelH: wf !== null ? `FACES · ${compactBytes(wf)}` : 'FACES',
        labelV: 'FACE',
        pct: wfPct !== null ? wfPct : 0,
        fillPct: wfPctRaw !== null && wf > 0 ? Math.max(4, Math.min(100, wfPctRaw)) : 0,
        valueText: wfPct !== null ? `${wfPct}%` : '--',
        tooltip: wf !== null && total ? `Watchfaces: ${compactBytes(wf)} (${wfPct}% of ${compactBytes(total)})` : 'Watchfaces'
      },
      {
        key: 'sys',
        labelH: sysBytes !== null ? `SYS · ${compactBytes(sysBytes)}` : 'SYSTEM',
        labelV: 'SYS',
        pct: sysPct !== null ? sysPct : 0,
        fillPct: sysPct !== null ? sysPct : 0,
        valueText: sysPct !== null ? `${sysPct}%` : '--',
        tooltip: sysBytes !== null && total ? `System, Maps & Apps: ${compactBytes(sysBytes)} (${sysPct}% of ${compactBytes(total)})` : 'System & Maps'
      }
    ];
    return rows;
  }

  function renderSnapshot(snap) {
    if (!snap || !snap.hasData) {
      moduleEl.classList.add('is-waiting');
      if (barsEl) {
        barsEl.innerHTML = `<div class="msd-watch-waiting">AWAITING SYNC</div>`;
      }
      if (titleEl) {
        titleEl.textContent = 'ACTIVE MAX';
        titleEl.classList.remove('is-today');
      }
      return;
    }

    latestSnapshot = snap;
    moduleEl.classList.remove('is-waiting');
    moduleEl.classList.add('is-loaded');

    const rows = buildWatchBarsData(snap);
    const useStacked = orientation === 'h' && String(barStyle || 'stacked').toLowerCase() === 'stacked';
    if (barsEl) {
      barsEl.classList.toggle('is-bars-stacked', useStacked);
      if (useStacked) {
        const bat   = rows.find((r) => r.key === 'bat');
        const free  = rows.find((r) => r.key === 'free');
        const faces = rows.find((r) => r.key === 'faces');
        const sys   = rows.find((r) => r.key === 'sys');

        const batPctVal = typeof snap.batteryPct === 'number' && !Number.isNaN(snap.batteryPct) ? Math.round(snap.batteryPct) : null;
        const batColor  = batteryPctToTempColor(batPctVal);

        const freePctVal = free && free.valueText !== '--' ? free.pct : null;
        const freeWarnCls =
          freePctVal !== null && freePctVal <= 8
            ? ' is-warn-red'
            : freePctVal !== null && freePctVal <= 15
              ? ' is-warn-yellow'
              : '';

        const freeBytesText =
          typeof snap.storageFreeBytes === 'number' && snap.storageFreeBytes >= 0
            ? `${compactBytes(snap.storageFreeBytes)} FREE`
            : free && free.valueText !== '--'
              ? `${free.valueText} FREE`
              : '-- FREE';

        const sysW   = sys ? Math.max(0, Math.min(100, sys.fillPct)) : 0;
        const facesW = faces ? Math.max(0, Math.min(100 - sysW, faces.fillPct)) : 0;

        barsEl.innerHTML = `
          <div class="msd-wbar-item is-h is-bar-bat" title="${bat ? bat.tooltip : 'Watch Battery'}">
            <div class="msd-wbar-track">
              <div class="msd-wbar-fill" style="width: ${bat ? bat.fillPct : 0}%; background: ${batColor};"></div>
              <div class="msd-wbar-overlay">
                <span class="msd-wbar-label">WATCH</span>
              </div>
            </div>
            <span class="msd-wbar-pct" style="color: ${batColor};">${bat ? bat.valueText : '--'}</span>
          </div>
          <div class="msd-wbar-storage">
            <div class="msd-wbar-storage-head">
              <span class="msd-wbar-storage-title">STORAGE</span>
              <span class="msd-wbar-storage-free${freeWarnCls}">${freeBytesText}</span>
            </div>
            <div class="msd-wbar-storage-track" title="Storage breakdown">
              <div class="msd-wbar-seg is-seg-sys" style="width: ${sysW}%;" title="${sys ? sys.tooltip : 'System'}"></div>
              <div class="msd-wbar-seg is-seg-faces" style="width: ${facesW}%;" title="${faces ? faces.tooltip : 'Watchfaces'}"></div>
            </div>
            <div class="msd-wbar-storage-legend">
              <span class="msd-wbar-leg-item" title="${sys ? sys.tooltip : 'System'}"><i class="msd-wbar-dot is-seg-sys"></i>SYS <b>${sys ? sys.valueText : '--'}</b></span>
              <span class="msd-wbar-leg-item" title="${faces ? faces.tooltip : 'Watchfaces'}"><i class="msd-wbar-dot is-seg-faces"></i>FACES <b>${faces ? faces.valueText : '--'}</b></span>
              <span class="msd-wbar-leg-item" title="${free ? free.tooltip : 'Free Storage'}"><i class="msd-wbar-dot is-seg-free"></i>FREE <b>${free ? free.valueText : '--'}</b></span>
            </div>
          </div>
        `;
      } else {
        barsEl.innerHTML = rows
          .map((r) => {
            const fillStyle =
              orientation === 'v'
                ? `height: ${r.fillPct}%;`
                : `width: ${r.fillPct}%;`;
            if (orientation === 'v') {
              return `
                <div class="msd-wbar-item is-v is-bar-${r.key}" title="${r.tooltip}">
                  <span class="msd-wbar-pct">${r.valueText}</span>
                  <div class="msd-wbar-track">
                    <div class="msd-wbar-fill" style="${fillStyle}"></div>
                  </div>
                  <span class="msd-wbar-label">${r.labelV}</span>
                </div>
              `;
            }
            if (r.key === 'bat') {
              const bColor = batteryPctToTempColor(r.pct);
              return `
                <div class="msd-wbar-item is-h is-bar-${r.key}" title="${r.tooltip}">
                  <div class="msd-wbar-track">
                    <div class="msd-wbar-fill" style="${fillStyle} background: ${bColor};"></div>
                    <div class="msd-wbar-overlay">
                      <span class="msd-wbar-label">${r.labelH}</span>
                    </div>
                  </div>
                  <span class="msd-wbar-pct" style="color: ${bColor};">${r.valueText}</span>
                </div>
              `;
            }
            return `
              <div class="msd-wbar-item is-h is-bar-${r.key}" title="${r.tooltip}">
                <div class="msd-wbar-track">
                  <div class="msd-wbar-fill" style="${fillStyle}"></div>
                  <div class="msd-wbar-overlay">
                    <span class="msd-wbar-label">${r.labelH}</span>
                    <span class="msd-wbar-pct">${r.valueText}</span>
                  </div>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }

    // Referential Cell Title ("SYNCED JUST NOW" / "4 MINS AGO")
    if (titleEl) {
      const ageSec = computeLiveAgeSec(snap);
      const { text, isFresh } = formatSyncAgeLabel(ageSec);
      titleEl.textContent = text;
      titleEl.classList.toggle('is-today', isFresh);
    }
  }

  let inFlight = false;
  async function refreshVitals(manual = false) {
    if (testMode && testPayload) {
      renderSnapshot({
        hasData: true,
        receivedAtSec: Math.floor(Date.now() / 1000) - 25,
        ...testPayload
      });
      return true;
    }
    if (inFlight) return false;
    inFlight = true;
    if (manual) {
      moduleEl.classList.add('is-refreshing');
    }
    try {
      const sep = statusUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${statusUrl}${sep}_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return false;
      const json = await res.json();
      if (json && json.hasData) {
        const prev = latestSnapshot || readCachedVitals() || {};
        const keepDisk = (k) =>
          typeof json[k] === 'number' && !Number.isNaN(json[k]) ? json[k] : (prev[k] ?? null);
        const enriched = {
          ...json,
          storageFreeBytes: keepDisk('storageFreeBytes'),
          storageTotalBytes: keepDisk('storageTotalBytes'),
          watchfaceBytes: keepDisk('watchfaceBytes'),
          appBytes: keepDisk('appBytes'),
          musicBytes: keepDisk('musicBytes'),
          systemBytes: keepDisk('systemBytes'),
          clientSavedMs: Date.now()
        };
        writeCachedVitals(enriched);
        renderSnapshot(enriched);
        return true;
      }
      if (!latestSnapshot) {
        renderSnapshot({ hasData: false });
      }
      return false;
    } catch (_) {
      if (!latestSnapshot) {
        renderSnapshot({ hasData: false });
      }
      return false;
    } finally {
      inFlight = false;
      if (manual) {
        setTimeout(() => moduleEl.classList.remove('is-refreshing'), 320);
      }
    }
  }

  // Paint immediately from cache (or test mode) with zero FOUC
  if (testMode && testPayload) {
    renderSnapshot({
      hasData: true,
      receivedAtSec: Math.floor(Date.now() / 1000) - 25,
      ...testPayload
    });
  } else {
    const cached = readCachedVitals();
    if (cached) {
      renderSnapshot(cached);
    } else {
      renderSnapshot({ hasData: false });
    }
    refreshVitals(false);
  }

  moduleEl.title = 'Refresh Amazfit Active Max storage & RAM';
  moduleEl.addEventListener('click', () => {
    refreshVitals(true);
  });

  const pollId = setInterval(() => {
    refreshVitals(false);
  }, Math.max(15000, refreshIntervalMs));

  // Keep relative "X MINS AGO" title fresh between network polls
  const ageTickId = setInterval(() => {
    if (latestSnapshot && titleEl) {
      const { text, isFresh } = formatSyncAgeLabel(computeLiveAgeSec(latestSnapshot));
      titleEl.textContent = text;
      titleEl.classList.toggle('is-today', isFresh);
    }
  }, 30000);

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refreshVitals(false);
      }
    });
  }

  if (typeof window !== 'undefined') {
    window.testWatchCell = (overrides = {}) => {
      renderSnapshot({
        hasData: true,
        batteryPct: 84,
        storageFreeBytes: 26628797235,
        storageTotalBytes: 34359738368,
        watchfaceBytes: 21495808,
        ramFreeBytes: 4404019,
        ramTotalBytes: 8388608,
        receivedAtSec: Math.floor(Date.now() / 1000) - 18,
        ...overrides
      });
    };
  }

  return {
    refreshNow: () => refreshVitals(true),
    destroy: () => {
      clearInterval(pollId);
      clearInterval(ageTickId);
    }
  };
}
