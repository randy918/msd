// =============================================================================
// 📚 PAPERBACK-COVER.JS - 1x2 / 2x4 Late-70s Mass-Market Paperback Cell & Controller
// Standalone category (separate from Comics) featuring verified flat
// 1975–1980 Del Rey SF & Fantasy paperback covers (public/data/delrey-paperbacks.json).
// Features:
//   - Default 1x2 tall grid cell; click cover toggles 1x2 <-> 2x4 hero showcase
//   - Full cover fitted top-to-bottom (uncropped) with interior-only BlowGlow
//     filling the left & right slivers inside the stroke (zero exterior glow)
//   - 360° Hue-Rotate Color-Shift Crossfade across cover + internal & external glow
//   - Dedicated #msdCellPaperbackCtrl proximity side-caption controller:
//       ON/OFF, 1 MINUTE + gliding timer dot, C clipboard copy, ALL / ! / ! filter,
//       Prev / Next history & random, Same-Author -1/+1 steppers, Blackball & !
// =============================================================================

import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';
import { getLayoutPrefs, saveLayoutPrefs, onLayoutPrefsSync } from './view-prefs.js';

const DEFAULT_JSON_URL  = './data/delrey-paperbacks.json';
const DEFAULT_PROXY_URL = 'https://randymillerportfolio.com/api/comic-cover-proxy.php';

const STORAGE_VISIBLE        = 'msd_paperback_visible_v1';
const STORAGE_AUTO           = 'msd_paperback_auto_v1';
const STORAGE_MODE           = 'msd_paperback_mode_v1';
const STORAGE_RECENT         = 'msd_paperback_recent_v1';
const STORAGE_LIKED          = 'msd_paperback_liked_v1';
const STORAGE_LOVED          = 'msd_paperback_loved_v1';
const STORAGE_BLACKBALL      = 'msd_paperback_blackball_v1';
const STORAGE_CLOUD_MIGRATED = 'msd_paperback_cloud_migrated_v1';

const PB_NAMESPACE_PREFIX    = 'pb::';

function getBookKey(book) {
  if (!book) return '';
  return String(book.url || `${book.title || ''}::${book.year || ''}`).trim();
}

function toPbServerKey(rawKey, mode) {
  const clean = String(rawKey || '').replace(/^pb::/, '').trim();
  if (!clean) return '';
  return mode === 'dedicated' ? clean : `${PB_NAMESPACE_PREFIX}${clean}`;
}

function fromPbServerKey(serverKey) {
  return String(serverKey || '').replace(/^pb::/, '').trim();
}

