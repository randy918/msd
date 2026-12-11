// =============================================================================
// 🔴 MARS-NOW.JS - "Mars Now" cell for MSD
// Near-live raw photos straight from NASA's Mars rovers (public JSON feed, CORS-open):
//   - Rotating channels (rover + camera), switched by the lower-right button
//   - Newest images first, crossfaded with a slow cinematic drift (Ken Burns)
//   - Black & white cameras get a warm "Martian copper" tint
//   - Caption shows the rover's own sol (Martian day) + local Mars clock for each shot
// =============================================================================

import { startKenBurns } from './ken-burns.js';
import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';

const MARS_FEED = 'https://mars.nasa.gov/rss/api/?feed=raw_images&feedtype=json&page=0&order=sol+desc,date_taken+desc';
const STORAGE_KEY = 'msdMarsChannel';

function pickImageUrl(img) {
  const f = img?.image_files || {};
  return f.large || f.medium || f.full_res || f.small || '';
}

// "Sol-02064M13:07:23.167" -> { sol: 2064, clock: "1:07 PM" }
function parseMarsTime(img) {
  const raw = String(img?.date_taken_mars || '');
  const m = raw.match(/Sol-0*(\d+)M(\d{1,2}):(\d{2})/i);
  const sol = Number(img?.sol) || (m ? Number(m[1]) : 0);
  if (!m) return { sol, clock: '' };
  let h = parseInt(m[2], 10);
  const min = m[3];
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return { sol, clock: `${h}:${min} ${ap}` };
}

