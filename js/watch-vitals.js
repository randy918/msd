// =============================================================================
// ⌚ WATCH-VITALS.JS - Amazfit Active Max Live Storage, RAM & Battery Module
// Reads 5-min telemetry pushed by eco-sync -> GoDaddy /api/watch-status.php
// =============================================================================

const DEFAULT_STATUS_URL = 'https://randymillerportfolio.com/api/watch-status.php';
const CACHE_KEY          = 'msd_active_max_vitals_v1';
const RING_CIRCUMFERENCE = 2 * Math.PI * 45; // r=45 in 100x100 viewBox -> 282.743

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
  testMode = false,
  testPayload = null
} = {}) {
  const cellEl      = document.getElementById('msdCellWatch');
  const moduleEl    = document.getElementById('msdModuleWatch');
  const ringWrapEl  = document.getElementById('msdWatchRingWrap');
  const ringArcEl   = document.getElementById('msdWatchRingArc');
  const eyebrowEl   = document.getElementById('msdWatchEyebrow');
  const valEl       = document.getElementById('msdWatchStorageVal');
  const unitEl      = document.getElementById('msdWatchStorageUnit');
  const ramLineEl   = document.getElementById('msdWatchRamLine');
  const titleEl     = document.getElementById('msdWatchTitle');

  if (!cellEl || !moduleEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  if (ringArcEl) {
    ringArcEl.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    ringArcEl.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;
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

  function renderSnapshot(snap) {
    if (!snap || !snap.hasData) {
      moduleEl.classList.add('is-waiting');
      if (eyebrowEl) eyebrowEl.textContent = 'ZEPP ECO SYNC';
      if (valEl) valEl.textContent = 'READY';
      if (unitEl) unitEl.textContent = '';
      if (ramLineEl) ramLineEl.textContent = 'AWAITING FIRST SYNC';
      if (titleEl) {
        titleEl.textContent = 'ACTIVE MAX';
        titleEl.classList.remove('is-today');
      }
      return;
    }

    latestSnapshot = snap;
    moduleEl.classList.remove('is-waiting');
    moduleEl.classList.add('is-loaded');

    // 1. Battery Ring + Top Eyebrow ("84% BAT · FACES 21 MB")
    const batPct =
      typeof snap.batteryPct === 'number' && !Number.isNaN(snap.batteryPct)
        ? Math.max(0, Math.min(100, Math.round(snap.batteryPct)))
        : null;

    if (ringWrapEl && ringArcEl && batPct !== null) {
      const offset = RING_CIRCUMFERENCE * (1 - batPct / 100);
      ringArcEl.style.strokeDashoffset = `${offset}`;
      ringWrapEl.classList.add('is-loaded');
    }

    const wfSplit = formatBytesSplit(snap.watchfaceBytes);
    const batPart = batPct !== null ? `${batPct}% BAT` : 'ACTIVE MAX';
    const wfPart  = wfSplit ? `FACES ${wfSplit.value} ${wfSplit.unit}` : null;
    if (eyebrowEl) {
      eyebrowEl.textContent = wfPart ? `${batPart} · ${wfPart}` : batPart;
    }

    // 2. Hero Free Storage ("24.8" + "GB FREE")
    const freeDisk = formatBytesSplit(snap.storageFreeBytes);
    if (freeDisk) {
      if (valEl) valEl.textContent = freeDisk.value;
      if (unitEl) unitEl.textContent = `${freeDisk.unit} FREE`;
    } else if (batPct !== null) {
      if (valEl) valEl.textContent = `${batPct}%`;
      if (unitEl) unitEl.textContent = 'BATTERY';
    } else {
      if (valEl) valEl.textContent = 'SYNCED';
      if (unitEl) unitEl.textContent = '';
    }

    // 3. Bottom RAM Line ("RAM 4.2 MB FREE", or Total Disk fallback if RAM unavailable)
    const freeRam   = formatBytesSplit(snap.ramFreeBytes);
    const totalDisk = formatBytesSplit(snap.storageTotalBytes);
    if (ramLineEl) {
      if (freeRam) {
        ramLineEl.textContent = `RAM ${freeRam.value} ${freeRam.unit} FREE`;
      } else if (freeDisk && totalDisk) {
        ramLineEl.textContent = `OF ${totalDisk.value} ${totalDisk.unit} STORAGE`;
      } else {
        ramLineEl.textContent = 'ZEPP ECO SYNC';
      }
    }

    // 4. Referential Cell Title ("SYNCED JUST NOW" / "4 MINS AGO")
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
        const enriched = { ...json, clientSavedMs: Date.now() };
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
