// =============================================================================
// 🐓 MYTHICAL-MORNING.JS - Spontaneous 5:00 AM Central Weekday YouTube Popup Cell
//
// Behavior:
//   - Polls Good Mythical Morning (@goodmythicalmorning, UC4PooiX37Pld1T8J5SYT-SQ)
//     via GoDaddy RSS proxy (with automatic direct RSS-JSON browser fallback).
//   - Filters out YouTube Shorts (/shorts/) so only full weekday episodes qualify.
//   - Spontaneously pops up as of 5:00 AM Central Time (America/Chicago) when a
//     fresh unwatched episode is available (within maxAgeHours).
//   - Clean full-bleed HD thumbnail (no center play triangle covering artwork):
//       * Click thumbnail (or cell title) -> cycles cell size 1x1 -> 2x2 -> 3x3 -> 4x4
//       * Hover cell -> reveals discrete Movies-App-style lower-right circular
//         Play (▶) and Dismiss (×) buttons (extensible flex container for future buttons).
//   - Clicking Play (▶) launches the episode in-cell (Movies-App .trailer-video-wrap
//     style with full YouTube native controls & audio).
//   - Automatically fades out & disappears when the episode finishes playing
//     (YouTube postMessage playerState === 0 ENDED), OR immediately in 1 click
//     via the discrete on-hover Dismiss (×) button!
// =============================================================================

import { getLayoutPrefs, onLayoutPrefsSync, saveLayoutPrefs } from './view-prefs.js';

const DEFAULT_CHANNEL_ID = 'UC4PooiX37Pld1T8J5SYT-SQ'; // Good Mythical Morning
const DEFAULT_PROXY_URL  = 'https://randymillerportfolio.com/api/gmm-proxy.php';
const LOCAL_DISMISSED_KEY = 'msd_gmm_dismissed_ids_v1';
const LOCAL_EPISODE_CACHE_KEY = 'msd_gmm_latest_ep_v1';
const MAX_STORED_DISMISSED = 40;
const DEMO_FALLBACK_EPISODE = {
  videoId: 'FKgr7HDuHlI',
  title: 'Who Makes The Best Snack Cake? (Little Debbie vs Hostess)',
  published: '2026-12-09T11:00:00.000Z',
  publishedMs: 1796814000000,
  thumbnailUrl: 'https://i.ytimg.com/vi/FKgr7HDuHlI/maxresdefault.jpg'
};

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
    .replace(/\s+\|\s+Good Mythical Morning.*$/i, '')
    .replace(/\s+-\s+Good Mythical Morning.*$/i, '')
    .trim();
}

