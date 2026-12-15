// =============================================================================
// 🔍 VIEW-PREFS.JS - Persistent Layout, Magnification (mag) & Panning Sync
// Dual-layer persistence:
//   1. Instant localStorage cache (0ms restore on startup & channel switch)
//   2. Cross-device GoDaddy PHP cloud sync (https://randymillerportfolio.com/api/view-prefs.php)
//      using firewall-safe GET ?write=1 (zero CORS preflight, debounced, timestamp-guarded).
// =============================================================================

const VIEW_PREFS_API_URL = 'https://randymillerportfolio.com/api/view-prefs.php';
const LOCAL_STORAGE_KEY  = 'msd_view_prefs_v1';
const SAVE_DEBOUNCE_MS   = 320;

export function getDefaultLayoutState() {
  return {
    comicSize: '2x4',
    comicVisible: true,
    comicAuto: true,
    comicMode: 'all',
    comicLast: null,
    worldVisible: true,
    worldAuto: true,
    worldCamId: '',
    gmmDismissed: [],
    ytProgress: {},
    ytDurations: {},
    cams: {
      msdCellSkycamA: 1,
      msdCellSkycamB: 1,
      msdCellTcCam: 1,
      msdCellNature: 2,
      msdCellMars: 1,
      msdCellApod: 1,
      msdCellPanels: 1,
      msdCellPictures: 1,
      msdCellY1: 1,
      msdCellY2: 1
    },
    updatedAt: 0
  };
}

let prefsState = {
  sun: { step: 0, panX: 0, panY: 0 },
  world: {},
  layout: getDefaultLayoutState()
};

const listeners = new Set();
const layoutListeners = new Set();
const saveTimers = new Map();
let hasLoadedCloud = false;
let isSyncingCloud = false;
let hasUnsentCloudLayout = false;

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

function normalizeLayoutState(base, patch) {
  const out = {
    ...getDefaultLayoutState(),
    ...(base || {}),
    cams: {
      ...getDefaultLayoutState().cams,
      ...((base && base.cams) || {})
    }
  };
  if (!patch || typeof patch !== 'object') return out;

  if (['1x2', '2x4', '3x6', '4x8', '4x6'].includes(patch.comicSize)) {
    out.comicSize = patch.comicSize === '4x6' ? '4x8' : patch.comicSize;
  }
  for (const bKey of ['comicVisible', 'comicAuto', 'worldVisible', 'worldAuto']) {
    if (typeof patch[bKey] === 'boolean') {
      out[bKey] = patch[bKey];
    }
  }
  if (['all', 'liked', 'loved'].includes(patch.comicMode)) {
    out.comicMode = patch.comicMode;
  }
  if ('comicLast' in patch) {
    const cl = patch.comicLast;
    if (cl && typeof cl === 'object' && cl.key && cl.imageUrl) {
      out.comicLast = {
        key: String(cl.key).slice(0, 180),
        label: String(cl.label || '').slice(0, 240),
        imageUrl: String(cl.imageUrl).slice(0, 600)
      };
    } else if (cl === null) {
      out.comicLast = null;
    }
  }
  if (typeof patch.worldCamId === 'string') {
    out.worldCamId = patch.worldCamId.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  }
  if (Array.isArray(patch.gmmDismissed)) {
    const merged = new Set(Array.isArray(out.gmmDismissed) ? out.gmmDismissed : []);
    for (const rawId of patch.gmmDismissed) {
      if (typeof rawId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(rawId)) {
        merged.add(rawId);
      }
    }
    out.gmmDismissed = Array.from(merged).slice(-40);
  }
  if (patch.ytProgress && typeof patch.ytProgress === 'object') {
    const nextProg = { ...((base && base.ytProgress) || {}) };
    for (const [vid, rawSec] of Object.entries(patch.ytProgress)) {
      if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) continue;
      const sec = Number(rawSec);
      if (rawSec === null || sec <= 0) {
        delete nextProg[vid];
      } else if (Number.isFinite(sec) && sec < 86400) {
        nextProg[vid] = Math.round(sec);
      }
    }
    const keys = Object.keys(nextProg);
    if (keys.length > 40) {
      keys.slice(0, keys.length - 40).forEach((k) => delete nextProg[k]);
    }
    out.ytProgress = nextProg;
  }
  if (patch.ytDurations && typeof patch.ytDurations === 'object') {
    const nextDur = { ...((base && base.ytDurations) || {}) };
    for (const [vid, rawDur] of Object.entries(patch.ytDurations)) {
      if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) continue;
      const dur = Number(rawDur);
      if (rawDur === null || dur <= 0) {
        delete nextDur[vid];
      } else if (Number.isFinite(dur) && dur < 86400) {
        nextDur[vid] = Math.round(dur);
      }
    }
    const keys = Object.keys(nextDur);
    if (keys.length > 60) {
      keys.slice(0, keys.length - 60).forEach((k) => delete nextDur[k]);
    }
    out.ytDurations = nextDur;
  }
  if (patch.cams && typeof patch.cams === 'object') {
    const staticAllowed = new Set([
      'msdCellSkycamA',
      'msdCellSkycamB',
      'msdCellTcCam',
      'msdCellNature'
    ]);
    for (const [cid, rawVal] of Object.entries(patch.cams)) {
      if (!staticAllowed.has(cid) && !/^msdCellY\d{1,4}$/.test(cid)) continue;
      const n = Number(rawVal);
      if (Number.isFinite(n) && n >= 1 && n <= 4) {
        out.cams[cid] = Math.round(n);
      }
    }
  }
  if (Number.isFinite(Number(patch.updatedAt)) && Number(patch.updatedAt) > 0) {
    out.updatedAt = Math.round(Number(patch.updatedAt));
  }
  return out;
}