async function fetchChannelImages(ch, perChannel) {
  const url = `${MARS_FEED}&category=${encodeURIComponent(ch.mission)}&num=${ch.fetchNum || 100}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const re = new RegExp(ch.instrument, 'i');
  let list = (Array.isArray(data?.images) ? data.images : []).filter((img) => {
    const inst = img?.camera?.instrument || '';
    const type = String(img?.sample_type || '').toLowerCase();
    return re.test(inst) && type !== 'thumbnail' && pickImageUrl(img);
  });
  // Prefer complete frames; fall back to rover sub-frames when too few
  const full = list.filter((i) => String(i.sample_type || '').toLowerCase() === 'full');
  if (full.length >= 6) list = full;
  // Spread picks across the batch so we don't show many near-identical tiles
  if (list.length > perChannel) {
    const step = list.length / perChannel;
    list = Array.from({ length: perChannel }, (_, i) => list[Math.floor(i * step)]);
  }
  // Keep only the fields we use so the cache stays small
  return list.map((img) => ({
    image_files: { large: img.image_files?.large || '', medium: img.image_files?.medium || '', full_res: img.image_files?.full_res || '' },
    sol: img.sol,
    date_taken_mars: img.date_taken_mars,
    title: img.title,
    link: img.link
  }));
}

export function initMarsNowModule(config = {}) {
  const {
    enabled = true,
    channels = [],
    rotateSec = 16,
    refreshMin = 30,
    perChannel = 20,
    kenBurnsZoom = 1.14,
    autoCycleMin = 3,
    cellEl = document.getElementById('msdCellMars'),
    moduleEl = document.getElementById('msdModuleMars'),
    imgEls = [document.getElementById('msdMarsImgA'), document.getElementById('msdMarsImgB')],
    captionEl = document.getElementById('msdMarsCaption'),
    btnEl = document.getElementById('msdMarsChannelBtn'),
    toggleEl = document.getElementById('msdMarsSlideshowBtn'),
    titleEl = document.getElementById('msdMarsTitle'),
    timerDotEl = document.getElementById('msdMarsTimerDot')
  } = config;

  if (!enabled || channels.length === 0) {
    if (cellEl) cellEl.style.display = 'none';
    return null;
  }
  if (!moduleEl || !imgEls[0] || !imgEls[1]) return null;

  let channelIdx = 0;
  let autoMode = false; // 5th mode "1-4": cycles through every channel on a timer
  let autoTimer = null;
  try {
    const savedRaw = localStorage.getItem(STORAGE_KEY) || '0';
    if (savedRaw === 'auto') {
      autoMode = true;
    } else {
      const saved = parseInt(savedRaw, 10);
      if (Number.isFinite(saved) && saved >= 0 && saved < channels.length) channelIdx = saved;
    }
  } catch (_) {}

  const CACHE_KEY = 'msdMarsCacheV2';
  // Countdown triangle along the bottom edge: next channel (auto 1-4 mode) or next photo (single channel)
  const timerDot = createSubjectFacingTimerDot({ dotEl: timerDotEl, ctrlCellEl: cellEl, subjectCellEl: cellEl });
  const kickPhotoTimer = () => {
    if (!autoMode) timerDot.start(Math.max(4, rotateSec) * 1000);
  };

  // Slideshow membership (the red/green circle): which channels the "1-4" auto mode visits.
  // This only affects 1-4 mode; the button always lets you flip to any channel by hand.
  const SHOW_KEY = 'msdMarsSlideshow';
  let inShowSet = new Set(channels.map((c, i) => (c.slideshow === false ? -1 : i)).filter((i) => i >= 0));
  try {
    const savedShow = JSON.parse(localStorage.getItem(SHOW_KEY) || 'null');
    if (Array.isArray(savedShow)) {
      const valid = savedShow.filter((i) => Number.isInteger(i) && i >= 0 && i < channels.length);
      if (valid.length) inShowSet = new Set(valid);
    }
  } catch (_) {}
  const inShow = (i) => inShowSet.has(i);
  const nextInShow = (from) => {
    for (let k = 1; k <= channels.length; k++) {
      const i = (from + k) % channels.length;
      if (inShow(i)) return i;
    }
    return (from + 1) % channels.length;
  };
  const firstInShow = () => (inShow(0) ? 0 : nextInShow(0));
  if (autoMode && !inShow(channelIdx)) channelIdx = firstInShow();

  const cache = new Map(); // channel idx -> { at, list }
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    Object.entries(saved).forEach(([k, v]) => {
      const idx = Number(k);
      if (idx >= 0 && idx < channels.length && v?.list?.length && Date.now() - v.at < refreshMin * 60 * 1000) {
        cache.set(idx, v);
      }
    });
  } catch (_) {}
  const persistCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(cache)));
    } catch (_) {}
  };
  let shownChannel = -1; // channel whose photo is currently on screen
  let list = [];
  let pos = -1;
  let frontIdx = 0;
  let timer = null;
  let loadSeq = 0;
  let current = null;

  const setTitle = () => {
    if (!titleEl) return;
    const ch = channels[channelIdx];
    const raw = `MARS · ${ch.rover}`;
    const full = `MARS · ${ch.rover} · ${ch.camera}`;
    titleEl.title = `${ch.rover} — ${ch.camera}`;
    if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(titleEl, { maxLines: 1, rawText: raw, fullText: full });
    } else {
      titleEl.textContent = full;
    }
  };

  const setButton = () => {
    if (!btnEl) return;
    const ch = channels[channelIdx];
    btnEl.textContent = `${channelIdx + 1}/${channels.length}`;
    btnEl.classList.toggle('is-auto', autoMode);
    if (toggleEl) {
      const on = inShow(channelIdx);
      toggleEl.classList.toggle('is-on', on);
      toggleEl.classList.toggle('is-off', !on);
      toggleEl.title = on
        ? `Green: channel ${channelIdx + 1} is IN the 1-${channels.length} slideshow — click to take it out (you can still flip to it by hand)`
        : `Red: channel ${channelIdx + 1} is OUT of the 1-${channels.length} slideshow — click to put it back in`;
      toggleEl.setAttribute('aria-label', toggleEl.title);
    }
    btnEl.title = autoMode
      ? `AUTO 1-${channels.length}: switching channel every ${autoCycleMin} min (now ${ch.rover} · ${ch.camera}) — click to stop at channel 1`
      : `${ch.rover} · ${ch.camera} — click for next Mars channel`;
    btnEl.setAttribute('aria-label', btnEl.title);
  };

  const setCaption = (img) => {
    if (!captionEl) return;
    const ch = channels[channelIdx];
    const { sol, clock } = parseMarsTime(img);
    const line2 = sol ? `SOL ${sol}${clock ? ` · ${clock}` : ''}` : '';
    // Two lines so you can always see exactly which rover/camera you're looking at
    captionEl.textContent = `${ch.camera} · ${ch.rover}${line2 ? `\n${line2}` : ''}`;
    captionEl.classList.add('is-shown');
  };

  const preload = (url) =>
    new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(url);
      im.onerror = () => reject(new Error('image failed'));
      im.src = url;
    });

  const showImage = async (img, seq) => {
    const url = pickImageUrl(img);
    try {
      await preload(url);
    } catch (_) {
      return false;
    }
    if (seq !== loadSeq) return true;
    const ch = channels[channelIdx];
    const nextIdx = 1 - frontIdx;
    const front = imgEls[frontIdx];
    const back = imgEls[nextIdx];
    // Channel changes get a longer, more cinematic crossfade. The new photo fades in OVER the old one,
    // and the old one only disappears once the new one is fully opaque (no dip to black in between).
    const isChannelSwitch = shownChannel !== channelIdx;
    const fadeSec = isChannelSwitch ? 2.4 : 1.4;
    back.style.zIndex = '2';
    front.style.zIndex = '1';
    back.style.transition = `opacity ${fadeSec}s ease-in-out 0s`;
    front.style.transition = `opacity 0.05s linear ${fadeSec}s`;
    if (isChannelSwitch) setTitle();
    shownChannel = channelIdx;

    back.classList.remove('is-loaded');
    back.classList.toggle('is-mono', Boolean(ch.mono));
    back.src = url;
    back.alt = img.title || `${ch.rover} ${ch.camera}`;
    void back.offsetWidth;
    back.classList.add('is-loaded');
    startKenBurns(back); // Movies-app style sweeps, chained for as long as the photo is up
    front.classList.remove('is-loaded');
    frontIdx = nextIdx;
    current = img;
    setCaption(img);
    moduleEl.title = img.title || '';
    return true;
  };

  const advance = async () => {
    if (!list.length) return;
    const seq = loadSeq;
    for (let tries = 0; tries < list.length; tries++) {
      pos = (pos + 1) % list.length;
      if (await showImage(list[pos], seq)) return;
    }
  };

  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
  const start = () => {
    stop();
    kickPhotoTimer();
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        advance();
        kickPhotoTimer();
      }
    }, Math.max(4, rotateSec) * 1000);
  };

  let hopping = false;
  const loadChannel = async ({ force = false } = {}) => {
    const mySeq = ++loadSeq;
    const ch = channels[channelIdx];
    setButton();
    if (shownChannel === -1) setTitle(); // first load only; afterwards title + caption change together with the photo
    // Stop the previous channel's rotation; its last photo stays up until the new channel's
    // first photo crossfades in over it (same feel as the Movies hero)
    stop();
    moduleEl.classList.add('is-mars-loading');
    let entry = cache.get(channelIdx);
    const stale = !entry || Date.now() - entry.at > refreshMin * 60 * 1000;
    if (force || stale) {
      try {
        const fresh = await fetchChannelImages(ch, perChannel);
        if (fresh.length) {
          entry = { at: Date.now(), list: fresh };
          cache.set(channelIdx, entry);
          persistCache();
        }
      } catch (err) {
        console.warn('[MSD Mars Now] feed failed:', err?.message || err);
      }
    }
    if (mySeq !== loadSeq) return;
    moduleEl.classList.remove('is-mars-loading');
    if (!entry || !entry.list.length) {
      // Nothing usable on this channel right now: hop to the next one
      if (channels.length > 1 && !hopping) {
        hopping = true;
        channelIdx = (channelIdx + 1) % channels.length;
        await loadChannel();
        hopping = false;
      }
      return;
    }
    list = entry.list;
    pos = -1;
    await advance();
    start();
    warmOtherChannels();
  };

  // Quietly pre-load the other channels so switching (and the 1-4 auto mode) is instant
  let warming = false;
  const warmOtherChannels = async () => {
    if (warming) return;
    warming = true;
    try {
      for (let i = 0; i < channels.length; i++) {
        const e = cache.get(i);
        if (e && Date.now() - e.at < refreshMin * 60 * 1000) continue;
        await new Promise((r) => setTimeout(r, 1500));
        try {
          const fresh = await fetchChannelImages(channels[i], perChannel);
          if (fresh.length) {
            cache.set(i, { at: Date.now(), list: fresh });
            persistCache();
          }
        } catch (_) {}
      }
    } finally {
      warming = false;
    }
  };

  const stopAuto = () => {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  };
  const startAuto = () => {
    stopAuto();
    if (!autoMode || autoCycleMin <= 0) return;
    timerDot.start(autoCycleMin * 60 * 1000);
    autoTimer = setInterval(() => {
      if (!autoMode || document.visibilityState !== 'visible') return;
      channelIdx = nextInShow(channelIdx);
      timerDot.start(autoCycleMin * 60 * 1000);
      loadChannel();
    }, autoCycleMin * 60 * 1000);
  };

  // Red/green circle: add or remove the channel on screen from the 1-4 slideshow
  toggleEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (inShow(channelIdx)) {
      if (inShowSet.size <= 1) return; // keep at least one channel in the slideshow
      inShowSet.delete(channelIdx);
    } else {
      inShowSet.add(channelIdx);
    }
    try { localStorage.setItem(SHOW_KEY, JSON.stringify([...inShowSet])); } catch (_) {}
    setButton();
  });

  // Button cycle: 1/4 -> 2/4 -> 3/4 -> 4/4 -> 1-4 (auto) -> 1/4 ...
  btnEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (autoMode) {
      autoMode = false;
      channelIdx = 0;
    } else if (channelIdx >= channels.length - 1) {
      autoMode = true;
      channelIdx = firstInShow();
    } else {
      channelIdx += 1; // manual flipping always reaches every channel
    }
    try { localStorage.setItem(STORAGE_KEY, autoMode ? 'auto' : String(channelIdx)); } catch (_) {}
    startAuto();
    loadChannel();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const entry = cache.get(channelIdx);
      if (!entry || Date.now() - entry.at > refreshMin * 60 * 1000) loadChannel();
    }
  });

  startAuto();
  loadChannel();
  return { next: () => btnEl?.click(), refresh: () => loadChannel({ force: true }) };
}