export function initMythicalMorningModule({
  enabled = true,
  channelId = DEFAULT_CHANNEL_ID,
  proxyUrl = DEFAULT_PROXY_URL,
  scheduleTz = 'America/Chicago',
  releaseHourLocal = 5,
  maxAgeHours = 24,
  refreshMin = 5,
  titleText = 'MYTHICAL MORNING',
  showEpisodeWhenWide = true,
  resetSizeOnDismiss = true,
  fadeDurationMs = 650,
  persistLayout = true,
  testMode = false,
  onCycleSize = null,
  onResetSize = null,
  onLayoutChange = null
} = {}) {
  const cellEl          = document.getElementById('msdCellGmm');
  const moduleEl        = document.getElementById('msdModuleGmm');
  const thumbImgEl      = document.getElementById('msdGmmThumb');
  const hoverActionsEl  = document.getElementById('msdGmmHoverActions');
  const playBtnEl       = document.getElementById('msdGmmPlayBtn');
  const dismissBtnEl    = document.getElementById('msdGmmDismissBtn');
  const videoWrapEl     = document.getElementById('msdGmmVideoWrap');
  const playingBarEl    = document.getElementById('msdGmmPlayingActions');
  const resizePlayingEl = document.getElementById('msdGmmResizeBtn');
  const dismissPlayEl   = document.getElementById('msdGmmPlayingDismissBtn');
  const titleEl         = document.getElementById('msdGmmTitle');

  if (!cellEl || !moduleEl || !thumbImgEl || !videoWrapEl) {
    return { refreshNow: () => {} };
  }

  if (!enabled) {
    cellEl.style.display = 'none';
    return { refreshNow: () => {} };
  }

  const dismissedSet = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_DISMISSED_KEY) || '[]');
    if (Array.isArray(saved)) {
      saved.forEach((id) => {
        if (typeof id === 'string' && id.length === 11) dismissedSet.add(id);
      });
    }
    if (persistLayout) {
      const initLayout = getLayoutPrefs();
      if (Array.isArray(initLayout.gmmDismissed)) {
        initLayout.gmmDismissed.forEach((id) => {
          if (typeof id === 'string' && id.length === 11) dismissedSet.add(id);
        });
      }
    }
  } catch (_) {}

  const persistLocalDismissed = () => {
    const arr = Array.from(dismissedSet).slice(-MAX_STORED_DISMISSED);
    try {
      localStorage.setItem(LOCAL_DISMISSED_KEY, JSON.stringify(arr));
    } catch (_) {}
    if (persistLayout) {
      saveLayoutPrefs({ gmmDismissed: arr.slice(-20) });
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
  let fiveAmTimerId  = null;
  let ytHandshakeTimers = [];

  const clearYtHandshakeTimers = () => {
    ytHandshakeTimers.forEach((t) => clearTimeout(t));
    ytHandshakeTimers = [];
  };

  const getCellSpan = () => {
    if (cellEl.classList.contains('is-expanded-4x4')) return 4;
    if (cellEl.classList.contains('is-expanded-3x3')) return 3;
    if (cellEl.classList.contains('is-expanded-2x2')) return 2;
    return 1;
  };

  const renderCellTitle = () => {
    if (!titleEl) return;
    const baseLabel = titleText || 'MYTHICAL MORNING';
    const epClean = currentEpisode?.title ? cleanShortEpisodeSubtitle(currentEpisode.title) : '';
    const span = getCellSpan();
    const fullCandidate =
      showEpisodeWhenWide && span >= 2 && epClean
        ? `${baseLabel} · ${epClean}`
        : baseLabel;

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

  const stopVideoToThumbnail = () => {
    clearYtHandshakeTimers();
    isPlaying = false;
    activeIframe = null;
    moduleEl.classList.remove('is-playing', 'is-paused');
    videoWrapEl.replaceChildren();
    videoWrapEl.style.display = 'none';
    if (playingBarEl) playingBarEl.style.display = 'none';
    if (hoverActionsEl) hoverActionsEl.style.display = '';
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

      // Enforce "as of 5:00 AM Central" gate if an episode ever posts a few minutes early
      const nowCentral = getCentralDateParts(nowMs, scheduleTz);
      const pubCentral = getCentralDateParts(pubMs, scheduleTz);
      const gateHour = Math.max(0, Math.min(23, Number(releaseHourLocal) || 5));
      if (nowCentral.dateKey === pubCentral.dateKey && nowCentral.hour < gateHour) {
        const secsUntilGate =
          (gateHour - nowCentral.hour) * 3600 - nowCentral.minute * 60 - nowCentral.second;
        scheduleReleaseGateTimer(Math.max(1000, secsUntilGate * 1000));
        return false;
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
    thumbImgEl.classList.remove('is-loaded');

    const tryNext = () => {
      if (!currentEpisode || currentEpisode.videoId !== videoId) return;
      if (idx >= candidates.length) {
        thumbImgEl.classList.add('is-loaded');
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
          thumbImgEl.classList.add('is-loaded');
        });
      };
      probe.onerror = tryNext;
      probe.src = src;
    };

    tryNext();
  };

  const showCellWithEpisode = (ep) => {
    const isNewVideo = !currentEpisode || currentEpisode.videoId !== ep.videoId;
    currentEpisode = ep;

    if (hideFadeTimer) {
      clearTimeout(hideFadeTimer);
      hideFadeTimer = null;
    }
    isFadingOut = false;

    if (isNewVideo) {
      if (isPlaying) stopVideoToThumbnail();
      thumbImgEl.alt = ep.title || 'Good Mythical Morning';
      loadThumbnailWithFallbacks(ep.videoId);
    }

    if (!isVisibleNow) {
      isVisibleNow = true;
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
    if (!proxyUrl || !videoId) return;
    const qs = new URLSearchParams({ dismiss: 'add', id: videoId, _t: String(Date.now()) });
    fetch(`${proxyUrl}?${qs.toString()}`, { method: 'GET', cache: 'no-store', keepalive: true }).catch(() => {});
  };

  const dismissCurrentEpisode = () => {
    if (demoModeActive) {
      // In demo/test mode, fade out & repack cleanly without permanently burning today's videoId
      demoHiddenNow = true;
      hideCellGradually({ resetSize: true });
      return;
    }
    if (currentEpisode?.videoId) {
      dismissedSet.add(currentEpisode.videoId);
      persistLocalDismissed();
      pushServerDismiss(currentEpisode.videoId);
    }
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
    stopVideoToThumbnail();
    isPlaying = true;
    moduleEl.classList.add('is-playing');
    if (hoverActionsEl) hoverActionsEl.style.display = 'none';

    const originParam =
      typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';

    const iframe = document.createElement('iframe');
    iframe.src =
      `https://www.youtube.com/embed/${encodeURIComponent(currentEpisode.videoId)}` +
      `?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${originParam}`;
    iframe.title = currentEpisode.title || 'Good Mythical Morning';
    iframe.frameBorder = '0';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';

    const registerYtStateListener = () => {
      if (iframe !== activeIframe) return;
      sendYtMessage(iframe, { event: 'listening', id: 'msdGmmYt', channel: 'widget' });
      sendYtMessage(iframe, {
        event: 'command',
        func: 'addEventListener',
        args: ['onStateChange'],
        id: 'msdGmmYt',
        channel: 'widget'
      });
    };

    iframe.addEventListener('load', () => {
      registerYtStateListener();
      ytHandshakeTimers.push(setTimeout(registerYtStateListener, 350));
      ytHandshakeTimers.push(setTimeout(registerYtStateListener, 1100));
    });

    activeIframe = iframe;
    videoWrapEl.replaceChildren(iframe);
    videoWrapEl.style.display = 'flex';
    if (playingBarEl) playingBarEl.style.display = 'flex';
  };

  // Listen for YouTube embed completion (playerState === 0 -> ENDED) to auto-dismiss cell!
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
      } else if (playerState === 1 || playerState === 3) {
        moduleEl.classList.remove('is-paused');
      }
    });

    // Movies-App Escape shortcut: stops video player back to thumbnail without dismissing the cell
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isPlaying) {
        stopVideoToThumbnail();
        return;
      }
      if (
        testMode &&
        (e.key === 'g' || e.key === 'G') &&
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

  let latestFetchedEpisode = demoModeActive ? { ...DEMO_FALLBACK_EPISODE } : null;
  try {
    const cachedEp = JSON.parse(localStorage.getItem(LOCAL_EPISODE_CACHE_KEY) || 'null');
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

  const fetchFromGoDaddyProxy = async () => {
    if (!proxyUrl) return null;
    const url = `${proxyUrl}?channel_id=${encodeURIComponent(channelId)}&_t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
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

  const fetchFromDirectRssFallback = async () => {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
    const res = await fetch(apiUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.items)) return null;
    const fullItem = data.items.find(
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

  let isFetchingFeed = false;
  const refreshEpisodeFeed = async () => {
    if (isFetchingFeed) return;
    isFetchingFeed = true;
    try {
      let ep = null;
      try {
        ep = await fetchFromGoDaddyProxy();
      } catch (_) {
        ep = null;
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
          localStorage.setItem(LOCAL_EPISODE_CACHE_KEY, JSON.stringify(ep));
        } catch (_) {}
      }
      evaluateAndSyncVisibility();
    } finally {
      isFetchingFeed = false;
    }
  };

  // Schedule an exact daily wakeup shortly after 5:00 AM Central on weekdays so an always-on wall/desk screen pops up right at 5:00 AM!
  const scheduleNextFiveAmCheck = () => {
    if (fiveAmTimerId) {
      clearTimeout(fiveAmTimerId);
      fiveAmTimerId = null;
    }
    const nowCentral = getCentralDateParts(Date.now(), scheduleTz);
    const gateHour = Math.max(0, Math.min(23, Number(releaseHourLocal) || 5));
    const nowSecOfDay = nowCentral.hour * 3600 + nowCentral.minute * 60 + nowCentral.second;
    const targetSecOfDay = gateHour * 3600 + 20; // 05:00:20 local
    const deltaSec =
      nowSecOfDay < targetSecOfDay
        ? targetSecOfDay - nowSecOfDay
        : 86400 - nowSecOfDay + targetSecOfDay;

    fiveAmTimerId = setTimeout(() => {
      refreshEpisodeFeed();
      scheduleNextFiveAmCheck();
    }, Math.max(5000, deltaSec * 1000));
  };

  // Sync cross-device dismissals via view-prefs.js
  if (persistLayout) {
    onLayoutPrefsSync((cloudLayout) => {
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

  // Wire buttons & click interactions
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
    resizePlayingEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof onCycleSize === 'function') onCycleSize({ isPlaying });
      requestAnimationFrame(renderCellTitle);
    });
  }

  // Clicking the thumbnail card (when not playing and not clicking an action button) steps cell size 1x1 -> 2x2 -> 3x3 -> 4x4 -> 1x1
  moduleEl.addEventListener('click', (e) => {
    if (isPlaying) return;
    if (e.target.closest('.msd-gmm-action-btn')) return;
    if (typeof onCycleSize === 'function') onCycleSize({ isPlaying });
    requestAnimationFrame(renderCellTitle);
  });

  // Clicking the paired title underneath also steps cell size (handy even mid-playback without interrupting the iframe!)
  if (titleEl) {
    titleEl.style.cursor = 'pointer';
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof onCycleSize === 'function') onCycleSize({ isPlaying });
      requestAnimationFrame(renderCellTitle);
    });
  }

  // Render cached episode immediately if already fresh, then fetch live feed
  evaluateAndSyncVisibility();
  refreshEpisodeFeed();
  scheduleNextFiveAmCheck();

  if (Number(refreshMin) > 0) {
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshEpisodeFeed();
      }
    }, Math.max(1, Number(refreshMin)) * 60 * 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshEpisodeFeed();
    }
  });

  const toggleDemo = (forceVisible) => {
    const nextShow = typeof forceVisible === 'boolean' ? forceVisible : !isVisibleNow;
    if (nextShow) {
      demoModeActive = true;
      demoHiddenNow = false;
      const ep = latestFetchedEpisode || { ...DEMO_FALLBACK_EPISODE };
      latestFetchedEpisode = ep;
      showCellWithEpisode(ep);
    } else {
      demoHiddenNow = true;
      hideCellGradually({ resetSize: true });
    }
    return nextShow;
  };

  return {
    refreshNow: refreshEpisodeFeed,
    dismissCurrent: dismissCurrentEpisode,
    toggleDemo
  };
}