function hydrateLegacyControllerKeysIfFresh() {
  // First-time upgrade migration: if layout.updatedAt === 0, seed switches from any existing per-module localStorage keys
  if (prefsState.layout.updatedAt > 0) return;
  try {
    const cVis = localStorage.getItem('msd_comic_hero_visible');
    const cAuto = localStorage.getItem('msd_comic_auto_advance');
    const cMode = localStorage.getItem('msd_comic_filter_mode');
    if (cVis === '0' || cVis === '1') prefsState.layout.comicVisible = cVis === '1';
    if (cAuto === '0' || cAuto === '1') prefsState.layout.comicAuto = cAuto === '1';
    if (['all', 'liked', 'loved'].includes(cMode)) prefsState.layout.comicMode = cMode;

    const wVis = localStorage.getItem('msd_world_cam_visible_v1');
    const wAuto = localStorage.getItem('msd_world_cam_auto_v1');
    if (wVis === '0' || wVis === '1') prefsState.layout.worldVisible = wVis === '1';
    if (wAuto === '0' || wAuto === '1') prefsState.layout.worldAuto = wAuto === '1';
  } catch (_) {}
}

function readLocalPrefs() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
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
        if (parsed.layout && typeof parsed.layout === 'object') {
          prefsState.layout = normalizeLayoutState(prefsState.layout, parsed.layout);
        }
      }
    }
  } catch (_) {}
  hydrateLegacyControllerKeysIfFresh();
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

function notifyLayoutListeners() {
  const snap = getLayoutPrefs();
  layoutListeners.forEach((fn) => {
    try { fn(snap); } catch (_) {}
  });
}

