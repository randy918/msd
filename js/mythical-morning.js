// =============================================================================
// 📺 MYTHICAL-MORNING.JS - Spontaneous YouTube Channel Popup Cell Engine
//
// Powers:
//   1. Good Mythical Morning (@goodmythicalmorning, UC4PooiX37Pld1T8J5SYT-SQ)
//      - Strict 5:00 AM Central weekday schedule gate.
//   2. Flaawsome Talk (@flaawsometalk, UCF6-DtXR5feBLW8k2WJpsTw)
//      - Flexible unscheduled release detection: JCV background polling (e.g. every
//        5 min) accelerating automatically to JCV peak-window polling (e.g. every
//        1 min from 3:00 PM - 5:00 PM Central on weekdays).
// =============================================================================

import { getLayoutPrefs, onLayoutPrefsSync, saveLayoutPrefs } from './view-prefs.js';

const DEFAULT_CHANNEL_ID = 'UC4PooiX37Pld1T8J5SYT-SQ'; // Good Mythical Morning
const DEFAULT_PROXY_URL  = 'https://randymillerportfolio.com/api/gmm-proxy.php';
const LOCAL_DISMISSED_KEY = 'msd_gmm_dismissed_ids_v1';
const LOCAL_PROGRESS_KEY = 'msd_yt_progress_v1';
const LOCAL_DURATION_KEY = 'msd_yt_durations_v1';
const LOCAL_EPISODE_CACHE_PREFIX = 'msd_yt_latest_ep_v1_';
const MAX_STORED_DISMISSED = 80;
const MAX_STORED_PROGRESS = 60;
const MAX_STORED_DURATIONS = 80;
const DEMO_FALLBACK_BY_CHANNEL = {
  'UC4PooiX37Pld1T8J5SYT-SQ': {
    videoId: 'FKgr7HDuHlI',
    title: 'Who Makes The Best Snack Cake? (Little Debbie vs Hostess)',
    published: '2026-12-09T11:00:00.000Z',
    publishedMs: 1796814000000,
    durationSec: 1243,
    thumbnailUrl: 'https://i.ytimg.com/vi/FKgr7HDuHlI/maxresdefault.jpg'
  },
  'UCF6-DtXR5feBLW8k2WJpsTw': {
    videoId: '0CFNc3R_Sgc',
    title: 'WOW, this Backfired fast - Ryan and Hugh in crisis!',
    published: '2026-12-09T23:29:54.000Z',
    publishedMs: 1796858994000,
    durationSec: 463,
    thumbnailUrl: 'https://i.ytimg.com/vi/0CFNc3R_Sgc/maxresdefault.jpg'
  },
  'UC1yNl2E66ZzKApQdRuTQ4tw': {
    videoId: 'yn0CqeYfmTM',
    title: 'Something Strange Is Going On With Quantum Computing',
    published: '2026-12-08T16:00:22.000Z',
    publishedMs: 1796745622000,
    durationSec: 518,
    thumbnailUrl: 'https://i.ytimg.com/vi/yn0CqeYfmTM/maxresdefault.jpg'
  }
};

// Shared dismissed ID set, playback progress map & duration cache across all YouTube popup channel instances
const sharedDismissedSet = new Set();
const sharedProgressMap = new Map(); // videoId -> integer watched seconds
const sharedDurationMap = new Map(); // videoId -> integer total duration seconds
const inFlightDurationPromises = new Map();
let durationProbeChain = Promise.resolve();
let hasHydratedSharedDismissed = false;
let hasHydratedSharedProgress = false;
let hasHydratedSharedDurations = false;
let goDaddyProxy404UntilMs = 0;

function hydrateSharedProgress(persistLayout) {
  if (!hasHydratedSharedProgress) {
    hasHydratedSharedProgress = true;
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        Object.entries(saved).forEach(([vid, sec]) => {
          const n = Number(sec);
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > 0) {
            sharedProgressMap.set(vid, Math.round(n));
          }
        });
      }
    } catch (_) {}
  }
  if (persistLayout) {
    try {
      const cloudProg = getLayoutPrefs()?.ytProgress;
      if (cloudProg && typeof cloudProg === 'object') {
        Object.entries(cloudProg).forEach(([vid, sec]) => {
          const n = Number(sec);
          const localVal = sharedProgressMap.get(vid) || 0;
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > localVal) {
            sharedProgressMap.set(vid, Math.round(n));
          }
        });
      }
    } catch (_) {}
  }
}

function writeLocalProgressSnapshot() {
  try {
    const entries = Array.from(sharedProgressMap.entries()).slice(-MAX_STORED_PROGRESS);
    if (sharedProgressMap.size > MAX_STORED_PROGRESS) {
      sharedProgressMap.clear();
      entries.forEach(([k, v]) => sharedProgressMap.set(k, v));
    }
    const obj = {};
    entries.forEach(([k, v]) => {
      if (v > 0) obj[k] = v;
    });
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(obj));
  } catch (_) {}
}

function hydrateSharedDurations(persistLayout) {
  if (!hasHydratedSharedDurations) {
    hasHydratedSharedDurations = true;
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_DURATION_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        Object.entries(saved).forEach(([vid, dur]) => {
          const n = Number(dur);
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > 0) {
            sharedDurationMap.set(vid, Math.round(n));
          }
        });
      }
    } catch (_) {}
  }
  if (persistLayout) {
    try {
      const cloudDur = getLayoutPrefs()?.ytDurations;
      if (cloudDur && typeof cloudDur === 'object') {
        Object.entries(cloudDur).forEach(([vid, dur]) => {
          const n = Number(dur);
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > 0) {
            sharedDurationMap.set(vid, Math.round(n));
          }
        });
      }
    } catch (_) {}
  }
}

function writeLocalDurationSnapshot() {
  try {
    const entries = Array.from(sharedDurationMap.entries()).slice(-MAX_STORED_DURATIONS);
    if (sharedDurationMap.size > MAX_STORED_DURATIONS) {
      sharedDurationMap.clear();
      entries.forEach(([k, v]) => sharedDurationMap.set(k, v));
    }
    const obj = {};
    entries.forEach(([k, v]) => {
      if (v > 0) obj[k] = v;
    });
    localStorage.setItem(LOCAL_DURATION_KEY, JSON.stringify(obj));
  } catch (_) {}
}

function recordSharedEpisodeDuration(vid, rawDur, { persistLayout = true, flushCloud = false } = {}) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(vid || ''))) return 0;
  const dur = Math.round(Number(rawDur) || 0);
  if (dur <= 0 || dur >= 86400) return 0;
  const prev = sharedDurationMap.get(vid) || 0;
  if (prev === dur) return dur;
  sharedDurationMap.set(vid, dur);
  writeLocalDurationSnapshot();
  if (flushCloud && persistLayout) {
    saveLayoutPrefs({ ytDurations: { [vid]: dur } });
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('msd-yt-duration-known', { detail: { videoId: vid, durationSec: dur } }));
  }
  return dur;
}

// Silent offscreen 1x1 YouTube embed probe — resolves total duration in ~0.4s even when no backend PHP proxy is available
function probeYoutubeDurationViaEmbed(vid) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return Promise.resolve(0);
  }
  const job = () =>
    new Promise((resolveDur) => {
      const cached = sharedDurationMap.get(vid) || 0;
      if (cached > 0) {
        resolveDur(cached);
        return;
      }

      const probeId = `msdYtDurProbe_${vid}_${Math.random().toString(36).slice(2, 7)}`;
      const originParam =
        window.location?.origin && window.location.origin !== 'null'
          ? `&origin=${encodeURIComponent(window.location.origin)}`
          : '';

      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.tabIndex = -1;
      iframe.allow = 'autoplay';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.style.cssText =
        'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;border:0;';
      iframe.src =
        `https://www.youtube.com/embed/${encodeURIComponent(vid)}` +
        `?autoplay=0&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${originParam}`;

      let settled = false;
      let pollId = null;
      let nudgeTimer = null;
      let hardTimeout = null;
      let didNudgePlay = false;

      const postCmd = (payload) => {
        try {
          iframe.contentWindow?.postMessage(JSON.stringify(payload), '*');
        } catch (_) {}
      };

      const finish = (durSec) => {
        if (settled) return;
        settled = true;
        if (pollId) clearInterval(pollId);
        if (nudgeTimer) clearTimeout(nudgeTimer);
        if (hardTimeout) clearTimeout(hardTimeout);
        window.removeEventListener('message', onMsg);
        postCmd({ event: 'command', func: 'pauseVideo', args: [], id: probeId, channel: 'widget' });
        try {
          iframe.src = 'about:blank';
          iframe.remove();
        } catch (_) {}
        resolveDur(Math.max(0, Math.round(Number(durSec) || 0)));
      };

      const onMsg = (e) => {
        if (settled || !iframe.contentWindow || e.source !== iframe.contentWindow) return;
        let msg = null;
        try {
          msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        } catch (_) {
          return;
        }
        if (!msg || typeof msg !== 'object') return;

        if (msg.event === 'onError') {
          finish(0);
          return;
        }

        if (msg.event === 'initialDelivery' || msg.event === 'infoDelivery') {
          const dur = Number(msg.info?.duration) || 0;
          if (dur > 0) {
            finish(dur);
            return;
          }
          if (!didNudgePlay) {
            didNudgePlay = true;
            nudgeTimer = setTimeout(() => {
              if (settled) return;
              postCmd({ event: 'command', func: 'mute', args: [], id: probeId, channel: 'widget' });
              postCmd({ event: 'command', func: 'playVideo', args: [], id: probeId, channel: 'widget' });
            }, 320);
          }
        }
      };

      window.addEventListener('message', onMsg);

      const sendListening = () => {
        if (settled) return;
        postCmd({ event: 'listening', id: probeId, channel: 'widget' });
      };

      iframe.addEventListener('load', () => {
        sendListening();
        pollId = setInterval(sendListening, 380);
      });

      hardTimeout = setTimeout(() => finish(0), 7500);
      document.body.appendChild(iframe);
    });

  const next = durationProbeChain.then(job, job);
  durationProbeChain = next.catch(() => 0);
  return next;
}

