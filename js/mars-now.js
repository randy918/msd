// =============================================================================
// 🔴 MARS-NOW.JS - "Mars Now" cell for MSD
// Near-live raw photos straight from NASA's Mars rovers (public JSON feed, CORS-open):
//   - Rotating channels (rover + camera), switched by the lower-right button
//   - Newest images first, crossfaded with a slow cinematic drift (Ken Burns)
//   - Black & white cameras get a warm "Martian copper" tint
//   - Caption shows the rover's own sol (Martian day) + local Mars clock for each shot
// =============================================================================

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
  return list;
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
    titleEl = document.getElementById('msdMarsTitle')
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

  const cache = new Map(); // channel idx -> { at, list }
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
    btnEl.textContent = autoMode ? `1-${channels.length}` : `${channelIdx + 1}/${channels.length}`;
    btnEl.title = autoMode
      ? `Auto: cycling all ${channels.length} channels every ${autoCycleMin} min (now ${ch.rover} · ${ch.camera}) — click for channel 1`
      : `${ch.rover} · ${ch.camera} — click for next Mars channel`;
    btnEl.setAttribute('aria-label', btnEl.title);
  };

  const setCaption = (img) => {
    if (!captionEl) return;
    const { sol, clock } = parseMarsTime(img);
    captionEl.textContent = sol ? `SOL ${sol}${clock ? ` · ${clock}` : ''}` : '';
    captionEl.classList.toggle('is-shown', Boolean(sol));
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

    back.classList.remove('is-loaded', 'is-drifting');
    back.classList.toggle('is-mono', Boolean(ch.mono));
    back.style.setProperty('--msd-mars-dx', `${(Math.random() * 6 - 3).toFixed(2)}%`);
    back.style.setProperty('--msd-mars-dy', `${(Math.random() * 6 - 3).toFixed(2)}%`);
    back.style.setProperty('--msd-mars-zoom', String(kenBurnsZoom));
    back.style.setProperty('--msd-mars-drift-sec', `${rotateSec + 3}s`);
    back.src = url;
    back.alt = img.title || `${ch.rover} ${ch.camera}`;
    void back.offsetWidth;
    back.classList.add('is-loaded', 'is-drifting');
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
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') advance();
    }, Math.max(4, rotateSec) * 1000);
  };

  let hopping = false;
  const loadChannel = async ({ force = false } = {}) => {
    const mySeq = ++loadSeq;
    const ch = channels[channelIdx];
    setTitle();
    setButton();
    moduleEl.classList.add('is-mars-loading');
    let entry = cache.get(channelIdx);
    const stale = !entry || Date.now() - entry.at > refreshMin * 60 * 1000;
    if (force || stale) {
      try {
        const fresh = await fetchChannelImages(ch, perChannel);
        if (fresh.length) {
          entry = { at: Date.now(), list: fresh };
          cache.set(channelIdx, entry);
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
  };

  const stopAuto = () => {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  };
  const startAuto = () => {
    stopAuto();
    if (!autoMode || autoCycleMin <= 0) return;
    autoTimer = setInterval(() => {
      if (!autoMode || document.visibilityState !== 'visible') return;
      channelIdx = (channelIdx + 1) % channels.length;
      loadChannel();
    }, autoCycleMin * 60 * 1000);
  };

  // Button cycle: 1/4 -> 2/4 -> 3/4 -> 4/4 -> 1-4 (auto) -> 1/4 ...
  btnEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (autoMode) {
      autoMode = false;
      channelIdx = 0;
    } else if (channelIdx >= channels.length - 1) {
      autoMode = true;
      channelIdx = 0;
    } else {
      channelIdx += 1;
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