function scheduleCloudSave(timerKey, params, { immediate = false } = {}) {
  if (saveTimers.has(timerKey)) {
    clearTimeout(saveTimers.get(timerKey));
    saveTimers.delete(timerKey);
  }
  const dispatch = () => {
    saveTimers.delete(timerKey);
    const qs = new URLSearchParams({ write: '1', ...params, _t: String(Date.now()) });
    const getUrl = `${VIEW_PREFS_API_URL}?${qs.toString()}`;
    // Use firewall-safe GET when compact (< 1800 chars), or POST JSON if larger
    if (getUrl.length < 1800) {
      fetch(getUrl, {
        method: 'GET',
        cache: 'no-store',
        keepalive: true
      }).catch(() => {});
    } else {
      fetch(`${VIEW_PREFS_API_URL}?write=1&_t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
        cache: 'no-store',
        keepalive: true
      }).catch(() => {});
    }
  };
  if (immediate) {
    dispatch();
    return;
  }
  const id = setTimeout(dispatch, SAVE_DEBOUNCE_MS);
  saveTimers.set(timerKey, id);
}

// Hydrate from localStorage synchronously at module import time (0ms startup restore)
readLocalPrefs();

export async function loadCloudViewPrefs({ force = false } = {}) {
  if ((hasLoadedCloud && !force) || isSyncingCloud) return prefsState;
  hasLoadedCloud = true;
  isSyncingCloud = true;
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

    let didUpdateLayoutFromCloud = false;
    if (json.layout && typeof json.layout === 'object') {
      const cloudTs = Number(json.layout.updatedAt) || 0;
      const localTs = Number(prefsState.layout.updatedAt) || 0;
      // Only adopt cloud layout when it is newer than our local snapshot (prevents older server state from clobbering newer local edits)
      if (cloudTs > 0 && cloudTs > localTs && !saveTimers.has('layout')) {
        prefsState.layout = normalizeLayoutState(prefsState.layout, json.layout);
        didUpdateLayoutFromCloud = true;
      } else if (cloudTs === 0 && localTs > 0) {
        // Server doesn't have our newer local layout yet — push it up once view-prefs.php v1.1 is live!
        scheduleCloudSave('layout', {
          scope: 'layout',
          data: JSON.stringify(prefsState.layout)
        });
      }
    }

    writeLocalPrefs();
    notifyListeners();
    if (didUpdateLayoutFromCloud) {
      notifyLayoutListeners();
    }
  } catch (_) {
    // Offline or endpoint not uploaded yet — localStorage cache still works seamlessly
  } finally {
    isSyncingCloud = false;
  }
  return prefsState;
}

// Re-sync cloud layout & magnification whenever returning to MSD from another machine/tab,
// and flush any pending auto-advanced cover/channel snapshot when leaving the tab.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      loadCloudViewPrefs({ force: true });
    } else if (hasUnsentCloudLayout && prefsState.layout.updatedAt > 0) {
      hasUnsentCloudLayout = false;
      scheduleCloudSave(
        'layout',
        { scope: 'layout', data: JSON.stringify(prefsState.layout) },
        { immediate: true }
      );
    }
  });
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (hasUnsentCloudLayout && prefsState.layout.updatedAt > 0) {
      hasUnsentCloudLayout = false;
      scheduleCloudSave(
        'layout',
        { scope: 'layout', data: JSON.stringify(prefsState.layout) },
        { immediate: true }
      );
    }
  });
}

export function onViewPrefsSync(fn) {
  if (typeof fn === 'function') listeners.add(fn);
  return () => listeners.delete(fn);
}

export function onLayoutPrefsSync(fn) {
  if (typeof fn === 'function') layoutListeners.add(fn);
  return () => layoutListeners.delete(fn);
}

export function getLayoutPrefs() {
  return {
    ...prefsState.layout,
    comicLast: prefsState.layout.comicLast ? { ...prefsState.layout.comicLast } : null,
    gmmDismissed: Array.isArray(prefsState.layout.gmmDismissed)
      ? [...prefsState.layout.gmmDismissed]
      : [],
    ytProgress:
      prefsState.layout.ytProgress && typeof prefsState.layout.ytProgress === 'object'
        ? { ...prefsState.layout.ytProgress }
        : {},
    ytDurations:
      prefsState.layout.ytDurations && typeof prefsState.layout.ytDurations === 'object'
        ? { ...prefsState.layout.ytDurations }
        : {},
    cams: { ...prefsState.layout.cams }
  };
}

export function saveLayoutPrefs(patch, { cloud = true } = {}) {
  if (!patch || typeof patch !== 'object') return;
  const next = normalizeLayoutState(prefsState.layout, {
    ...patch,
    cams: patch.cams ? { ...prefsState.layout.cams, ...patch.cams } : prefsState.layout.cams,
    updatedAt: Date.now()
  });
  prefsState.layout = next;
  writeLocalPrefs();
  if (cloud) {
    hasUnsentCloudLayout = false;
    scheduleCloudSave('layout', {
      scope: 'layout',
      data: JSON.stringify(next)
    });
  } else {
    hasUnsentCloudLayout = true;
  }
}

export async function resetSavedCellSizes() {
  const defaults = getDefaultLayoutState();
  const next = normalizeLayoutState(prefsState.layout, {
    comicSize: defaults.comicSize,
    cams: defaults.cams,
    updatedAt: Date.now()
  });
  prefsState.layout = next;
  writeLocalPrefs();
  try {
    const qs = new URLSearchParams({
      write: '1',
      scope: 'layout',
      data: JSON.stringify(next),
      _t: String(Date.now())
    });
    await fetch(`${VIEW_PREFS_API_URL}?${qs.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      keepalive: true
    });
  } catch (_) {}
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