function ensureSharedEpisodeDuration(vid, { proxyUrl = '', persistLayout = true } = {}) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(vid || ''))) return Promise.resolve(0);
  const hit = sharedDurationMap.get(vid) || 0;
  if (hit > 0) return Promise.resolve(hit);
  if (inFlightDurationPromises.has(vid)) return inFlightDurationPromises.get(vid);

  const p = (async () => {
    try {
      // 1. Local Vite dev server middleware
      if (typeof window !== 'undefined') {
        const host = window.location?.hostname || '';
        if (host === 'localhost' || host === '127.0.0.1') {
          try {
            const r = await fetch(`/__msd_yt_dur?v=${encodeURIComponent(vid)}&_t=${Date.now()}`, {
              cache: 'no-store'
            });
            if (r.ok) {
              const j = await r.json();
              if (Number(j?.durationSec) > 0) {
                return recordSharedEpisodeDuration(vid, j.durationSec, { persistLayout, flushCloud: true });
              }
            }
          } catch (_) {}
        }
      }

      // 2. GoDaddy PHP proxy duration endpoint (when deployed)
      if (proxyUrl && Date.now() >= goDaddyProxy404UntilMs) {
        try {
          const r = await fetch(`${proxyUrl}?duration_id=${encodeURIComponent(vid)}&_t=${Date.now()}`, {
            cache: 'no-store'
          });
          if (r.status === 404) {
            goDaddyProxy404UntilMs = Date.now() + 30 * 60 * 1000;
          } else if (r.ok) {
            const j = await r.json();
            if (Number(j?.durationSec) > 0) {
              return recordSharedEpisodeDuration(vid, j.durationSec, { persistLayout, flushCloud: true });
            }
          }
        } catch (_) {}
      }

      // 3. Universal browser silent 1x1 YouTube embed metadata probe
      const probed = await probeYoutubeDurationViaEmbed(vid);
      if (probed > 0) {
        return recordSharedEpisodeDuration(vid, probed, { persistLayout, flushCloud: true });
      }
      return 0;
    } finally {
      inFlightDurationPromises.delete(vid);
    }
  })();

  inFlightDurationPromises.set(vid, p);
  return p;
}

