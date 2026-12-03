// =============================================================================
// 🔍 VIEW-PREFS.JS - Persistent Magnification (mag) & Panning Sync for MSD
// Dual-layer persistence:
//   1. Instant localStorage cache (0ms restore on startup & channel switch)
//   2. Cross-device GoDaddy PHP cloud sync (https://randymillerportfolio.com/api/view-prefs.php)
//      using firewall-safe GET ?write=1 (zero CORS preflight, debounced).
// =============================================================================

const VIEW_PREFS_API_URL = 'https://randymillerportfolio.com/api/view-prefs.php';
const LOCAL_STORAGE_KEY  = 'msd_view_prefs_v1';
const SAVE_DEBOUNCE_MS   = 320;

let prefsState = {
  sun: { step: 0, panX: 0, panY: 0 },
  world: {}
};

const listeners = new Set();
const saveTimers = new Map();
let hasLoadedCloud = false;

function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') {
    return { step: 0, panX: 0, panY: 0 };
  }
  const step = Math.max(0, Math.round(Number(entry.step) || 0));
  if (step <= 0) {
    return { step: 0, panX: 0, panY: 0 };
  }
  const panX = Number.isFinite(Number(entry.panX)) ? Number(Number(entry.panX).toFixed(3)) : 0;
  const panY = Number.isFinite(Number(entry.panY)) ? Number(Number(entry.panY).toFixed(3)) : 0;
  return { step, panX, panY };
}

function readLocalPrefs() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    if (parsed.sun) {
      prefsState.sun = normalizeEntry(parsed.sun);
    }
    if (parsed.world && typeof parsed.world === 'object') {
      const nextWorld = {};
      for (const [k, v] of Object.entries(parsed.world)) {
        const norm = normalizeEntry(v);
        if (norm.step > 0) nextWorld[k] = norm;
      }
      prefsState.world = nextWorld;
    }
  } catch (_) {}
}

function writeLocalPrefs() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prefsState));
  } catch (_) {}
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try { fn(prefsState); } catch (_) {}
  });
}

function scheduleCloudSave(timerKey, params) {
  if (saveTimers.has(timerKey)) {
    clearTimeout(saveTimers.get(timerKey));
  }
  const id = setTimeout(() => {
    saveTimers.delete(timerKey);
    const qs = new URLSearchParams({ write: '1', ...params, _t: String(Date.now()) });
    fetch(`${VIEW_PREFS_API_URL}?${qs.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      keepalive: true
    }).catch(() => {});
  }, SAVE_DEBOUNCE_MS);
  saveTimers.set(timerKey, id);
}

// Hydrate from localStorage synchronously at module import time
readLocalPrefs();

export async function loadCloudViewPrefs() {
  if (hasLoadedCloud) return prefsState;
  hasLoadedCloud = true;
  try {
    const res = await fetch(`${VIEW_PREFS_API_URL}?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return prefsState;
    const json = await res.json();
    if (!json || typeof json !== 'object') return prefsState;

    if (json.sun) {
      prefsState.sun = normalizeEntry(json.sun);
    }
    if (json.world && typeof json.world === 'object') {
      const nextWorld = {};
      for (const [k, v] of Object.entries(json.world)) {
        const norm = normalizeEntry(v);
        if (norm.step > 0) nextWorld[k] = norm;
      }
      prefsState.world = nextWorld;
    }
    writeLocalPrefs();
    notifyListeners();
  } catch (_) {
    // Offline or endpoint not uploaded yet — localStorage cache still works seamlessly
  }
  return prefsState;
}

export function onViewPrefsSync(fn) {
  if (typeof fn === 'function') listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getSunViewPref() {
  return normalizeEntry(prefsState.sun);
}

export function saveSunViewPref({ step, panX, panY }) {
  const norm = normalizeEntry({ step, panX, panY });
  prefsState.sun = norm;
  writeLocalPrefs();
  scheduleCloudSave('sun', {
    scope: 'sun',
    step: String(norm.step),
    panX: String(norm.panX),
    panY: String(norm.panY)
  });
}

export function getWorldViewPref(camId) {
  if (!camId) return { step: 0, panX: 0, panY: 0 };
  return normalizeEntry(prefsState.world[String(camId)]);
}

export function saveWorldViewPref(camId, { step, panX, panY }) {
  if (!camId) return;
  const key = String(camId);
  const norm = normalizeEntry({ step, panX, panY });
  if (norm.step <= 0) {
    delete prefsState.world[key];
  } else {
    prefsState.world[key] = norm;
  }
  writeLocalPrefs();
  scheduleCloudSave(`world:${key}`, {
    scope: 'world',
    key,
    step: String(norm.step),
    panX: String(norm.panX),
    panY: String(norm.panY)
  });
}