export function initPaperbackCoverModule({
  enabled = true,
  defaultVisible = true,
  jsonUrl = DEFAULT_JSON_URL,
  proxyUrl = DEFAULT_PROXY_URL,
  autoAdvanceMs = 60000,
  noDupWindow = 30,
  whitelistWeight = 4,
  colorShiftDurationMs = 1500,
  persistLayout = true,
  onVisibilityChange = null
} = {}) {
  const cellEl        = document.getElementById('msdCellPaperback');
  const ctrlCellEl    = document.getElementById('msdCellPaperbackCtrl');
  const moduleEl      = document.getElementById('msdModulePaperback');
  const imgEl         = document.getElementById('msdPaperbackImg');
  const fillGlowEl    = document.getElementById('msdPaperbackFillGlow');
  const fillGlowImgEl = document.getElementById('msdPaperbackFillGlowImg');
  const titleEl       = document.getElementById('msdPaperbackTitle');

  // Controller elements (#msdCellPaperbackCtrl)
  const heroToggleRow   = document.getElementById('msdPaperbackHeroToggleRow');
  const heroToggleBtn   = document.getElementById('msdPaperbackHeroToggle');
  const autoToggleRow   = document.getElementById('msdPaperbackAutoToggleRow');
  const autoToggleBtn   = document.getElementById('msdPaperbackAutoToggle');
  const autoToggleLabel = document.getElementById('msdPaperbackAutoLabel');
  const greatToggleRow  = document.getElementById('msdPaperbackGreatToggleRow');
  const greatToggleBtn  = document.getElementById('msdPaperbackGreatToggle');
  const modeLabelEl     = document.getElementById('msdPaperbackModeLabel');
  const copyBtnEl       = document.getElementById('msdPaperbackCopyBtn');
  const prevBtnEl       = document.getElementById('msdPaperbackPrevBtn');
  const nextBtnEl       = document.getElementById('msdPaperbackNextBtn');
  const authorPrevBtnEl = document.getElementById('msdPaperbackAuthorPrevBtn');
  const authorNextBtnEl = document.getElementById('msdPaperbackAuthorNextBtn');
  const blackballBtnEl  = document.getElementById('msdPaperbackBlackballBtn');
  const whitelistBtnEl  = document.getElementById('msdPaperbackWhitelistBtn');
  const timerDotEl      = document.getElementById('msdPaperbackTimerDot');

  if (!cellEl || !moduleEl || !imgEl) return null;

  const notifyLayout = () => {
    if (typeof onVisibilityChange === 'function') onVisibilityChange();
  };

  if (!enabled) {
    cellEl.style.display = 'none';
    if (ctrlCellEl) ctrlCellEl.style.display = 'none';
    notifyLayout();
    return null;
  }

  let books = [];
  let recentUrls = [];
  let history = [];
  let historyIdx = -1;
  let isTransitioning = false;
  let hasShownInitial = false;
  let autoTimerId = null;
  let hideTimerId = null;
  const pbTimerDot = createSubjectFacingTimerDot({
    dotEl: timerDotEl,
    ctrlCellEl,
    subjectCellEl: cellEl
  });

  let isHeroVisible = Boolean(defaultVisible);
  let isAutoAdvanceOn = true;
  let filterMode = 'all'; // 'all' | 'liked' | 'loved'

  const likedSet = new Set();
  const lovedSet = new Set();
  const blackballSet = new Set();

  try {
    const savedVis = localStorage.getItem(STORAGE_VISIBLE);
    if (savedVis === '0' || savedVis === '1') isHeroVisible = savedVis === '1';
    const savedAuto = localStorage.getItem(STORAGE_AUTO);
    if (savedAuto === '0' || savedAuto === '1') isAutoAdvanceOn = savedAuto === '1';
    const savedMode = localStorage.getItem(STORAGE_MODE);
    if (savedMode === 'all' || savedMode === 'liked' || savedMode === 'loved') filterMode = savedMode;

    const savedRecent = JSON.parse(localStorage.getItem(STORAGE_RECENT) || '[]');
    if (Array.isArray(savedRecent)) recentUrls = savedRecent.map(String);

    const savedLiked = JSON.parse(localStorage.getItem(STORAGE_LIKED) || '[]');
    if (Array.isArray(savedLiked)) savedLiked.forEach((k) => likedSet.add(String(k)));

    const savedLoved = JSON.parse(localStorage.getItem(STORAGE_LOVED) || '[]');
    if (Array.isArray(savedLoved)) {
      savedLoved.forEach((k) => {
        lovedSet.add(String(k));
        likedSet.add(String(k)); // Loved is inclusive of Liked (matches Comics)
      });
    }

    const savedBb = JSON.parse(localStorage.getItem(STORAGE_BLACKBALL) || '[]');
    if (Array.isArray(savedBb)) savedBb.forEach((k) => blackballSet.add(String(k)));

    if (persistLayout) {
      const initLayout = getLayoutPrefs();
      if (initLayout.updatedAt > 0) {
        isHeroVisible = Boolean(initLayout.pbVisible);
        isAutoAdvanceOn = Boolean(initLayout.pbAuto);
        if (['all', 'liked', 'loved'].includes(initLayout.pbMode)) {
          filterMode = initLayout.pbMode;
        }
      }
      if (initLayout.pbSize === '2x4') {
        cellEl.classList.add('is-expanded-2x4');
      } else {
        cellEl.classList.remove('is-expanded-2x4');
      }
    }
  } catch (_) {}

  const saveSet = (storageKey, setObj) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(setObj)));
    } catch (_) {}
  };

  // ── Parallel GoDaddy Cloud Whitelist / SuperWhitelist / Blackball Sync ──
  // Uses dedicated ?pbWhitelist= / ?pbSuperWhitelist= / ?pbBlackball= when v1.7+
  // comic-cover-proxy.php is live on GoDaddy, and automatically falls back to
  // 'pb::'-namespaced entries on the already-live ?whitelist= endpoints so all
  // machines share ONE singular Paperback list immediately without needing PHP upload!
  let pbCloudMode = null; // 'dedicated' | 'namespaced'
  let syncInFlight = false;
  let pbMutationQueue = Promise.resolve();

  const enqueuePbMutation = (fn) => {
    const next = pbMutationQueue.then(fn, fn);
    pbMutationQueue = next.catch(() => {});
    return next;
  };

  const findBookMetaForKey = (key) => {
    const clean = fromPbServerKey(key);
    const match =
      books.find((b) => getBookKey(b) === clean) ||
      history.find((b) => getBookKey(b) === clean) ||
      null;
    const label = match
      ? (match.year ? `${match.title} (${match.year})` : match.title)
      : clean.split('/').pop() || 'Paperback';
    const imageUrl = match?.url || (clean.startsWith('http') ? clean : '');
    return { key: clean, label, imageUrl };
  };

  const resolvePbCloudMode = async () => {
    if (pbCloudMode) return pbCloudMode;
    if (!proxyUrl) {
      pbCloudMode = 'namespaced';
      return pbCloudMode;
    }
    try {
      const probe = await fetch(`${proxyUrl}?pbWhitelist=list&_t=${Date.now()}`, { cache: 'no-store' });
      if (probe.ok) {
        const json = await probe.json();
        if (json && json.ok && Array.isArray(json.pbWhitelist)) {
          pbCloudMode = 'dedicated';
          return pbCloudMode;
        }
      }
    } catch (_) {}
    pbCloudMode = 'namespaced';
    return pbCloudMode;
  };

  const pushServerPbWhitelist = (action, rawKey) => {
    if (!proxyUrl || !rawKey) return Promise.resolve(false);
    return enqueuePbMutation(async () => {
      try {
        const mode = await resolvePbCloudMode();
        const meta = findBookMetaForKey(rawKey);
        const sKey = toPbServerKey(meta.key, mode);
        if (!sKey) return false;
        const paramName = mode === 'dedicated' ? 'pbWhitelist' : 'whitelist';
        const qs = new URLSearchParams({
          [paramName]: action,
          key: sKey,
          label: meta.label || '',
          imageUrl: meta.imageUrl || meta.key
        });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  };

  const pushServerPbSuperWhitelist = (action, rawKey) => {
    if (!proxyUrl || !rawKey) return Promise.resolve(false);
    return enqueuePbMutation(async () => {
      try {
        const mode = await resolvePbCloudMode();
        const meta = findBookMetaForKey(rawKey);
        const sKey = toPbServerKey(meta.key, mode);
        if (!sKey) return false;
        const paramName = mode === 'dedicated' ? 'pbSuperWhitelist' : 'superWhitelist';
        const qs = new URLSearchParams({
          [paramName]: action,
          key: sKey,
          label: meta.label || '',
          imageUrl: meta.imageUrl || meta.key
        });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  };

  const pushServerPbBlackball = (action, rawKey) => {
    if (!proxyUrl || !rawKey) return Promise.resolve(false);
    return enqueuePbMutation(async () => {
      try {
        const mode = await resolvePbCloudMode();
        const sKey = toPbServerKey(rawKey, mode);
        if (!sKey) return false;
        const paramName = mode === 'dedicated' ? 'pbBlackball' : 'blackball';
        const qs = new URLSearchParams({ [paramName]: action, key: sKey });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  };

  const syncServerPbLists = async () => {
    if (!proxyUrl || syncInFlight) return;
    syncInFlight = true;
    try {
      await pbMutationQueue;
      const mode = await resolvePbCloudMode();
      const t = Date.now();
      const wlParam = mode === 'dedicated' ? 'pbWhitelist' : 'whitelist';
      const swParam = mode === 'dedicated' ? 'pbSuperWhitelist' : 'superWhitelist';
      const bbParam = mode === 'dedicated' ? 'pbBlackball' : 'blackball';

      const [bbRes, wlRes, swRes] = await Promise.all([
        fetch(`${proxyUrl}?${bbParam}=list&_t=${t}`, { cache: 'no-store' }),
        fetch(`${proxyUrl}?${wlParam}=list&_t=${t}`, { cache: 'no-store' }),
        fetch(`${proxyUrl}?${swParam}=list&_t=${t}`, { cache: 'no-store' })
      ]);
      if (!bbRes.ok || !wlRes.ok || !swRes.ok) return;

      const [bbData, wlData, swData] = await Promise.all([
        bbRes.json(),
        wlRes.json(),
        swRes.json()
      ]);
      if (!bbData?.ok || !wlData?.ok || !swData?.ok) return;

      const rawBbList = Array.isArray(mode === 'dedicated' ? bbData.pbBlackball : bbData.blackball)
        ? (mode === 'dedicated' ? bbData.pbBlackball : bbData.blackball)
        : [];
      const rawWlList = Array.isArray(mode === 'dedicated' ? wlData.pbWhitelist : wlData.whitelist)
        ? (mode === 'dedicated' ? wlData.pbWhitelist : wlData.whitelist)
        : [];
      const rawSwList = Array.isArray(mode === 'dedicated' ? swData.pbSuperWhitelist : swData.superWhitelist)
        ? (mode === 'dedicated' ? swData.pbSuperWhitelist : swData.superWhitelist)
        : [];

      const isPbItemKey = (k) =>
        mode === 'dedicated' ? Boolean(k) : String(k || '').startsWith(PB_NAMESPACE_PREFIX);

      const serverBb = new Set();
      rawBbList.forEach((k) => {
        if (isPbItemKey(k)) {
          const clean = fromPbServerKey(k);
          if (clean) serverBb.add(clean);
        }
      });

      const serverLiked = new Set();
      rawWlList.forEach((item) => {
        const k = typeof item === 'string' ? item : item?.key;
        if (isPbItemKey(k)) {
          const clean = fromPbServerKey(k);
          if (clean) serverLiked.add(clean);
        }
      });

      const serverLoved = new Set();
      rawSwList.forEach((item) => {
        const k = typeof item === 'string' ? item : item?.key;
        if (isPbItemKey(k)) {
          const clean = fromPbServerKey(k);
          if (clean) {
            serverLoved.add(clean);
            serverLiked.add(clean); // Inclusivity: Loved always implies Liked
          }
        }
      });

      // One-time union migration per browser so existing localStorage Paperback picks
      // on Mac, iPad, and iPhone all merge upward into GoDaddy with zero lost picks!
      let alreadyMigrated = false;
      try {
        alreadyMigrated = localStorage.getItem(STORAGE_CLOUD_MIGRATED) === '1';
      } catch (_) {}

      if (!alreadyMigrated) {
        const pushResults = [];
        blackballSet.forEach((k) => {
          if (k && !serverBb.has(k)) {
            serverBb.add(k);
            pushResults.push(pushServerPbBlackball('add', k));
          }
        });
        lovedSet.forEach((k) => {
          if (k && !serverBb.has(k) && !serverLoved.has(k)) {
            serverLoved.add(k);
            serverLiked.add(k);
            pushResults.push(pushServerPbSuperWhitelist('add', k));
          }
        });
        likedSet.forEach((k) => {
          if (k && !serverBb.has(k) && !serverLiked.has(k)) {
            serverLiked.add(k);
            pushResults.push(pushServerPbWhitelist('add', k));
          }
        });
        const outcomes = pushResults.length > 0 ? await Promise.all(pushResults) : [];
        const allOk = outcomes.every(Boolean);
        if (allOk) {
          try {
            localStorage.setItem(STORAGE_CLOUD_MIGRATED, '1');
          } catch (_) {}
        }
      }

      // Authoritative sync: replace local sets with GoDaddy's master state so both
      // additions AND removals stay 100% identical across all machines!
      blackballSet.clear();
      serverBb.forEach((k) => blackballSet.add(k));

      likedSet.clear();
      serverLiked.forEach((k) => {
        if (!blackballSet.has(k)) likedSet.add(k);
      });

      lovedSet.clear();
      serverLoved.forEach((k) => {
        if (!blackballSet.has(k)) lovedSet.add(k);
      });

      saveSet(STORAGE_BLACKBALL, blackballSet);
      saveSet(STORAGE_LIKED, likedSet);
      saveSet(STORAGE_LOVED, lovedSet);
      syncControllerButtons();
    } catch (_) {
      // Offline hiccup — keep localStorage cache intact
    } finally {
      syncInFlight = false;
    }
  };

  // Sync JCV auto-advance label (e.g. '1 MINUTE', '2 MINUTES', '45 SECS')
  if (autoToggleLabel && autoAdvanceMs > 0) {
    const secs = Math.max(1, Math.round(autoAdvanceMs / 1000));
    if (secs % 60 === 0) {
      const mins = secs / 60;
      autoToggleLabel.textContent = `${mins} ${mins === 1 ? 'MINUTE' : 'MINUTES'}`;
    } else {
      autoToggleLabel.textContent = `${secs} ${secs === 1 ? 'SEC' : 'SECS'}`;
    }
  }

  const preloadImage = (url) =>
    new Promise((resolve) => {
      const pre = new Image();
      pre.onload = () => resolve(true);
      pre.onerror = () => resolve(false);
      pre.src = url;
    });

  const triggerColorShift = (targetEl) => {
    if (!targetEl || typeof targetEl.animate !== 'function') return;
    targetEl.animate(
      [
        { filter: 'hue-rotate(0deg) saturate(1)' },
        { filter: 'hue-rotate(180deg) saturate(1.45)', offset: 0.5 },
        { filter: 'hue-rotate(360deg) saturate(1)' }
      ],
      { duration: colorShiftDurationMs, easing: 'ease-in-out' }
    );
  };

  // Crossfade helper used for BOTH external ambient BlowGlow and internal left/right Fill BlowGlow
  const transitionGlowLayer = (wrapEl, baseImgEl, imgClass, newUrl, withHueShift = false) => {
    if (!wrapEl || !baseImgEl || !newUrl) return;
    if (!wrapEl.classList.contains('is-loaded') || !baseImgEl.getAttribute('src')) {
      baseImgEl.src = newUrl;
      requestAnimationFrame(() => wrapEl.classList.add('is-loaded'));
      return;
    }
    const crossGlow = document.createElement('img');
    crossGlow.className = imgClass;
    crossGlow.alt = '';
    crossGlow.src = newUrl;
    crossGlow.style.opacity = '0';
    wrapEl.appendChild(crossGlow);
    if (withHueShift) {
      // Preserve blur/saturate via wrapper while shifting hue on wrapper
      triggerColorShift(wrapEl);
    }
    const anim = crossGlow.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: colorShiftDurationMs,
      easing: 'ease-in-out',
      fill: 'forwards'
    });
    anim.finished
      .catch(() => {})
      .then(() => {
        baseImgEl.src = newUrl;
        anim.cancel();
        crossGlow.remove();
      });
  };

  const getCurrentBook = () => (historyIdx >= 0 && historyIdx < history.length ? history[historyIdx] : null);

  // Group books by dedicated paperback series (Doc Savage, The Avenger, Star Trek)
  // first, or by author for standalone Del Rey & Ace SF/Fantasy novels!
  const getSameGroupBooks = (book) => {
    if (!book) return { label: '', list: [] };
    const seriesName = String(book.series || '').trim();
    if (seriesName) {
      const sLow = seriesName.toLowerCase();
      const list = books
        .filter((b) => {
          if (!b || !b.url || blackballSet.has(getBookKey(b))) return false;
          return String(b.series || '').trim().toLowerCase() === sLow;
        })
        .sort(
          (a, b) =>
            (Number(a.seriesNum) || 9999) - (Number(b.seriesNum) || 9999) ||
            (Number(a.year) || 9999) - (Number(b.year) || 9999) ||
            String(a.title).localeCompare(String(b.title))
        );
      return { label: seriesName, list };
    }

    const authorNorm = String(book.author || '').trim().toLowerCase();
    if (!authorNorm || authorNorm === 'various') return { label: '', list: [] };
    const list = books
      .filter((b) => {
        if (!b || !b.url || b.series || blackballSet.has(getBookKey(b))) return false;
        return String(b.author || '').trim().toLowerCase() === authorNorm;
      })
      .sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0) || String(a.title).localeCompare(String(b.title)));
    return { label: book.author, list };
  };

  const syncTooltips = (book) => {
    const cur = book || getCurrentBook();
    if (!cur) return;
    const yr = cur.year ? String(cur.year) : cur.publisher || 'Paperback';
    const seriesBit = cur.series
      ? ` [${cur.series}${cur.seriesNum ? ` #${cur.seriesNum}` : ''}]`
      : cur.publisher
        ? ` [${cur.publisher}]`
        : '';
    const tipAuthor = cur.author && cur.author !== cur.series ? ` — ${cur.author}` : '';
    const is2x4 = cellEl.classList.contains('is-expanded-2x4');
    moduleEl.title = `${cur.title}${tipAuthor} (${yr})${seriesBit} · Click cover to ${is2x4 ? 'return to 1×2' : 'expand 2×4'}`;
    if (titleEl) {
      titleEl.title = `${cur.title}${tipAuthor} (${yr})${seriesBit} · Click title for next cover`;
    }
  };

  const updateTitle = (book) => {
    if (!titleEl || !book) return;
    const yr = book.year ? String(book.year) : '';
    const pubFallback = book.series
      ? `${String(book.series).toUpperCase()}${book.seriesNum ? ` #${book.seriesNum}` : ''}`
      : String(book.publisher || '').toUpperCase();
    const line2 = yr || pubFallback;
    const baseTitle = String(book.title || 'PAPERBACK').toUpperCase();
    const shortLabel = line2 ? `${baseTitle}\n${line2}` : baseTitle;

    // Promote series header when cell has room (e.g. 2x4 showcase or concise title)
    let fullLabel = shortLabel;
    if (book.series && yr && !baseTitle.startsWith(String(book.series).toUpperCase())) {
      const sTag = `${String(book.series).toUpperCase()}${book.seriesNum ? ` #${book.seriesNum}` : ''}`;
      fullLabel = `${sTag} · ${baseTitle}\n${yr}`;
    }

    syncTooltips(book);
    if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(titleEl, { maxLines: 2, rawText: shortLabel, fullText: fullLabel });
    } else {
      titleEl.textContent = shortLabel;
    }
  };

  let isPbCopiedActive = false;
  let copiedPbKey = '';
  let cachedPbPng = { url: '', blob: null };

  const clearPbCopiedState = () => {
    if (!isPbCopiedActive) return;
    isPbCopiedActive = false;
    copiedPbKey = '';
    if (copyBtnEl) copyBtnEl.classList.remove('is-copied');
  };

  const syncPbCopiedForCurrent = () => {
    if (!copyBtnEl) return;
    const cur = getCurrentBook();
    const matches = isPbCopiedActive && cur && getBookKey(cur) === copiedPbKey;
    copyBtnEl.classList.toggle('is-copied', Boolean(matches));
  };

  window.addEventListener('blur', clearPbCopiedState);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPbCopiedState();
  });

  const fetchRawPbCoverBlob = async (imageUrl) => {
    if (imageUrl.startsWith('data:')) {
      const r = await fetch(imageUrl);
      return r.blob();
    }
    // 1) GoDaddy CORS-safe imageProxy (serves cached cover when comic-cover-proxy.php allows the host)
    if (proxyUrl) {
      try {
        const pr = await fetch(`${proxyUrl}?imageProxy=${encodeURIComponent(imageUrl)}`, { mode: 'cors' });
        const ct = (pr.headers.get('content-type') || '').toLowerCase();
        if (pr.ok && !ct.includes('json') && !ct.includes('text/html') && !ct.includes('text/plain')) {
          return await pr.blob();
        }
      } catch (_) {}
    }
    // 2) Direct CORS fetch from origin CDN (e.g. archive.org / openlibrary when redirect chain allows CORS)
    try {
      const dr = await fetch(imageUrl, { mode: 'cors' });
      const ct = (dr.headers.get('content-type') || '').toLowerCase();
      if (dr.ok && ct.startsWith('image/')) {
        return await dr.blob();
      }
    } catch (_) {}
    // 3) Universal CORS-enabled PNG relay fallback (handles non-CORS hosts like docsavage.org immediately!)
    const relayUrl = `https://wsrv.nl/?url=${encodeURIComponent(imageUrl)}&output=png`;
    const rr = await fetch(relayUrl, { mode: 'cors' });
    if (rr.ok) {
      return await rr.blob();
    }
    throw new Error(`Unable to fetch paperback cover (${rr.status})`);
  };

  const buildPbPngBlob = async (imageUrl) => {
    if (cachedPbPng.url === imageUrl && cachedPbPng.blob) {
      return cachedPbPng.blob;
    }
    const rawBlob = await fetchRawPbCoverBlob(imageUrl);
    if (rawBlob.type === 'image/png') {
      cachedPbPng = { url: imageUrl, blob: rawBlob };
      return rawBlob;
    }
    const objUrl = URL.createObjectURL(rawBlob);
    try {
      const im = await new Promise((res, rej) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = rej;
        el.src = objUrl;
      });
      const c = document.createElement('canvas');
      c.width = im.naturalWidth || im.width || 600;
      c.height = im.naturalHeight || im.height || 960;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const pngBlob = await new Promise((res, rej) =>
        c.toBlob((b) => (b ? res(b) : rej(new Error('PNG encode failed'))), 'image/png')
      );
      cachedPbPng = { url: imageUrl, blob: pngBlob };
      return pngBlob;
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  };

  const warmPbPngCache = (imageUrl) => {
    if (!imageUrl || cachedPbPng.url === imageUrl) return;
    buildPbPngBlob(imageUrl).catch(() => {});
  };

  const syncControllerButtons = () => {
    const cur = getCurrentBook();
    const curKey = getBookKey(cur);

    if (heroToggleBtn) {
      heroToggleBtn.classList.toggle('is-on', isHeroVisible);
      heroToggleBtn.setAttribute('aria-checked', isHeroVisible ? 'true' : 'false');
    }
    if (autoToggleBtn) {
      autoToggleBtn.classList.toggle('is-on', isAutoAdvanceOn);
      autoToggleBtn.setAttribute('aria-checked', isAutoAdvanceOn ? 'true' : 'false');
    }
    if (greatToggleBtn) {
      greatToggleBtn.classList.remove('is-on', 'mode-all', 'mode-liked', 'mode-loved');
      greatToggleBtn.classList.add(`mode-${filterMode}`);
      greatToggleBtn.setAttribute('data-mode', filterMode);
    }
    if (modeLabelEl) {
      modeLabelEl.querySelectorAll('.msd-mode-opt').forEach((opt) => {
        opt.classList.toggle('is-active', opt.dataset.mode === filterMode);
      });
    }

    if (prevBtnEl) prevBtnEl.disabled = !isHeroVisible || isTransitioning || historyIdx <= 0;
    if (nextBtnEl) nextBtnEl.disabled = !isHeroVisible || isTransitioning || books.length === 0;
    if (copyBtnEl) {
      copyBtnEl.disabled = !isHeroVisible || !cur;
      syncPbCopiedForCurrent();
      if (cur?.url) warmPbPngCache(cur.url);
    }
    if (blackballBtnEl) blackballBtnEl.disabled = !isHeroVisible || !cur;

    if (whitelistBtnEl) {
      whitelistBtnEl.disabled = !isHeroVisible || !cur;
      const isLoved = Boolean(curKey && lovedSet.has(curKey));
      const isLiked = Boolean(curKey && likedSet.has(curKey));
      whitelistBtnEl.classList.toggle('is-loved', isLoved);
      whitelistBtnEl.classList.toggle('is-liked', !isLoved && isLiked);
    }

    // Center same-series / same-author stepper arrows (lit in current-temp color when group has 2+ books)
    const grp = cur && isHeroVisible ? getSameGroupBooks(cur) : { label: '', list: [] };
    const canStepGroup = grp.list.length > 1 && !isTransitioning;
    if (authorPrevBtnEl) {
      authorPrevBtnEl.disabled = !canStepGroup;
      authorPrevBtnEl.title =
        grp.list.length > 1
          ? `Previous ${grp.label} paperback (${grp.list.length} in catalog)`
          : 'Single book by this author in catalog';
    }
    if (authorNextBtnEl) {
      authorNextBtnEl.disabled = !canStepGroup;
      authorNextBtnEl.title =
        grp.list.length > 1
          ? `Next ${grp.label} paperback (${grp.list.length} in catalog)`
          : 'Single book by this author in catalog';
    }
  };

  const displayBook = async (book) => {
    if (!book || !book.url) return false;
    const ok = await preloadImage(book.url);
    if (!ok) return false;

    updateTitle(book);

    if (!imgEl.classList.contains('is-loaded') || !imgEl.getAttribute('src')) {
      imgEl.src = book.url;
      imgEl.alt = `${book.title} (${book.year || 'Del Rey'})`;
      transitionGlowLayer(fillGlowEl, fillGlowImgEl, 'msd-pb-fill-glow-img', book.url, false);
      requestAnimationFrame(() => {
        imgEl.classList.add('is-loaded');
        if (isHeroVisible) cellEl.classList.add('is-visible');
        syncControllerButtons();
      });
      return true;
    }

    isTransitioning = true;
    syncControllerButtons();

    const cross = document.createElement('img');
    cross.className = 'msd-pb-img msd-pb-cross-img is-loaded';
    cross.alt = `${book.title} (${book.year || 'Del Rey'})`;
    cross.src = book.url;
    cross.style.opacity = '0';
    moduleEl.appendChild(cross);

    triggerColorShift(imgEl);
    triggerColorShift(cross);
    transitionGlowLayer(fillGlowEl, fillGlowImgEl, 'msd-pb-fill-glow-img', book.url, true);

    // Cross-dissolve outgoing 1 -> 0 while incoming fades 0 -> 1 so covers of slightly
    // different aspect ratios never show an edge-width snap at the end of the swap
    const outAnim = imgEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: colorShiftDurationMs,
      easing: 'ease-in-out',
      fill: 'forwards'
    });
    const inAnim = cross.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: colorShiftDurationMs,
      easing: 'ease-in-out',
      fill: 'forwards'
    });

    try {
      await inAnim.finished;
    } catch (_) {}

    imgEl.src = book.url;
    imgEl.alt = `${book.title} (${book.year || 'Del Rey'})`;
    outAnim.cancel();
    inAnim.cancel();
    cross.remove();
    isTransitioning = false;
    syncControllerButtons();
    return true;
  };

  const getFilteredPool = () => {
    const active = books.filter((b) => b?.url && !blackballSet.has(getBookKey(b)));
    if (filterMode === 'loved') {
      const lovedOnly = active.filter((b) => lovedSet.has(getBookKey(b)));
      if (lovedOnly.length > 0) return lovedOnly;
    }
    if (filterMode === 'liked' || filterMode === 'loved') {
      const likedOnly = active.filter((b) => likedSet.has(getBookKey(b)));
      if (likedOnly.length > 0) return likedOnly;
    }
    return active;
  };

  const pickRandomBook = () => {
    const eligible = getFilteredPool();
    if (eligible.length === 0) return null;
    const win = Math.min(noDupWindow, Math.max(1, eligible.length - 1));
    const blocked = new Set(recentUrls.slice(-win));
    let pool = eligible.filter((b) => !blocked.has(b.url));
    if (pool.length === 0) {
      const curUrl = getCurrentBook()?.url;
      pool = eligible.filter((b) => b.url !== curUrl);
      if (pool.length === 0) pool = eligible;
    }

    // In ALL mode, Liked/Loved (!) covers get a 4x weight boost (matches Comics)
    const wlMult = Math.max(1, Number(whitelistWeight) || 4);
    const getWeight = (b) =>
      filterMode === 'all' && (likedSet.has(getBookKey(b)) || lovedSet.has(getBookKey(b))) ? wlMult : 1;

    const totalW = pool.reduce((s, b) => s + getWeight(b), 0);
    let roll = Math.random() * totalW;
    let chosen = pool[pool.length - 1];
    for (const b of pool) {
      roll -= getWeight(b);
      if (roll <= 0) {
        chosen = b;
        break;
      }
    }

    if (chosen?.url) {
      recentUrls = recentUrls.filter((u) => u !== chosen.url);
      recentUrls.push(chosen.url);
      if (recentUrls.length > 80) recentUrls = recentUrls.slice(-80);
      try { localStorage.setItem(STORAGE_RECENT, JSON.stringify(recentUrls)); } catch (_) {}
    }
    return chosen;
  };

  // Smooth GPU-composited countdown dot on whichever border side faces #msdCellPaperback
  const stopTimerDot = () => {
    pbTimerDot.stop();
  };

  const startTimerDot = (durationMs) => {
    pbTimerDot.start(durationMs);
  };

  const scheduleAuto = () => {
    if (autoTimerId) {
      clearTimeout(autoTimerId);
      autoTimerId = null;
    }
    if (!isHeroVisible || !isAutoAdvanceOn || autoAdvanceMs <= 0) {
      stopTimerDot();
      return;
    }
    startTimerDot(autoAdvanceMs);
    autoTimerId = setTimeout(() => {
      autoTimerId = null;
      if (isHeroVisible && isAutoAdvanceOn && document.visibilityState === 'visible' && !isTransitioning) {
        showNextBook({ forceRandom: true });
      } else {
        scheduleAuto();
      }
    }, autoAdvanceMs);
  };

  let lastSavedPbKey = '';
  let nextPbSaveCloud = false;

  const persistCurrentPbBook = (book) => {
    if (!persistLayout || !book) return;
    const key = getBookKey(book);
    if (!key || key === lastSavedPbKey) return;
    lastSavedPbKey = key;
    const sendCloud = nextPbSaveCloud;
    nextPbSaveCloud = false;
    saveLayoutPrefs({ pbLastKey: key }, { cloud: sendCloud });
  };

  const pushBookAndDisplay = async (book) => {
    const shown = await displayBook(book);
    if (shown) {
      hasShownInitial = true;
      if (historyIdx < history.length - 1) {
        history = history.slice(0, historyIdx + 1);
      }
      history.push(book);
      if (history.length > 60) history = history.slice(-60);
      historyIdx = history.length - 1;
      persistCurrentPbBook(book);
      syncControllerButtons();
    }
    return shown;
  };

  const showNextBook = async ({ forceRandom = false } = {}) => {
    if (isTransitioning || books.length === 0) return;
    if (!forceRandom && historyIdx < history.length - 1) {
      historyIdx += 1;
      await displayBook(history[historyIdx]);
      syncControllerButtons();
      scheduleAuto();
      return;
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = pickRandomBook();
      if (!candidate) break;
      if (await pushBookAndDisplay(candidate)) break;
    }
    scheduleAuto();
  };

  const showPrevBook = async () => {
    if (isTransitioning || historyIdx <= 0) return;
    nextPbSaveCloud = true;
    historyIdx -= 1;
    await displayBook(history[historyIdx]);
    persistCurrentPbBook(history[historyIdx]);
    syncControllerButtons();
    scheduleAuto();
  };

  const stepSameAuthorBook = async (delta) => {
    const cur = getCurrentBook();
    if (!cur || isTransitioning) return;
    nextPbSaveCloud = true;
    const { list } = getSameGroupBooks(cur);
    if (list.length <= 1) return;
    const curIdx = list.findIndex((b) => getBookKey(b) === getBookKey(cur));
    const nextIdx = (((curIdx >= 0 ? curIdx : 0) + delta) % list.length + list.length) % list.length;
    const target = list[nextIdx];
    if (target) {
      await pushBookAndDisplay(target);
      scheduleAuto();
    }
  };

  const pulseBtn = (btn) => {
    if (!btn) return;
    btn.classList.remove('is-pulsing');
    void btn.offsetWidth;
    btn.classList.add('is-pulsing');
  };

  const cycleWhitelistCurrent = () => {
    const cur = getCurrentBook();
    const key = getBookKey(cur);
    if (!key) return;
    if (lovedSet.has(key)) {
      lovedSet.delete(key);
      likedSet.delete(key);
      // Removing from whitelist on GoDaddy automatically clears Super/Loved too
      pushServerPbWhitelist('remove', key);
      console.log(`⚪ Cleared paperback from Liked & Loved lists: ${cur.title}`);
    } else if (likedSet.has(key)) {
      lovedSet.add(key);
      likedSet.add(key);
      pushServerPbSuperWhitelist('add', key);
      console.log(`🔴 Loved paperback (red ! — Super + Liked): ${cur.title}`);
    } else {
      likedSet.add(key);
      pushServerPbWhitelist('add', key);
      console.log(`🔵 Liked paperback (blue !): ${cur.title}`);
    }
    saveSet(STORAGE_LIKED, likedSet);
    saveSet(STORAGE_LOVED, lovedSet);
    pulseBtn(whitelistBtnEl);
    syncControllerButtons();
  };

  const blackballCurrent = async () => {
    const cur = getCurrentBook();
    const key = getBookKey(cur);
    if (!key || isTransitioning) return;
    blackballSet.add(key);
    likedSet.delete(key);
    lovedSet.delete(key);
    saveSet(STORAGE_BLACKBALL, blackballSet);
    saveSet(STORAGE_LIKED, likedSet);
    saveSet(STORAGE_LOVED, lovedSet);
    pushServerPbBlackball('add', key);
    pushServerPbWhitelist('remove', key);
    console.log(`🎱 Blackballed paperback cover: ${cur.title} (${key})`);
    pulseBtn(blackballBtnEl);
    history = history.filter((b) => getBookKey(b) !== key);
    historyIdx = history.length - 1;
    await showNextBook({ forceRandom: true });
  };

  const setHeroVisible = (visible, { immediate = false, persist = true } = {}) => {
    isHeroVisible = Boolean(visible);
    try { localStorage.setItem(STORAGE_VISIBLE, isHeroVisible ? '1' : '0'); } catch (_) {}
    if (persist && persistLayout) {
      saveLayoutPrefs({ pbVisible: isHeroVisible });
    }
    if (hideTimerId) {
      clearTimeout(hideTimerId);
      hideTimerId = null;
    }

    if (isHeroVisible) {
      cellEl.classList.remove('is-hidden');
      cellEl.setAttribute('aria-hidden', 'false');
      notifyLayout();
      if (immediate) {
        cellEl.classList.add('is-visible');
      } else {
        void cellEl.offsetWidth;
        requestAnimationFrame(() => cellEl.classList.add('is-visible'));
      }
      if (!hasShownInitial && books.length > 0) {
        showNextBook({ forceRandom: true });
      } else {
        scheduleAuto();
      }
    } else {
      scheduleAuto();
      cellEl.setAttribute('aria-hidden', 'true');
      cellEl.classList.remove('is-visible');
      if (immediate) {
        cellEl.classList.add('is-hidden');
        notifyLayout();
      } else {
        hideTimerId = setTimeout(() => {
          cellEl.classList.add('is-hidden');
          hideTimerId = null;
          notifyLayout();
        }, 680);
      }
    }
    syncControllerButtons();
  };

  const setAutoAdvance = (on, { persist = true } = {}) => {
    isAutoAdvanceOn = Boolean(on);
    try { localStorage.setItem(STORAGE_AUTO, isAutoAdvanceOn ? '1' : '0'); } catch (_) {}
    if (persist && persistLayout) {
      saveLayoutPrefs({ pbAuto: isAutoAdvanceOn });
    }
    syncControllerButtons();
    scheduleAuto();
  };

  const setFilterMode = (mode, { persist = true } = {}) => {
    const next = mode === 'liked' || mode === 'loved' ? mode : 'all';
    if (next === filterMode) return;
    filterMode = next;
    try { localStorage.setItem(STORAGE_MODE, filterMode); } catch (_) {}
    if (persist && persistLayout) {
      nextPbSaveCloud = true;
      saveLayoutPrefs({ pbMode: filterMode });
    }
    syncControllerButtons();
    if (isHeroVisible) {
      showNextBook({ forceRandom: true });
    }
  };

  const cycleFilterMode = () => {
    const order = ['all', 'liked', 'loved'];
    setFilterMode(order[(order.indexOf(filterMode) + 1) % order.length]);
  };

  const setPbSize = (sizeMode, { persist = true } = {}) => {
    const expand = sizeMode === '2x4';
    cellEl.classList.toggle('is-expanded-2x4', expand);
    syncTooltips();
    if (persist && persistLayout) {
      saveLayoutPrefs({ pbSize: expand ? '2x4' : '1x2' });
    }
    notifyLayout();
    requestAnimationFrame(() => {
      const cur = getCurrentBook();
      if (cur) updateTitle(cur);
    });
    return expand;
  };

  // Toggle Paperback Cover Size: 1x2 <-> 2x4 on Cover Click!
  const toggleExpand2x4 = () => {
    if (!isHeroVisible) return false;
    const nowExpanded = !cellEl.classList.contains('is-expanded-2x4');
    return setPbSize(nowExpanded ? '2x4' : '1x2', { persist: true });
  };

  moduleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleExpand2x4();
  });

  if (titleEl) {
    titleEl.style.cursor = 'pointer';
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isHeroVisible) {
        nextPbSaveCloud = true;
        showNextBook({ forceRandom: false });
      }
    });
  }

  // Controller bindings
  if (heroToggleBtn) {
    heroToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setHeroVisible(!isHeroVisible);
    });
  }
  if (heroToggleRow) {
    heroToggleRow.addEventListener('click', (e) => {
      if (e.target === heroToggleBtn || heroToggleBtn?.contains(e.target)) return;
      e.stopPropagation();
      setHeroVisible(!isHeroVisible);
    });
  }

  if (autoToggleBtn) {
    autoToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setAutoAdvance(!isAutoAdvanceOn);
    });
  }
  if (autoToggleRow) {
    autoToggleRow.addEventListener('click', (e) => {
      if (e.target === autoToggleBtn || autoToggleBtn?.contains(e.target)) return;
      e.stopPropagation();
      setAutoAdvance(!isAutoAdvanceOn);
    });
  }

  if (greatToggleBtn) {
    greatToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleFilterMode();
    });
  }
  if (modeLabelEl) {
    modeLabelEl.querySelectorAll('.msd-mode-opt').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        if (opt.dataset.mode) setFilterMode(opt.dataset.mode);
      });
    });
  }
  if (greatToggleRow) {
    greatToggleRow.addEventListener('click', (e) => {
      if (e.target === greatToggleBtn || greatToggleBtn?.contains(e.target)) return;
      if (e.target?.closest?.('.msd-mode-opt')) return;
      e.stopPropagation();
      cycleFilterMode();
    });
  }

  if (prevBtnEl) {
    prevBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      showPrevBook();
    });
  }
  if (nextBtnEl) {
    nextBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      nextPbSaveCloud = true;
      showNextBook({ forceRandom: false });
    });
  }
  if (authorPrevBtnEl) {
    authorPrevBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      stepSameAuthorBook(-1);
    });
  }
  if (authorNextBtnEl) {
    authorNextBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      stepSameAuthorBook(1);
    });
  }
  if (whitelistBtnEl) {
    whitelistBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleWhitelistCurrent();
    });
  }
  if (blackballBtnEl) {
    blackballBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      blackballCurrent();
    });
  }

  // 1-click 'C' clipboard copy in #msdCellPaperbackCtrl (pre-warmed + dual Safari/Chromium fallback)
  if (copyBtnEl) {
    copyBtnEl.addEventListener('click', async (e) => {
      e.stopPropagation();
      const cur = getCurrentBook();
      if (!isHeroVisible || !cur?.url || !navigator.clipboard || typeof ClipboardItem === 'undefined') return;
      const curKey = getBookKey(cur);
      const markCopied = () => {
        isPbCopiedActive = true;
        copiedPbKey = curKey;
        syncPbCopiedForCurrent();
      };
      try {
        const itemSource =
          cachedPbPng.url === cur.url && cachedPbPng.blob
            ? cachedPbPng.blob
            : buildPbPngBlob(cur.url);
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': itemSource })]);
        console.log(`📋 Copied full-res paperback cover to clipboard: ${cur.title}`);
        markCopied();
      } catch (err) {
        try {
          const pngBlob = await buildPbPngBlob(cur.url);
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
          console.log(`📋 Copied full-res paperback cover to clipboard: ${cur.title}`);
          markCopied();
        } catch (err2) {
          const reason = err2?.message || err?.message || 'Copy failed';
          console.warn('📋 Paperback cover clipboard copy failed:', reason);
          copyBtnEl.title = `Copy failed: ${reason}`;
        }
      }
    });
  }

  if (typeof window !== 'undefined') {
    window.msdPaperbackBlackball = {
      list: () => Array.from(blackballSet),
      remove: (key) => {
        const clean = fromPbServerKey(key);
        blackballSet.delete(clean);
        saveSet(STORAGE_BLACKBALL, blackballSet);
        pushServerPbBlackball('remove', clean);
        syncControllerButtons();
      },
      clear: () => {
        const all = Array.from(blackballSet);
        blackballSet.clear();
        saveSet(STORAGE_BLACKBALL, blackballSet);
        all.forEach((k) => pushServerPbBlackball('remove', k));
        syncControllerButtons();
      }
    };
    window.msdPaperbackWhitelist = {
      list: () => Array.from(likedSet),
      liked: () => Array.from(likedSet),
      loved: () => Array.from(lovedSet),
      remove: (key) => {
        const clean = fromPbServerKey(key);
        likedSet.delete(clean);
        lovedSet.delete(clean);
        saveSet(STORAGE_LIKED, likedSet);
        saveSet(STORAGE_LOVED, lovedSet);
        pushServerPbSuperWhitelist('remove', clean);
        pushServerPbWhitelist('remove', clean);
        syncControllerButtons();
      },
      clear: () => {
        const all = Array.from(likedSet);
        likedSet.clear();
        lovedSet.clear();
        saveSet(STORAGE_LIKED, likedSet);
        saveSet(STORAGE_LOVED, lovedSet);
        all.forEach((k) => {
          pushServerPbSuperWhitelist('remove', k);
          pushServerPbWhitelist('remove', k);
        });
        syncControllerButtons();
      }
    };
    window.msdPaperbackSuperWhitelist = {
      list: () => Array.from(lovedSet),
      remove: (key) => {
        const clean = fromPbServerKey(key);
        lovedSet.delete(clean);
        saveSet(STORAGE_LOVED, lovedSet);
        pushServerPbSuperWhitelist('remove', clean);
        syncControllerButtons();
      },
      clear: () => {
        const all = Array.from(lovedSet);
        lovedSet.clear();
        saveSet(STORAGE_LOVED, lovedSet);
        all.forEach((k) => pushServerPbSuperWhitelist('remove', k));
        syncControllerButtons();
      }
    };
  }

  // Re-sync cloud lists whenever returning to an already-open tab from another device
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncServerPbLists();
      }
    });
  }

  // Initial state, catalog load & GoDaddy cloud whitelist sync
  setHeroVisible(isHeroVisible, { immediate: true, persist: false });
  syncControllerButtons();

  (async () => {
    try {
      const res = await fetch(`${jsonUrl}?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.books)) {
          books = json.books.filter((b) => b && b.url && b.title);
        }
      }
    } catch (_) {}
    await syncServerPbLists();
    syncControllerButtons();
    if (isHeroVisible && books.length > 0) {
      let resumed = false;
      if (persistLayout) {
        const savedPbKey = getLayoutPrefs().pbLastKey;
        if (savedPbKey && !blackballSet.has(savedPbKey)) {
          const match = books.find(
            (b) =>
              getBookKey(b) === savedPbKey &&
              (filterMode === 'all' ||
                (filterMode === 'liked' && (likedSet.has(savedPbKey) || lovedSet.has(savedPbKey))) ||
                (filterMode === 'loved' && lovedSet.has(savedPbKey)))
          );
          if (match) {
            lastSavedPbKey = savedPbKey;
            const shown = await pushBookAndDisplay(match);
            if (shown) {
              resumed = true;
              scheduleAuto();
            }
          }
        }
      }
      if (!resumed) {
        await showNextBook({ forceRandom: true });
      }
    }

    if (persistLayout) {
      onLayoutPrefsSync(async (cloudLayout) => {
        if (!cloudLayout) return;
        const curPbSize = cellEl.classList.contains('is-expanded-2x4') ? '2x4' : '1x2';
        if (['1x2', '2x4'].includes(cloudLayout.pbSize) && cloudLayout.pbSize !== curPbSize) {
          setPbSize(cloudLayout.pbSize, { persist: false });
        }
        if (typeof cloudLayout.pbVisible === 'boolean' && cloudLayout.pbVisible !== isHeroVisible) {
          setHeroVisible(cloudLayout.pbVisible, { persist: false });
        }
        if (typeof cloudLayout.pbAuto === 'boolean' && cloudLayout.pbAuto !== isAutoAdvanceOn) {
          setAutoAdvance(cloudLayout.pbAuto, { persist: false });
        }
        if (['all', 'liked', 'loved'].includes(cloudLayout.pbMode) && cloudLayout.pbMode !== filterMode) {
          filterMode = cloudLayout.pbMode;
          try { localStorage.setItem(STORAGE_MODE, filterMode); } catch (_) {}
          syncControllerButtons();
          scheduleAuto();
        }
        const curKey = getBookKey(getCurrentBook());
        if (isHeroVisible && !isTransitioning && cloudLayout.pbLastKey && cloudLayout.pbLastKey !== curKey && !blackballSet.has(cloudLayout.pbLastKey)) {
          const match = books.find((b) => getBookKey(b) === cloudLayout.pbLastKey);
          if (match) {
            lastSavedPbKey = cloudLayout.pbLastKey;
            await pushBookAndDisplay(match);
            scheduleAuto();
          }
        }
      });
    }
  })();

  return {
    next: () => showNextBook({ forceRandom: false }),
    prev: showPrevBook,
    toggleExpand2x4,
    setHeroVisible
  };
}