function formatResumeClock(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = String(s % 60).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${String(mins).padStart(2, '0')}:${secs}` : `${mins}:${secs}`;
}

function toUploadsPlaylistId(cid) {
  const s = String(cid || '').trim();
  return /^UC[A-Za-z0-9_-]{22}$/.test(s) ? `UU${s.slice(2)}` : '';
}

function parseYoutubeAtomXmlToLatestFullEpisode(xmlText) {
  if (!xmlText || !xmlText.includes('<entry')) return null;
  const entries = [...xmlText.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)];
  for (const m of entries) {
    const entryXml = m[1];
    const vid = (entryXml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i) || [])[1]?.trim() || '';
    const link = (entryXml.match(/<link[^>]+href="([^"]+)"/i) || [])[1]?.trim() || '';
    const pub = (entryXml.match(/<published>([^<]+)<\/published>/i) || [])[1]?.trim() || '';
    const rawTitle = (entryXml.match(/<title>([^<]+)<\/title>/i) || [])[1]?.trim() || '';
    if (vid.length !== 11 || !pub) continue;
    if (link.toLowerCase().includes('/shorts/')) continue;
    const pubMs = Date.parse(pub);
    if (!Number.isFinite(pubMs)) continue;
    let decodedTitle = rawTitle;
    if (typeof document !== 'undefined') {
      const txt = document.createElement('textarea');
      txt.innerHTML = rawTitle;
      decodedTitle = txt.value;
    }
    return {
      videoId: vid,
      title: decodedTitle.trim(),
      published: new Date(pubMs).toISOString(),
      publishedMs: pubMs,
      thumbnailUrl: `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`
    };
  }
  return null;
}

function hydrateSharedDismissed(persistLayout) {
  if (!hasHydratedSharedDismissed) {
    hasHydratedSharedDismissed = true;
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_DISMISSED_KEY) || '[]');
      if (Array.isArray(saved)) {
        saved.forEach((id) => {
          if (typeof id === 'string' && id.length === 11) sharedDismissedSet.add(id);
        });
      }
      // Migrate legacy GMM single-episode cache key if present
      const legacyEp = localStorage.getItem('msd_gmm_latest_ep_v1');
      if (legacyEp && !localStorage.getItem(`${LOCAL_EPISODE_CACHE_PREFIX}${DEFAULT_CHANNEL_ID}`)) {
        localStorage.setItem(`${LOCAL_EPISODE_CACHE_PREFIX}${DEFAULT_CHANNEL_ID}`, legacyEp);
      }
    } catch (_) {}
  }
  if (persistLayout) {
    try {
      const initLayout = getLayoutPrefs();
      if (Array.isArray(initLayout.gmmDismissed)) {
        initLayout.gmmDismissed.forEach((id) => {
          if (typeof id === 'string' && id.length === 11) sharedDismissedSet.add(id);
        });
      }
    } catch (_) {}
  }
}

function getCentralDateParts(utcMs = Date.now(), tz = 'America/Chicago') {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const map = {};
    for (const part of fmt.formatToParts(new Date(utcMs))) {
      map[part.type] = part.value;
    }
    const rawHour = parseInt(map.hour || '0', 10);
    return {
      dateKey: `${map.year}-${map.month}-${map.day}`,
      weekday: map.weekday || '',
      hour: rawHour === 24 ? 0 : rawHour,
      minute: parseInt(map.minute || '0', 10),
      second: parseInt(map.second || '0', 10)
    };
  } catch (_) {
    const d = new Date(utcMs);
    return {
      dateKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()],
      hour: d.getHours(),
      minute: d.getMinutes(),
      second: d.getSeconds()
    };
  }
}

function cleanShortEpisodeSubtitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .replace(/\s*\[[^\]]*\]\s*$/g, '')
    .replace(/\s+\|\s+(Good Mythical Morning|Flaawsome Talk|Sabine Hossenfelder).*$/i, '')
    .replace(/\s+-\s+(Good Mythical Morning|Flaawsome Talk|Sabine Hossenfelder).*$/i, '')
    .trim();
}

export function normalizeYtChannelTag(rawCh, fallbackIdx = 1) {
  const s = String(rawCh ?? '').trim().toUpperCase();
  const m = s.match(/^Y?(\d{1,4})$/);
  if (m) return `Y${parseInt(m[1], 10)}`;
  return s || `Y${fallbackIdx}`;
}

export function initYoutubePopupModule({
  ch = '',
  showChInTitle = false,
  enabled = true,
  channelId = DEFAULT_CHANNEL_ID,
  proxyUrl = DEFAULT_PROXY_URL,
  scheduleTz = 'America/Chicago',
  releaseHourLocal = null,
  maxAgeHours = 24,
  refreshMin = 5,
  peakRefreshMin = 0,
  peakStartHourLocal = null,
  peakEndHourLocal = null,
  peakWeekdaysOnly = true,
  titleText = 'MYTHICAL MORNING',
  altLabel = 'YouTube Episode',
  showEpisodeWhenWide = true,
  resetSizeOnDismiss = true,
  popupSound = '',
  popupSoundVolume = 0.7,
  resumeEnabled = true,
  resumeRewindSec = 2,
  resumeMinSec = 5,
  showThumbTime = true,
  thumbTimeSpanGrowth = 0.28,
  fadeDurationMs = 650,
  persistLayout = true,
  testMode = false,
  demoShortcutKey = '',
  domIds = {},
  onCycleSize = null,
  onResetSize = null,
  onLayoutChange = null
} = {}) {
  const ids = {
    cellId: 'msdCellGmm',
    moduleId: 'msdModuleGmm',
    thumbId: 'msdGmmThumb',
    timeOverlayId: 'msdGmmTimeOverlay',
    timeValId: 'msdGmmTimeVal',
    timeSuffixId: 'msdGmmTimeSuffix',
    hoverActionsId: 'msdGmmHoverActions',
    thumbResizeBtnId: 'msdGmmThumbResizeBtn',
    playBtnId: 'msdGmmPlayBtn',
    dismissBtnId: 'msdGmmDismissBtn',
    videoWrapId: 'msdGmmVideoWrap',
    playingActionsId: 'msdGmmPlayingActions',
    resizeBtnId: 'msdGmmResizeBtn',
    pauseToThumbBtnId: 'msdGmmPauseThumbBtn',
    playingDismissBtnId: 'msdGmmPlayingDismissBtn',
    titleId: 'msdGmmTitle',
    ...domIds
  };

  const cellEl          = document.getElementById(ids.cellId);
  const moduleEl        = document.getElementById(ids.moduleId);
  const thumbImgEl      = document.getElementById(ids.thumbId);
  const timeOverlayEl   = document.getElementById(ids.timeOverlayId);
  const timeValEl       = document.getElementById(ids.timeValId);
  const timeSuffixEl    = document.getElementById(ids.timeSuffixId);
  const hoverActionsEl  = document.getElementById(ids.hoverActionsId);
  const thumbResizeEl   = document.getElementById(ids.thumbResizeBtnId);
  const playBtnEl       = document.getElementById(ids.playBtnId);
  const dismissBtnEl    = document.getElementById(ids.dismissBtnId);
  const videoWrapEl     = document.getElementById(ids.videoWrapId);
  const playingBarEl    = document.getElementById(ids.playingActionsId);
  const resizePlayingEl = document.getElementById(ids.resizeBtnId);
  const pauseThumbEl    = document.getElementById(ids.pauseToThumbBtnId);
  const dismissPlayEl   = document.getElementById(ids.playingDismissBtnId);
  const titleEl         = document.getElementById(ids.titleId);

  if (!cellEl || !moduleEl || !thumbImgEl || !videoWrapEl) {
    return { refreshNow: () => {} };
  }

  if (!enabled) {
    cellEl.style.display = 'none';
    return { refreshNow: () => {} };
  }

  const chTag = ch ? normalizeYtChannelTag(ch) : '';
  if (chTag) {
    cellEl.dataset.ytCh = chTag;
  }
  cellEl.dataset.assocGroup = 'youtube';

  const episodeCacheKey = `${LOCAL_EPISODE_CACHE_PREFIX}${channelId}`;
  const demoFallbackEp =
    DEMO_FALLBACK_BY_CHANNEL[channelId] || DEMO_FALLBACK_BY_CHANNEL[DEFAULT_CHANNEL_ID];
  const ytWidgetId = `msdYt_${ids.cellId}`;

  hydrateSharedDismissed(persistLayout);
  hydrateSharedProgress(persistLayout);
  hydrateSharedDurations(persistLayout);
  const dismissedSet = sharedDismissedSet;

  const persistLocalDismissed = () => {
    const arr = Array.from(dismissedSet).slice(-MAX_STORED_DISMISSED);
    try {
      localStorage.setItem(LOCAL_DISMISSED_KEY, JSON.stringify(arr));
    } catch (_) {}
    if (persistLayout) {
      saveLayoutPrefs({ gmmDismissed: arr.slice(-40) });
    }
  };

  let currentEpisode = null; // { videoId, title, publishedMs }
  let activeIframe   = null;
  let isPlaying      = false;
  let isVisibleNow   = false;
  let isFadingOut    = false;
  let demoModeActive = Boolean(testMode);
  let demoHiddenNow  = false;
  let hideFadeTimer  = null;
  let gateTimerId    = null;
  let releaseTimerId = null;
  let pollTimerId    = null;
  let ytHandshakeTimers = [];
  let ytHandshakePollId = null;
  let hasReceivedYtAck  = false;
  let lastLiveTimeSec   = 0;
  let lastLiveDurSec    = 0;
  let lastLocalWriteMs  = 0;
  let pendingSeekSec    = 0;
  let isThumbLoaded     = false;

  const getKnownDurationSec = (vid) => {
    if (!vid) return 0;
    const epDur = Number(currentEpisode?.videoId === vid ? currentEpisode?.durationSec : 0) || 0;
    if (epDur > 0) return Math.round(epDur);
    return sharedDurationMap.get(vid) || 0;
  };

  const syncThumbTimeOverlay = () => {
    if (!timeOverlayEl || !timeValEl || !timeSuffixEl) return;
    const vid = currentEpisode?.videoId || '';
    if (!showThumbTime || !vid || isPlaying) {
      timeOverlayEl.classList.remove('is-ready');
      return;
    }

    const durSec = getKnownDurationSec(vid);
    if (durSec <= 0) {
      timeOverlayEl.classList.remove('is-ready');
      ensureSharedEpisodeDuration(vid, { proxyUrl, persistLayout });
      return;
    }

    const savedSec = resumeEnabled ? (sharedProgressMap.get(vid) || 0) : 0;
    const minSec = Math.max(1, Number(resumeMinSec) || 5);
    if (savedSec >= minSec && savedSec < durSec) {
      const remSec = Math.max(1, Math.round(durSec - savedSec));
      timeValEl.textContent = formatResumeClock(remSec);
      timeSuffixEl.textContent = 'left';
      timeSuffixEl.style.display = '';
    } else {
      timeValEl.textContent = formatResumeClock(durSec);
      timeSuffixEl.style.display = 'none';
    }

    if (isThumbLoaded) {
      timeOverlayEl.classList.add('is-ready');
    } else {
      timeOverlayEl.classList.remove('is-ready');
    }
  };

  const clearYtHandshakeTimers = () => {
    ytHandshakeTimers.forEach((t) => clearTimeout(t));
    ytHandshakeTimers = [];
    if (ytHandshakePollId) {
      clearInterval(ytHandshakePollId);
      ytHandshakePollId = null;
    }
  };

  const syncPlayBtnTooltip = () => {
    if (!playBtnEl) return;
    const vid = currentEpisode?.videoId;
    const savedSec = resumeEnabled && vid ? (sharedProgressMap.get(vid) || 0) : 0;
    const durSec = getKnownDurationSec(vid);
    if (savedSec >= Math.max(1, Number(resumeMinSec) || 5)) {
      const leftNote =
        durSec > savedSec ? ` (${formatResumeClock(Math.max(1, Math.round(durSec - savedSec)))} left)` : '';
      playBtnEl.title = `Resume episode from ${formatResumeClock(savedSec)}${leftNote}`;
      playBtnEl.setAttribute('aria-label', `Resume episode from ${formatResumeClock(savedSec)}${leftNote}`);
    } else {
      playBtnEl.title = 'Play episode';
      playBtnEl.setAttribute('aria-label', 'Play episode in cell');
    }
    syncThumbTimeOverlay();
  };

  const saveEpisodeProgress = (vid, rawSec, rawDur = 0, { flushCloud = false } = {}) => {
    if (!resumeEnabled || !vid || vid.length !== 11) return;
    const sec = Math.floor(Number(rawSec) || 0);
    const dur = Math.floor(Number(rawDur) || 0);
    if (dur > 0) {
      recordSharedEpisodeDuration(vid, dur, { persistLayout, flushCloud });
    }
    const minSec = Math.max(1, Number(resumeMinSec) || 5);
    if (sec < minSec) return;
    if (dur > 0 && dur - sec <= 4) {
      sharedProgressMap.delete(vid);
      writeLocalProgressSnapshot();
      if (flushCloud && persistLayout) {
        saveLayoutPrefs({ ytProgress: { [vid]: 0 } });
      }
      syncPlayBtnTooltip();
      return;
    }
    sharedProgressMap.set(vid, sec);
    const now = Date.now();
    if (flushCloud || now - lastLocalWriteMs >= 2000) {
      lastLocalWriteMs = now;
      writeLocalProgressSnapshot();
    }
    if (flushCloud && persistLayout) {
      saveLayoutPrefs({ ytProgress: { [vid]: sec } });
    }
    syncPlayBtnTooltip();
  };

  const clearEpisodeProgress = (vid) => {
    if (!vid) return;
    if (sharedProgressMap.has(vid)) {
      sharedProgressMap.delete(vid);
      writeLocalProgressSnapshot();
    }
    if (persistLayout) {
      saveLayoutPrefs({ ytProgress: { [vid]: 0 } });
    }
    syncPlayBtnTooltip();
  };

  const getCellSpan = () => {
    if (cellEl.classList.contains('is-expanded-4x4')) return 4;
    if (cellEl.classList.contains('is-expanded-3x3')) return 3;
    if (cellEl.classList.contains('is-expanded-2x2')) return 2;
    return 1;
  };

  const syncSizeBadges = () => {
    const span = getCellSpan();
    const label = `${span}×`;
    if (resizePlayingEl) resizePlayingEl.textContent = label;
    if (thumbResizeEl) thumbResizeEl.textContent = label;
    const growth = Math.max(0, Number(thumbTimeSpanGrowth) || 0);
    moduleEl.style.setProperty('--msd-yt-span-scale', String((1 + (span - 1) * growth).toFixed(3)));
  };

  const renderCellTitle = () => {
    if (!titleEl) return;
    const rawBase = titleText || 'MYTHICAL MORNING';
    const baseLabel = chTag && showChInTitle ? `${chTag} · ${rawBase}` : rawBase;
    const epClean = currentEpisode?.title ? cleanShortEpisodeSubtitle(currentEpisode.title) : '';
    const span = getCellSpan();
    const fullCandidate =
      showEpisodeWhenWide && span >= 2 && epClean
        ? `${baseLabel} · ${epClean}`
        : baseLabel;

    const tooltipPrefix = chTag && !showChInTitle ? `${chTag} · ` : '';
    const tooltipEp = epClean && !fullCandidate.includes(epClean) ? ` · ${epClean}` : '';
    titleEl.title = `${tooltipPrefix}${fullCandidate}${tooltipEp} — Click to resize cell`;

    if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(titleEl, {
        maxLines: 1,
        rawText: baseLabel,
        fullText: fullCandidate
      });
    } else {
      titleEl.textContent = baseLabel;
    }
  };

  const stopVideoToThumbnail = ({ flushProgress = true } = {}) => {
    if (flushProgress && isPlaying && currentEpisode?.videoId && lastLiveTimeSec > 0) {
      saveEpisodeProgress(currentEpisode.videoId, lastLiveTimeSec, lastLiveDurSec, { flushCloud: true });
    }
    clearYtHandshakeTimers();
    isPlaying = false;
    activeIframe = null;
    hasReceivedYtAck = false;
    pendingSeekSec = 0;
    moduleEl.classList.remove('is-playing', 'is-paused');
    videoWrapEl.replaceChildren();
    videoWrapEl.style.display = 'none';
    if (playingBarEl) playingBarEl.style.display = 'none';
    if (hoverActionsEl) hoverActionsEl.style.display = '';
    syncPlayBtnTooltip();
  };

  const scheduleReleaseGateTimer = (delayMs) => {
    if (gateTimerId) {
      clearTimeout(gateTimerId);
      gateTimerId = null;
    }
    if (delayMs > 0 && delayMs < 24 * 3600 * 1000) {
      gateTimerId = setTimeout(() => {
        gateTimerId = null;
        evaluateAndSyncVisibility();
      }, delayMs + 250);
    }
  };

  const isEpisodeEligibleNow = (ep, nowMs = Date.now()) => {
    if (!ep || !ep.videoId || ep.videoId.length !== 11) return false;
    if (demoModeActive) return !demoHiddenNow;
    if (dismissedSet.has(ep.videoId)) return false;

    const pubMs = Number(ep.publishedMs) || 0;
    if (pubMs > 0) {
      if (pubMs > nowMs + 60000) return false;
      const ageMs = nowMs - pubMs;
      const maxAgeMs = Math.max(1, Number(maxAgeHours) || 24) * 3600 * 1000;
      if (ageMs > maxAgeMs) return false;

      // Optional fixed release-hour gate (e.g. 5:00 AM Central for Mythical Morning; null/disabled for unscheduled channels like Flaawsome Talk)
      if (releaseHourLocal !== null && releaseHourLocal !== undefined && Number(releaseHourLocal) > 0) {
        const nowCentral = getCentralDateParts(nowMs, scheduleTz);
        const pubCentral = getCentralDateParts(pubMs, scheduleTz);
        const gateHour = Math.max(0, Math.min(23, Number(releaseHourLocal)));
        if (nowCentral.dateKey === pubCentral.dateKey && nowCentral.hour < gateHour) {
          const secsUntilGate =
            (gateHour - nowCentral.hour) * 3600 - nowCentral.minute * 60 - nowCentral.second;
          scheduleReleaseGateTimer(Math.max(1000, secsUntilGate * 1000));
          return false;
        }
      }
    }
    return true;
  };

  const loadThumbnailWithFallbacks = (videoId) => {
    const candidates = [
      `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    ];
    let idx = 0;
    isThumbLoaded = false;
    thumbImgEl.classList.remove('is-loaded');
    if (timeOverlayEl) timeOverlayEl.classList.remove('is-ready');

    const tryNext = () => {
      if (!currentEpisode || currentEpisode.videoId !== videoId) return;
      if (idx >= candidates.length) {
        isThumbLoaded = true;
        thumbImgEl.classList.add('is-loaded');
        syncThumbTimeOverlay();
        return;
      }
      const src = candidates[idx++];
      const probe = new Image();
      probe.onload = () => {
        if (!currentEpisode || currentEpisode.videoId !== videoId) return;
        // YouTube returns a tiny 120x90 gray placeholder when maxresdefault doesn't exist yet
        if (probe.naturalWidth <= 120 && idx < candidates.length) {
          tryNext();
          return;
        }
        thumbImgEl.src = src;
        requestAnimationFrame(() => {
          isThumbLoaded = true;
          thumbImgEl.classList.add('is-loaded');
          syncThumbTimeOverlay();
        });
      };
      probe.onerror = tryNext;
      probe.src = src;
    };

    tryNext();
  };

  // Optional system sound when this channel's cell pops up (per-channel "popupSound" in youtube-channels.json).
  // Skipped during the first seconds after page load so restoring an already-live episode stays quiet, and
  // silently ignored if the browser hasn't allowed audio yet (needs one click/key on the page first).
  let popupAudio = null;
  const playPopupChime = () => {
    if (!popupSound) return;
    if (typeof performance !== 'undefined' && performance.now() < 12000) return;
    try {
      if (!popupAudio) {
        popupAudio = new Audio(popupSound);
        popupAudio.preload = 'auto';
        popupAudio.volume = Math.max(0, Math.min(1, Number(popupSoundVolume)));
      }
      popupAudio.currentTime = 0;
      const p = popupAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  };

  const showCellWithEpisode = (ep) => {
    const isNewVideo = !currentEpisode || currentEpisode.videoId !== ep.videoId;
    currentEpisode = ep;

    if (hideFadeTimer) {
      clearTimeout(hideFadeTimer);
      hideFadeTimer = null;
    }
    isFadingOut = false;

    if (Number(ep.durationSec) > 0) {
      recordSharedEpisodeDuration(ep.videoId, ep.durationSec, { persistLayout, flushCloud: false });
    } else {
      ensureSharedEpisodeDuration(ep.videoId, { proxyUrl, persistLayout });
    }

    if (isNewVideo) {
      if (isPlaying) stopVideoToThumbnail();
      thumbImgEl.alt = ep.title || titleText || altLabel;
      loadThumbnailWithFallbacks(ep.videoId);
      syncPlayBtnTooltip();
    } else {
      syncThumbTimeOverlay();
    }

    if (!isVisibleNow) {
      isVisibleNow = true;
      playPopupChime();
      cellEl.classList.remove('is-fading-out');
      cellEl.style.display = '';
      void cellEl.offsetWidth;
      requestAnimationFrame(() => {
        cellEl.classList.add('is-visible');
        renderCellTitle();
        if (typeof onLayoutChange === 'function') onLayoutChange();
      });
    } else if (isNewVideo) {
      renderCellTitle();
    }
  };

  const hideCellGradually = ({ resetSize = false } = {}) => {
    if (!isVisibleNow && cellEl.style.display === 'none') return;
    isVisibleNow = false;
    isFadingOut = true;
    stopVideoToThumbnail();
    cellEl.classList.remove('is-visible');
    cellEl.classList.add('is-fading-out');

    if (hideFadeTimer) clearTimeout(hideFadeTimer);
    hideFadeTimer = setTimeout(() => {
      hideFadeTimer = null;
      if (!isVisibleNow) {
        isFadingOut = false;
        cellEl.style.display = 'none';
        cellEl.classList.remove('is-fading-out');
        if (resetSize && resetSizeOnDismiss && typeof onResetSize === 'function') {
          onResetSize();
        }
        if (typeof onLayoutChange === 'function') onLayoutChange();
      }
    }, Math.max(180, Number(fadeDurationMs) || 650));
  };

  const pushServerDismiss = (videoId) => {
    if (!proxyUrl || !videoId || Date.now() < goDaddyProxy404UntilMs) return;
    const qs = new URLSearchParams({ dismiss: 'add', id: videoId, _t: String(Date.now()) });
    fetch(`${proxyUrl}?${qs.toString()}`, { method: 'GET', cache: 'no-store', keepalive: true }).catch(() => {});
  };

  const dismissCurrentEpisode = () => {
    const vid = currentEpisode?.videoId;
    lastLiveTimeSec = 0;
    if (demoModeActive) {
      // In demo/test mode, fade out & repack cleanly without permanently burning today's videoId
      demoHiddenNow = true;
      stopVideoToThumbnail({ flushProgress: false });
      hideCellGradually({ resetSize: true });
      return;
    }
    if (vid) {
      clearEpisodeProgress(vid);
      dismissedSet.add(vid);
      persistLocalDismissed();
      pushServerDismiss(vid);
    }
    stopVideoToThumbnail({ flushProgress: false });
    hideCellGradually({ resetSize: true });
  };

  const sendYtMessage = (iframe, payload) => {
    if (!iframe?.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify(payload), '*');
    } catch (_) {}
  };

  const startPlaybackInCell = () => {
    if (!currentEpisode?.videoId || isFadingOut) return;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('msd-yt-popup-play', { detail: { cellId: ids.cellId } }));
    }
    stopVideoToThumbnail({ flushProgress: false });

    const vid = currentEpisode.videoId;
    const savedSec = resumeEnabled ? (sharedProgressMap.get(vid) || 0) : 0;
    const minSec = Math.max(1, Number(resumeMinSec) || 5);
    const rewind = Math.max(0, Number(resumeRewindSec) || 0);
    const resumeAtSec = savedSec >= minSec ? Math.max(0, Math.floor(savedSec - rewind)) : 0;

    isPlaying = true;
    hasReceivedYtAck = false;
    lastLiveTimeSec = resumeAtSec;
    lastLiveDurSec = 0;
    pendingSeekSec = resumeAtSec;
    moduleEl.classList.add('is-playing');
    if (timeOverlayEl) timeOverlayEl.classList.remove('is-ready');
    if (hoverActionsEl) hoverActionsEl.style.display = 'none';

    const originParam =
      typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';
    const startParam = resumeAtSec > 0 ? `&start=${resumeAtSec}` : '';

    const iframe = document.createElement('iframe');
    iframe.src =
      `https://www.youtube.com/embed/${encodeURIComponent(vid)}` +
      `?autoplay=1${startParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${originParam}`;
    iframe.title = currentEpisode.title || titleText || altLabel;
    iframe.frameBorder = '0';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';

    const registerYtStateListener = () => {
      if (iframe !== activeIframe || hasReceivedYtAck) return;
      sendYtMessage(iframe, { event: 'listening', id: ytWidgetId, channel: 'widget' });
      sendYtMessage(iframe, {
        event: 'command',
        func: 'addEventListener',
        args: ['onStateChange'],
        id: ytWidgetId,
        channel: 'widget'
      });
    };

    iframe.addEventListener('load', () => {
      registerYtStateListener();
      let attempts = 0;
      if (ytHandshakePollId) clearInterval(ytHandshakePollId);
      ytHandshakePollId = setInterval(() => {
        if (hasReceivedYtAck || iframe !== activeIframe || ++attempts > 30) {
          clearInterval(ytHandshakePollId);
          ytHandshakePollId = null;
          return;
        }
        registerYtStateListener();
      }, 500);
    });

    activeIframe = iframe;
    videoWrapEl.replaceChildren(iframe);
    videoWrapEl.style.display = 'flex';
    if (playingBarEl) playingBarEl.style.display = 'flex';
  };

  // Listen for YouTube embed telemetry (currentTime progress + ENDED === 0 + PAUSED === 2)
  if (typeof window !== 'undefined') {
    window.addEventListener('message', (e) => {
      if (!isPlaying || !activeIframe?.contentWindow || e.source !== activeIframe.contentWindow) return;
      let msg = null;
      try {
        msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch (_) {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      hasReceivedYtAck = true;

      if (msg.event === 'infoDelivery' && msg.info && typeof msg.info === 'object') {
        if (typeof msg.info.duration === 'number' && msg.info.duration > 0) {
          lastLiveDurSec = msg.info.duration;
          if (currentEpisode?.videoId) {
            recordSharedEpisodeDuration(currentEpisode.videoId, lastLiveDurSec, {
              persistLayout,
              flushCloud: false
            });
          }
        }
        if (typeof msg.info.currentTime === 'number' && msg.info.currentTime >= 0) {
          // Belt-and-suspenders seek guarantee if embed started at 0 despite &start=
          if (pendingSeekSec > 0) {
            const target = pendingSeekSec;
            pendingSeekSec = 0;
            if (msg.info.currentTime < Math.max(1, target - 4)) {
              sendYtMessage(activeIframe, {
                event: 'command',
                func: 'seekTo',
                args: [target, true],
                id: ytWidgetId,
                channel: 'widget'
              });
            }
          } else if (msg.info.currentTime > 1) {
            lastLiveTimeSec = msg.info.currentTime;
            if (currentEpisode?.videoId) {
              saveEpisodeProgress(currentEpisode.videoId, lastLiveTimeSec, lastLiveDurSec, {
                flushCloud: false
              });
            }
          }
        }
      }

      const playerState =
        msg.event === 'onStateChange' && typeof msg.info === 'number'
          ? msg.info
          : msg.event === 'infoDelivery' && msg.info && typeof msg.info.playerState === 'number'
            ? msg.info.playerState
            : null;
      if (playerState === 0) {
        dismissCurrentEpisode();
      } else if (playerState === 2) {
        moduleEl.classList.add('is-paused');
        if (currentEpisode?.videoId && lastLiveTimeSec > 0) {
          saveEpisodeProgress(currentEpisode.videoId, lastLiveTimeSec, lastLiveDurSec, {
            flushCloud: true
          });
        }
      } else if (playerState === 1 || playerState === 3) {
        moduleEl.classList.remove('is-paused');
      }
    });

    const flushActivePlaybackProgress = () => {
      if (isPlaying && currentEpisode?.videoId && lastLiveTimeSec > 0) {
        saveEpisodeProgress(currentEpisode.videoId, lastLiveTimeSec, lastLiveDurSec, {
          flushCloud: true
        });
      }
    };
    window.addEventListener('pagehide', flushActivePlaybackProgress);
    window.addEventListener('beforeunload', flushActivePlaybackProgress);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushActivePlaybackProgress();
      }
    });

    // Refresh centered thumbnail time display immediately once async duration probe finishes
    window.addEventListener('msd-yt-duration-known', (e) => {
      if (e.detail?.videoId && currentEpisode?.videoId === e.detail.videoId) {
        syncPlayBtnTooltip();
      }
    });

    // Courtesy audio handoff: if another YouTube popup cell starts playing, return this cell to thumbnail
    window.addEventListener('msd-yt-popup-play', (e) => {
      if (isPlaying && e.detail?.cellId && e.detail.cellId !== ids.cellId) {
        stopVideoToThumbnail();
      }
    });

    // Movies-App Escape shortcut: stops video player back to thumbnail without dismissing the cell
    const shortcutLower = String(demoShortcutKey || '').toLowerCase();
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isPlaying) {
        stopVideoToThumbnail();
        return;
      }
      if (
        testMode &&
        shortcutLower &&
        String(e.key || '').toLowerCase() === shortcutLower &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
          return;
        }
        toggleDemo();
      }
    });
  }

  let latestFetchedEpisode = demoModeActive ? { ...demoFallbackEp } : null;
  try {
    const cachedEp = JSON.parse(localStorage.getItem(episodeCacheKey) || 'null');
    if (cachedEp && cachedEp.videoId && cachedEp.publishedMs) {
      latestFetchedEpisode = cachedEp;
    }
  } catch (_) {}

  const evaluateAndSyncVisibility = () => {
    if (latestFetchedEpisode && isEpisodeEligibleNow(latestFetchedEpisode)) {
      showCellWithEpisode(latestFetchedEpisode);
    } else if (isVisibleNow && !isPlaying) {
      hideCellGradually({ resetSize: false });
    }
  };

  // Determine whether we are currently inside the JCV peak polling window (e.g. 3:00 PM - 5:00 PM Central on weekdays)
  const getActivePollConfig = (nowMs = Date.now()) => {
    const baseMin = Math.max(0.5, Number(refreshMin) || 5);
    const peakMin = Number(peakRefreshMin) || 0;
    const hasPeakWindow =
      peakMin > 0 &&
      peakStartHourLocal !== null &&
      peakStartHourLocal !== undefined &&
      peakEndHourLocal !== null &&
      peakEndHourLocal !== undefined &&
      Number.isFinite(Number(peakStartHourLocal)) &&
      Number.isFinite(Number(peakEndHourLocal));

    if (!hasPeakWindow) {
      return {
        inPeak: false,
        delayMs: baseMin * 60 * 1000,
        proxyTtlSec: Math.max(45, Math.min(600, Math.round(baseMin * 60 * 0.6)))
      };
    }

    const nowCentral = getCentralDateParts(nowMs, scheduleTz);
    const isWeekend = nowCentral.weekday === 'Sat' || nowCentral.weekday === 'Sun';
    const isPeakDay = !peakWeekdaysOnly || !isWeekend;
    const nowSec = nowCentral.hour * 3600 + nowCentral.minute * 60 + nowCentral.second;
    const startSec = Math.max(0, Math.min(24, Number(peakStartHourLocal))) * 3600;
    const endSec = Math.max(0, Math.min(24, Number(peakEndHourLocal))) * 3600;

    const inWindow =
      isPeakDay &&
      (startSec < endSec
        ? nowSec >= startSec && nowSec < endSec
        : nowSec >= startSec || nowSec < endSec);

    if (inWindow) {
      const effectivePeakMin = Math.max(0.5, peakMin);
      return {
        inPeak: true,
        delayMs: effectivePeakMin * 60 * 1000,
        proxyTtlSec: Math.max(45, Math.min(300, Math.floor(effectivePeakMin * 60 * 0.75)))
      };
    }

    let nextDelayMs = baseMin * 60 * 1000;
    // If today is a peak day and the peak window starts sooner than the next normal 5-min poll, wake up right at peak start!
    if (isPeakDay && nowSec < startSec) {
      const msUntilPeakStart = (startSec - nowSec) * 1000 + 250;
      if (msUntilPeakStart > 1000 && msUntilPeakStart < nextDelayMs) {
        nextDelayMs = msUntilPeakStart;
      }
    }

    return {
      inPeak: false,
      delayMs: nextDelayMs,
      proxyTtlSec: Math.max(45, Math.min(600, Math.round(baseMin * 60 * 0.6)))
    };
  };

  const fetchFromLocalViteDevMiddleware = async () => {
    if (typeof window === 'undefined') return null;
    const host = window.location?.hostname || '';
    if (host !== 'localhost' && host !== '127.0.0.1') return null;
    const res = await fetch(`/__msd_yt_rss?channel_id=${encodeURIComponent(channelId)}&_t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const xml = await res.text();
    return parseYoutubeAtomXmlToLatestFullEpisode(xml);
  };

  const fetchFromGoDaddyProxy = async (proxyTtlSec = 180) => {
    if (!proxyUrl || Date.now() < goDaddyProxy404UntilMs) return null;
    const url = `${proxyUrl}?channel_id=${encodeURIComponent(channelId)}&ttl=${proxyTtlSec}&_t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (res.status === 404) {
      // Proxy file not uploaded to GoDaddy /api/ yet — cool down 404 probes for 30m and use live UU RSS fallback
      goDaddyProxy404UntilMs = Date.now() + 30 * 60 * 1000;
      return null;
    }
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.ok) return null;
    if (Array.isArray(data.dismissedIds)) {
      let added = false;
      data.dismissedIds.forEach((id) => {
        if (typeof id === 'string' && id.length === 11 && !dismissedSet.has(id)) {
          dismissedSet.add(id);
          added = true;
        }
      });
      if (added) persistLocalDismissed();
    }
    return data.episode || null;
  };

  const parseRss2JsonItems = (items) => {
    if (!Array.isArray(items)) return null;
    const fullItem = items.find(
      (it) => it && typeof it.link === 'string' && !it.link.includes('/shorts/')
    );
    if (!fullItem) return null;

    let vid = '';
    const guidMatch = String(fullItem.guid || '').match(/yt:video:([A-Za-z0-9_-]{11})/);
    if (guidMatch) {
      vid = guidMatch[1];
    } else {
      const linkMatch = String(fullItem.link || '').match(/[?&]v=([A-Za-z0-9_-]{11})/);
      if (linkMatch) vid = linkMatch[1];
    }
    if (vid.length !== 11) return null;

    const rawPub = String(fullItem.pubDate || '').trim();
    const isoPub = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(rawPub)
      ? `${rawPub.replace(' ', 'T')}Z`
      : rawPub;
    const pubMs = Date.parse(isoPub);
    if (!Number.isFinite(pubMs)) return null;

    return {
      videoId: vid,
      title: String(fullItem.title || '').trim(),
      published: new Date(pubMs).toISOString(),
      publishedMs: pubMs,
      thumbnailUrl: `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`
    };
  };

  const fetchFromDirectRssFallback = async () => {
    // Crucial: query YouTube's real-time UU uploads playlist feed with a per-minute cache-buster (&t=...)
    // so neither Google's channel_id edge cache nor rss2json's 24-hr URL cache ever serves yesterday's video!
    const minuteBucket = Math.floor(Date.now() / 60000);
    const uploadsId = toUploadsPlaylistId(channelId);
    const candidateRssUrls = [];
    if (uploadsId) {
      candidateRssUrls.push(
        `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(uploadsId)}&t=${minuteBucket}`
      );
    }
    candidateRssUrls.push(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}&t=${minuteBucket}`
    );

    for (const rssUrl of candidateRssUrls) {
      try {
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok) continue;
        const data = await res.json();
        const ep = parseRss2JsonItems(data?.items);
        if (ep) return ep;
      } catch (_) {}
    }
    return null;
  };

  let isFetchingFeed = false;
  let lastFeedFetchAtMs = 0;
  const refreshEpisodeFeed = async () => {
    if (isFetchingFeed) return;
    isFetchingFeed = true;
    lastFeedFetchAtMs = Date.now();
    try {
      const { proxyTtlSec } = getActivePollConfig();
      let ep = null;
      try {
        ep = await fetchFromLocalViteDevMiddleware();
      } catch (_) {
        ep = null;
      }
      if (!ep) {
        try {
          ep = await fetchFromGoDaddyProxy(proxyTtlSec);
        } catch (_) {
          ep = null;
        }
      }
      if (!ep) {
        try {
          ep = await fetchFromDirectRssFallback();
        } catch (_) {
          ep = null;
        }
      }
      if (ep && ep.videoId) {
        latestFetchedEpisode = ep;
        try {
          localStorage.setItem(episodeCacheKey, JSON.stringify(ep));
        } catch (_) {}
      }
      evaluateAndSyncVisibility();
    } finally {
      isFetchingFeed = false;
    }
  };

  // Optional daily scheduled release check (e.g. 05:00:20 Central for Mythical Morning)
  const scheduleNextDailyReleaseCheck = () => {
    if (releaseTimerId) {
      clearTimeout(releaseTimerId);
      releaseTimerId = null;
    }
    if (releaseHourLocal === null || releaseHourLocal === undefined || Number(releaseHourLocal) <= 0) {
      return;
    }
    const nowCentral = getCentralDateParts(Date.now(), scheduleTz);
    const gateHour = Math.max(0, Math.min(23, Number(releaseHourLocal)));
    const nowSecOfDay = nowCentral.hour * 3600 + nowCentral.minute * 60 + nowCentral.second;
    const targetSecOfDay = gateHour * 3600 + 20;
    const deltaSec =
      nowSecOfDay < targetSecOfDay
        ? targetSecOfDay - nowSecOfDay
        : 86400 - nowSecOfDay + targetSecOfDay;

    releaseTimerId = setTimeout(() => {
      refreshEpisodeFeed();
      scheduleNextDailyReleaseCheck();
    }, Math.max(5000, deltaSec * 1000));
  };

  // Adaptive polling loop: switches automatically between normal cadence (e.g. 5m) and peak window cadence (e.g. 1m from 3pm-5pm Central)
  const scheduleNextPoll = () => {
    if (pollTimerId) {
      clearTimeout(pollTimerId);
      pollTimerId = null;
    }
    if (Number(refreshMin) <= 0 && Number(peakRefreshMin) <= 0) return;
    const { delayMs } = getActivePollConfig();
    pollTimerId = setTimeout(async () => {
      if (document.visibilityState === 'visible') {
        await refreshEpisodeFeed();
      }
      scheduleNextPoll();
    }, Math.max(15000, delayMs));
  };

  // Sync cross-device dismissals & resume timestamps via view-prefs.js
  if (persistLayout) {
    onLayoutPrefsSync((cloudLayout) => {
      if (cloudLayout?.ytDurations && typeof cloudLayout.ytDurations === 'object') {
        let durUpdated = false;
        Object.entries(cloudLayout.ytDurations).forEach(([vid, rawDur]) => {
          const n = Number(rawDur);
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > 0 && sharedDurationMap.get(vid) !== Math.round(n)) {
            sharedDurationMap.set(vid, Math.round(n));
            durUpdated = true;
          }
        });
        if (durUpdated) {
          writeLocalDurationSnapshot();
          syncPlayBtnTooltip();
        }
      }
      if (cloudLayout?.ytProgress && typeof cloudLayout.ytProgress === 'object') {
        let progUpdated = false;
        Object.entries(cloudLayout.ytProgress).forEach(([vid, rawSec]) => {
          const n = Number(rawSec);
          const cur = sharedProgressMap.get(vid) || 0;
          if (/^[A-Za-z0-9_-]{11}$/.test(vid) && Number.isFinite(n) && n > cur) {
            sharedProgressMap.set(vid, Math.round(n));
            progUpdated = true;
          }
        });
        if (progUpdated) {
          writeLocalProgressSnapshot();
          syncPlayBtnTooltip();
        }
      }
      if (!Array.isArray(cloudLayout?.gmmDismissed)) return;
      let changed = false;
      cloudLayout.gmmDismissed.forEach((id) => {
        if (typeof id === 'string' && id.length === 11 && !dismissedSet.has(id)) {
          dismissedSet.add(id);
          changed = true;
        }
      });
      if (changed) {
        try {
          localStorage.setItem(
            LOCAL_DISMISSED_KEY,
            JSON.stringify(Array.from(dismissedSet).slice(-MAX_STORED_DISMISSED))
          );
        } catch (_) {}
        if (currentEpisode && dismissedSet.has(currentEpisode.videoId) && !demoModeActive) {
          hideCellGradually({ resetSize: true });
        }
      }
    });
  }

  // Re-evaluate title promotion (MYTHICAL MORNING vs MYTHICAL MORNING · <EPISODE>) whenever cell expands/shrinks
  if (typeof ResizeObserver === 'function') {
    let lastW = 0;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        if (w > 0 && w !== lastW) {
          lastW = w;
          renderCellTitle();
        }
      }
    });
    ro.observe(cellEl);
  }

  if (typeof MutationObserver === 'function') {
    const classMo = new MutationObserver(() => {
      syncSizeBadges();
    });
    classMo.observe(cellEl, { attributes: true, attributeFilter: ['class'] });
  }
  syncSizeBadges();

  // Wire buttons & click interactions
  const handleCycleSizeClick = (e) => {
    e.stopPropagation();
    if (typeof onCycleSize === 'function') onCycleSize({ isPlaying });
    syncSizeBadges();
    requestAnimationFrame(() => {
      syncSizeBadges();
      renderCellTitle();
    });
  };

  if (thumbResizeEl) {
    thumbResizeEl.addEventListener('click', handleCycleSizeClick);
  }
  if (playBtnEl) {
    playBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      startPlaybackInCell();
    });
  }
  if (dismissBtnEl) {
    dismissBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissCurrentEpisode();
    });
  }
  if (dismissPlayEl) {
    dismissPlayEl.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissCurrentEpisode();
    });
  }
  if (resizePlayingEl) {
    resizePlayingEl.addEventListener('click', handleCycleSizeClick);
  }
  // Skip back / forward 5s (same step as the ← / → keys in the YouTube player)
  const SKIP_SEC = 5;
  const wireSkip = (btn, dir) => {
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isPlaying || !activeIframe) return;
      let target = Math.max(0, lastLiveTimeSec + dir * SKIP_SEC);
      if (lastLiveDurSec > 0) target = Math.min(target, lastLiveDurSec);
      lastLiveTimeSec = target;
      sendYtMessage(activeIframe, {
        event: 'command',
        func: 'seekTo',
        args: [target, true],
        id: ytWidgetId,
        channel: 'widget'
      });
    });
  };
  wireSkip(playingBarEl?.querySelector('.msd-gmm-skip-back-btn'), -1);
  wireSkip(playingBarEl?.querySelector('.msd-gmm-skip-fwd-btn'), 1);

  if (pauseThumbEl) {
    pauseThumbEl.addEventListener('click', (e) => {
      e.stopPropagation();
      stopVideoToThumbnail({ flushProgress: true });
    });
  }

  // Clicking the thumbnail card (when not playing and not clicking an action button) steps cell size 1x1 -> 2x2 -> 3x3 -> 4x4 -> 1x1
  moduleEl.addEventListener('click', (e) => {
    if (isPlaying) return;
    if (e.target.closest('.msd-gmm-action-btn')) return;
    if (typeof onCycleSize === 'function') onCycleSize({ isPlaying });
    syncSizeBadges();
    requestAnimationFrame(() => {
      syncSizeBadges();
      renderCellTitle();
    });
  });

  // Clicking the paired title underneath also steps cell size (handy even mid-playback without interrupting the iframe!)
  if (titleEl) {
    titleEl.style.cursor = 'pointer';
    titleEl.addEventListener('click', handleCycleSizeClick);
  }

  // Render cached episode immediately if already fresh, then fetch live feed on startup
  evaluateAndSyncVisibility();
  refreshEpisodeFeed();
  scheduleNextDailyReleaseCheck();
  scheduleNextPoll();

  const handleWakeOrReturn = () => {
    if (document.visibilityState === 'visible') {
      // Avoid duplicate rapid fires on startup focus, while waking immediately after >= 45s away/asleep
      if (Date.now() - lastFeedFetchAtMs >= 45000) {
        refreshEpisodeFeed();
      }
      scheduleNextDailyReleaseCheck();
      scheduleNextPoll();
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshEpisodeFeed();
      scheduleNextDailyReleaseCheck();
      scheduleNextPoll();
    }
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', handleWakeOrReturn);
    window.addEventListener('pageshow', handleWakeOrReturn);
    window.addEventListener('online', handleWakeOrReturn);
    // Overnight Mac/iPad lid-wake watchdog: if wall clock jumped past active poll interval while tab stayed visible, refresh immediately
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const { delayMs } = getActivePollConfig();
      if (Date.now() - lastFeedFetchAtMs >= Math.max(90000, delayMs + 30000)) {
        refreshEpisodeFeed();
        scheduleNextDailyReleaseCheck();
        scheduleNextPoll();
      }
    }, 30000);
  }

  const toggleDemo = (forceVisible) => {
    const nextShow = typeof forceVisible === 'boolean' ? forceVisible : !isVisibleNow;
    if (nextShow) {
      demoModeActive = true;
      demoHiddenNow = false;
      const ep = latestFetchedEpisode || { ...demoFallbackEp };
      latestFetchedEpisode = ep;
      showCellWithEpisode(ep);
    } else {
      demoHiddenNow = true;
      hideCellGradually({ resetSize: true });
    }
    return nextShow;
  };

  return {
    ch: chTag,
    cellId: ids.cellId,
    channelId,
    title: titleText,
    refreshNow: refreshEpisodeFeed,
    dismissCurrent: dismissCurrentEpisode,
    toggleDemo
  };
}

export function initMythicalMorningModule(opts = {}) {
  return initYoutubePopupModule({
    ch: 'Y1',
    releaseHourLocal: 5,
    titleText: 'MYTHICAL MORNING',
    altLabel: 'Good Mythical Morning',
    demoShortcutKey: 'g',
    ...opts
  });
}

const FALLBACK_YOUTUBE_CHANNELS = [
  {
    ch: 'Y1',
    channelId: 'UC4PooiX37Pld1T8J5SYT-SQ',
    handle: '@goodmythicalmorning',
    title: 'MYTHICAL MORNING',
    tz: 'America/Chicago',
    releaseHourLocal: 5,
    refreshMin: 5,
    maxAgeHours: 24,
    enabled: true
  },
  {
    ch: 'Y2',
    channelId: 'UCF6-DtXR5feBLW8k2WJpsTw',
    handle: '@flaawsometalk',
    title: 'FLAAWSOME TALK',
    tz: 'America/Chicago',
    releaseHourLocal: null,
    refreshMin: 5,
    peakRefreshMin: 1,
    peakStartHour: 15,
    peakEndHour: 17,
    peakWeekdaysOnly: true,
    maxAgeHours: 24,
    enabled: true
  },
  {
    ch: 'Y3',
    channelId: 'UC1yNl2E66ZzKApQdRuTQ4tw',
    handle: '@SabineHossenfelder',
    title: 'SABINE HOSSENFELDER',
    tz: 'America/Chicago',
    releaseHourLocal: null,
    refreshMin: 5,
    peakRefreshMin: 1,
    peakStartHour: 10,
    peakEndHour: 11,
    peakWeekdaysOnly: false,
    maxAgeHours: 24,
    enabled: true
  },
  {
    ch: 'Y4',
    channelId: 'UCDVb4m_5QHhZElT47E1oODg',
    handle: '@TheDaveCullenShow',
    title: 'THE DAVE CULLEN SHOW',
    tz: 'America/Chicago',
    releaseHourLocal: null,
    refreshMin: 5,
    maxAgeHours: 24,
    enabled: true
  }
];

function buildYoutubeChannelCellDom(chTag, titleText) {
  const domIds = {
    cellId: `msdCell${chTag}`,
    moduleId: `msdModule${chTag}`,
    thumbId: `msd${chTag}Thumb`,
    timeOverlayId: `msd${chTag}TimeOverlay`,
    timeValId: `msd${chTag}TimeVal`,
    timeSuffixId: `msd${chTag}TimeSuffix`,
    hoverActionsId: `msd${chTag}HoverActions`,
    thumbResizeBtnId: `msd${chTag}ThumbResizeBtn`,
    playBtnId: `msd${chTag}PlayBtn`,
    dismissBtnId: `msd${chTag}DismissBtn`,
    videoWrapId: `msd${chTag}VideoWrap`,
    playingActionsId: `msd${chTag}PlayingActions`,
    resizeBtnId: `msd${chTag}ResizeBtn`,
    pauseToThumbBtnId: `msd${chTag}PauseThumbBtn`,
    playingDismissBtnId: `msd${chTag}PlayingDismissBtn`,
    titleId: `msd${chTag}Title`
  };

  let cell = document.getElementById(domIds.cellId);
  if (cell) {
    return { cell, domIds };
  }

  const label = titleText || chTag;
  cell = document.createElement('div');
  cell.id = domIds.cellId;
  cell.className = 'msd-cell msd-cell-gmm';
  cell.dataset.ytCh = chTag;
  cell.dataset.assocGroup = 'youtube';
  cell.style.display = 'none';
  cell.innerHTML = `
    <section id="${domIds.moduleId}" class="msd-module msd-module-gmm" aria-label="${label} Episode">
      <img id="${domIds.thumbId}" class="msd-gmm-thumb" alt="${label}" draggable="false">
      <div id="${domIds.timeOverlayId}" class="msd-gmm-time-overlay" aria-hidden="true">
        <div class="msd-gmm-time-row">
          <span id="${domIds.timeValId}" class="msd-gmm-time-val"></span>
          <span id="${domIds.timeSuffixId}" class="msd-gmm-time-suffix" style="display: none;">left</span>
        </div>
      </div>
      <div id="${domIds.hoverActionsId}" class="msd-gmm-hover-actions" role="group" aria-label="Episode actions">
        <button
          id="${domIds.thumbResizeBtnId}"
          class="msd-gmm-action-btn msd-gmm-resize-btn"
          type="button"
          aria-label="Cycle cell size 1x to 4x"
          title="Cycle size (1× → 2× → 3× → 4×)"
        >1×</button>
        <button
          id="${domIds.playBtnId}"
          class="msd-gmm-action-btn msd-gmm-play-btn"
          type="button"
          aria-label="Play episode in cell"
          title="Play episode"
        >
          <i class="fa-solid fa-play" aria-hidden="true"></i>
        </button>
        <button
          id="${domIds.dismissBtnId}"
          class="msd-gmm-action-btn msd-gmm-dismiss-btn"
          type="button"
          aria-label="Dismiss episode"
          title="Dismiss until next episode"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <div id="${domIds.videoWrapId}" class="msd-gmm-video-wrap" style="display: none;"></div>
      <div id="${domIds.playingActionsId}" class="msd-gmm-playing-actions" role="group" aria-label="Playback cell controls" style="display: none;">
        <button
          class="msd-gmm-action-btn msd-gmm-skip-btn msd-gmm-skip-back-btn"
          type="button"
          aria-label="Skip back 5 seconds"
          title="Back 5 seconds"
        >&#8592;</button>
        <button
          class="msd-gmm-action-btn msd-gmm-skip-btn msd-gmm-skip-fwd-btn"
          type="button"
          aria-label="Skip forward 5 seconds"
          title="Forward 5 seconds"
        >&#8594;</button>
        <button
          id="${domIds.resizeBtnId}"
          class="msd-gmm-action-btn msd-gmm-resize-btn"
          type="button"
          aria-label="Cycle video size 1x to 4x"
          title="Cycle size (1× → 2× → 3× → 4×)"
        >1×</button>
        <button
          id="${domIds.pauseToThumbBtnId}"
          class="msd-gmm-action-btn msd-gmm-pause-btn"
          type="button"
          aria-label="Pause to thumbnail and save spot"
          title="Pause to thumbnail (resume later)"
        >
          <i class="fa-solid fa-pause" aria-hidden="true"></i>
        </button>
        <button
          id="${domIds.playingDismissBtnId}"
          class="msd-gmm-action-btn msd-gmm-dismiss-btn"
          type="button"
          aria-label="Stop and dismiss episode for today"
          title="Stop &amp; dismiss for today"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    </section>
    <div id="${domIds.titleId}" class="msd-cell-title"></div>
  `;
  const titleNode = cell.querySelector(`#${domIds.titleId}`);
  if (titleNode) titleNode.textContent = label;
  return { cell, domIds };
}

export async function initYoutubeChannelsSeries({
  enabled = true,
  jsonUrl = './data/youtube-channels.json',
  proxyUrl = DEFAULT_PROXY_URL,
  defaultTz = 'America/Chicago',
  defaultRefreshMin = 5,
  defaultMaxAgeHours = 24,
  showChInTitle = false,
  showEpisodeWhenWide = true,
  resetSizeOnDismiss = true,
  resumeEnabled = true,
  resumeRewindSec = 2,
  resumeMinSec = 5,
  showThumbTime = true,
  thumbTimeSpanGrowth = 0.28,
  fadeDurationMs = 650,
  persistLayout = true,
  channelOverrides = {},
  testChannels = {},
  onRegisterExpandableCell = null,
  onCycleCellSize = null,
  onResetCellSize = null,
  onLayoutChange = null
} = {}) {
  const byCh = {};
  const catalog = [];

  if (!enabled) {
    return { byCh, catalog, toggleDemo: () => false };
  }

  const gridEl = document.getElementById('msdGrid');
  if (!gridEl) {
    return { byCh, catalog, toggleDemo: () => false };
  }

  let rawEntries = FALLBACK_YOUTUBE_CHANNELS;
  if (jsonUrl) {
    try {
      const res = await fetch(`${jsonUrl}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed) && parsed.length > 0) {
          rawEntries = parsed;
        }
      }
    } catch (_) {}
  }

  const anchorBeforeEl =
    document.getElementById('msdCellWatch') ||
    document.getElementById('msdCellSkycamA') ||
    null;

  const activeSummary = [];
  const retiredSummary = [];

  rawEntries.forEach((rawEntry, idx) => {
    if (!rawEntry || typeof rawEntry !== 'object') return;
    const chTag = normalizeYtChannelTag(rawEntry.ch, idx + 1);
    const override =
      channelOverrides[chTag] ||
      channelOverrides[rawEntry.channelId] ||
      {};
    const isChannelEnabled = rawEntry.enabled !== false && override.enabled !== false;
    const entry = { ...rawEntry, ...override, ch: chTag, enabled: isChannelEnabled };
    catalog.push(entry);

    // Like World Channels: when enabled === false, the Y# slot stays permanently reserved (0 DOM, 0 polling)
    if (entry.enabled === false || !entry.channelId) {
      retiredSummary.push(`${chTag} (${entry.title || 'OFF'})`);
      return;
    }

    const { cell, domIds } = buildYoutubeChannelCellDom(chTag, entry.title);
    if (!cell.parentElement) {
      if (anchorBeforeEl && anchorBeforeEl.parentElement === gridEl) {
        gridEl.insertBefore(cell, anchorBeforeEl);
      } else {
        gridEl.appendChild(cell);
      }
    }

    if (typeof onRegisterExpandableCell === 'function') {
      onRegisterExpandableCell(domIds.cellId);
    }

    const isTestOn = Boolean(
      testChannels === true ||
      (testChannels && typeof testChannels === 'object' && testChannels[chTag]) ||
      entry.testMode
    );

    const ctrl = initYoutubePopupModule({
      ch: chTag,
      showChInTitle,
      enabled: true,
      channelId: entry.channelId,
      proxyUrl: entry.proxyUrl || proxyUrl,
      scheduleTz: entry.tz || defaultTz,
      releaseHourLocal:
        entry.releaseHourLocal !== undefined ? entry.releaseHourLocal : null,
      maxAgeHours: Number(entry.maxAgeHours) || defaultMaxAgeHours,
      refreshMin:
        entry.refreshMin !== undefined ? Number(entry.refreshMin) : defaultRefreshMin,
      peakRefreshMin:
        entry.peakRefreshMin !== undefined ? Number(entry.peakRefreshMin) : 0,
      peakStartHourLocal:
        entry.peakStartHour !== undefined ? entry.peakStartHour : null,
      peakEndHourLocal:
        entry.peakEndHour !== undefined ? entry.peakEndHour : null,
      peakWeekdaysOnly:
        entry.peakWeekdaysOnly !== undefined ? Boolean(entry.peakWeekdaysOnly) : true,
      titleText: entry.title || chTag,
      altLabel: entry.title || chTag,
      showEpisodeWhenWide:
        entry.showEpisodeWhenWide !== undefined
          ? Boolean(entry.showEpisodeWhenWide)
          : showEpisodeWhenWide,
      resetSizeOnDismiss:
        entry.resetSizeOnDismiss !== undefined
          ? Boolean(entry.resetSizeOnDismiss)
          : resetSizeOnDismiss,
      popupSound: entry.popupSound || '',
      popupSoundVolume: entry.popupSoundVolume !== undefined ? Number(entry.popupSoundVolume) : 0.7,
      resumeEnabled,
      resumeRewindSec,
      resumeMinSec,
      showThumbTime,
      thumbTimeSpanGrowth,
      fadeDurationMs,
      persistLayout,
      testMode: isTestOn,
      demoShortcutKey: entry.demoShortcutKey || '',
      domIds,
      onCycleSize: () => {
        if (typeof onCycleCellSize === 'function') {
          onCycleCellSize(domIds.cellId, { ignoreTimeout: true });
        }
      },
      onResetSize: () => {
        if (typeof onResetCellSize === 'function') {
          onResetCellSize(domIds.cellId);
        }
      },
      onLayoutChange
    });

    byCh[chTag] = ctrl;
    activeSummary.push(`${chTag} ${entry.title || entry.channelId}`);
  });

  console.log(
    `📺 MSD YouTube Channels: ${activeSummary.length} active (${activeSummary.join(', ') || 'none'})` +
      (retiredSummary.length > 0 ? ` · ${retiredSummary.length} retired (${retiredSummary.join(', ')})` : '')
  );

  const toggleDemo = (chInput = 'Y1', forceVisible) => {
    const key = normalizeYtChannelTag(chInput);
    return byCh[key]?.toggleDemo?.(forceVisible) ?? false;
  };

  return {
    byCh,
    catalog,
    toggleDemo,
    refreshAll: () => Object.values(byCh).forEach((c) => c.refreshNow?.())
  };
}
