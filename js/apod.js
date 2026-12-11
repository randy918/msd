// =============================================================================
// 🌌 APOD.JS - NASA Astronomy Picture of the Day cell for MSD
//   Every N minutes (default 3) the cell steps through 3 slots:
//     slot 1 = TODAY's APOD,  slot 2 & 3 = random picks from the 1995+ archive (photo OR video)
//   - Photos crossfade with a slow cinematic drift; videos show their thumbnail with a play
//     button (nothing streams until you click it)
//   - Titles use the dashboard's 3-level fit; if the full title still won't fit on one line,
//     words are dropped from the end and "..." is added after the last word kept
//   - Lower-right button advances to the next slot manually (and stops any playing video)
// =============================================================================

// APOD's new home (the legacy api.nasa.gov/planetary/apod was archived Dec 1, 2026): WordPress REST, CORS-open,
// ~11,500 entries back to 1995, newest first, random access via per_page=1&page=N.
import { startKenBurns } from './ken-burns.js';
import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';

const APOD_URL = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic';
const APOD_FIELDS = 'date,title,media_type,hdurl,permalink,basic_html';
const APOD_TOTAL_GUESS = 11000;
const TODAY_CACHE_KEY = 'msdApodToday';
// Safety-net fallback: NASA Science's APOD RSS feed (CORS-open, last ~30 days) used whenever the REST API is down
const APOD_FEED_URL = 'https://science.nasa.gov/feed/apod-basic/';
const API_RETRY_MS = 10 * 60 * 1000;
const FEED_REFRESH_MS = 60 * 60 * 1000;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// APOD dates follow US Eastern time: "today" is the Eastern calendar date, not the UTC or local one
const easternToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const toHttps = (u) => String(u || '').replace(/^http:\/\//i, 'https://');

function formatApodDate(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  return `${MONTHS[parseInt(m[2], 10) - 1]} ${parseInt(m[3], 10)}, ${m[1]}`;
}

const utcDay = (isoDate) => {
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : NaN;
};

const sizedImage = (hd) =>
  hd.includes('/content/dam/science/')
    ? `${hd.replace('/content/dam/science/', '/dynamicimage/assets/science/')}?w=1600&fit=clip`
    : hd;

// Pull the actual video link out of an entry's HTML (first YouTube / Vimeo link) -> embeddable URL
function extractEmbed(html) {
  const s = String(html || '');
  const yt = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^"'\s<]*v=|embed\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = s.match(/vimeo\.com\/(?:video\/)?(\d{5,})/i);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return '';
}

// Normalize one APOD record into what the cell needs, or null if unusable.
function normalizeApod(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').replace(/&#0?39;|&#8217;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const hd = toHttps(raw.hdurl);
  if (!title || !raw.date || !hd) return null;
  const base = { title, date: String(raw.date).slice(0, 10), src: sizedImage(hd), altSrc: hd, page: raw.permalink || '' };
  if (raw.media_type === 'video') {
    const embed = extractEmbed(raw.basic_html);
    // No usable embed: still show the poster frame as a picture
    return embed ? { ...base, kind: 'video', embed } : { ...base, kind: 'image' };
  }
  return { ...base, kind: 'image' };
}

// Parse the legacy RSS feed into the same item shape (everything shows as a still image)
async function fetchLegacyFeed() {
  const res = await fetch(APOD_FEED_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = new DOMParser().parseFromString(await res.text(), 'application/xml');
  const out = [];
  xml.querySelectorAll('item').forEach((node) => {
    const text = (tag) => node.getElementsByTagName(tag)[0]?.textContent?.trim() || '';
    const title = text('title').replace(/\s+/g, ' ');
    const hd = toHttps(text('apod:hdurl'));
    const pub = new Date(text('pubDate'));
    if (!title || !hd || Number.isNaN(pub.getTime())) return;
    // Right-size the picture through NASA's image service instead of pulling the 4K original
    const sized = hd.includes('/content/dam/science/')
      ? `${hd.replace('/content/dam/science/', '/dynamicimage/assets/science/')}?w=1600&fit=clip`
      : hd;
    out.push({
      kind: 'image',
      legacy: true,
      title,
      date: pub.toISOString().slice(0, 10),
      src: sized,
      altSrc: hd,
      page: text('link')
    });
  });
  return out;
}

async function apodFetch(params) {
  const res = await fetch(`${APOD_URL}?_fields=${APOD_FIELDS}&${params}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = parseInt(res.headers.get('x-wp-total') || '0', 10) || 0;
  const json = await res.json();
  return { json: Array.isArray(json) ? json : [json], total };
}

export function initApodModule(config = {}) {
  const {
    enabled = true,
    apiKey = 'DEMO_KEY',
    rotateMin = 3,
    kenBurnsZoom = 1.14,
    cellEl = document.getElementById('msdCellApod'),
    moduleEl = document.getElementById('msdModuleApod'),
    imgEls = [document.getElementById('msdApodImgA'), document.getElementById('msdApodImgB')],
    captionEl = document.getElementById('msdApodCaption'),
    btnEl = document.getElementById('msdApodNextBtn'),
    playEl = document.getElementById('msdApodPlayBtn'),
    titleEl = document.getElementById('msdApodTitle'),
    hoverTitleEl = document.getElementById('msdApodHoverTitle'),
    timerDotEl = document.getElementById('msdApodTimerDot')
  } = config;

  if (!enabled) {
    if (cellEl) cellEl.style.display = 'none';
    return null;
  }
  if (!moduleEl || !imgEls[0] || !imgEls[1]) return null;

  const timerDot = createSubjectFacingTimerDot({ dotEl: timerDotEl, ctrlCellEl: cellEl, subjectCellEl: cellEl });
  const slotMs = Math.max(0.5, rotateMin) * 60 * 1000;

  let todayItem = null;
  let pool = [];
  let slot = -1; // 0 = today, 1..2 = random past
  let frontIdx = 0;
  let current = null;
  let videoFrame = null;
  let busy = false;
  let timer = null;
  let apiDownUntil = 0; // while in the future, skip api.nasa.gov and use the legacy feed
  let feedCache = { at: 0, list: [] };
  const shownDates = [];

  // The trimmed title is stored by the dashboard's own refit as raw text, so a later width/font change could
  // never win words back. Re-run the full-title word-trim from the ORIGINAL title whenever the width changes.
  let titleFitState = null;
  const refitTitle = () => {
    if (!titleFitState || !titleEl) return;
    const w = Math.round(titleEl.getBoundingClientRect().width);
    if (w <= 0 || w === titleFitState.w) return;
    setTitle(titleFitState.item, titleFitState.isToday);
  };
  if (typeof ResizeObserver === 'function' && titleEl) new ResizeObserver(refitTitle).observe(titleEl);
  document.fonts?.ready?.then(() => {
    if (titleFitState) setTitle(titleFitState.item, titleFitState.isToday);
  });

  // ----- Title: 3-level fit, then word-trim + "..." as a last resort ---------------------------
  const setTitle = (item, isToday) => {
    if (!titleEl) return;
    titleFitState = { item, isToday, w: Math.round(titleEl.getBoundingClientRect().width) };
    const year = String(item.date).slice(0, 4);
    const m = String(item.date).match(/^\d{4}-(\d{2})-(\d{2})/);
    const monthDay = m ? `${MONTHS[parseInt(m[1], 10) - 1]} ${parseInt(m[2], 10)}` : year;
    // Legacy-feed mode is acknowledged right in the title with "Recent" (last ~30 days only)
    const suffix = item.legacy
      ? `${isToday ? 'Today' : monthDay} · Recent`
      : isToday ? 'Today' : year;
    titleEl.title = `${item.title} (${formatApodDate(item.date)})`;
    const fit = window.msdFitCellTitle;
    if (typeof fit !== 'function') {
      titleEl.textContent = `${item.title} · ${suffix}`;
      return;
    }
    const words = item.title.split(' ');
    for (let n = words.length; n >= 1; n--) {
      const head = words.slice(0, n).join(' ');
      const text = `${n < words.length ? `${head}...` : head} · ${suffix}`;
      fit(titleEl, { maxLines: 1, rawText: text, fullText: '' });
      if (!titleEl.classList.contains('is-fit-ellipsis')) return;
    }
  };

  // Big centered title treatment shown on hover (white "bold" font + soft shadow)
  const setHoverTitle = (item, isToday) => {
    if (!hoverTitleEl) return;
    const main = hoverTitleEl.querySelector('.msd-apod-ht-main');
    const sub = hoverTitleEl.querySelector('.msd-apod-ht-sub');
    if (main) main.textContent = item.title;
    if (sub) sub.textContent = `${isToday ? 'TODAY · ' : item.onThisDay ? 'ON THIS DAY · ' : ''}${formatApodDate(item.date).toUpperCase()}`;
  };

  const setCaption = (item) => {
    if (!captionEl) return;
    captionEl.textContent = formatApodDate(item.date).toUpperCase();
    captionEl.classList.add('is-shown');
  };

  const updateButton = () => {
    if (!btnEl) return;
    btnEl.textContent = `${Math.max(slot, 0) + 1}/3`;
    btnEl.title = 'Next space picture';
    btnEl.setAttribute('aria-label', 'Next space picture');
  };

  // ----- Data ----------------------------------------------------------------------------------
  const getFeed = async () => {
    if (feedCache.list.length && Date.now() - feedCache.at < FEED_REFRESH_MS) return feedCache.list;
    try {
      const list = await fetchLegacyFeed();
      if (list.length) feedCache = { at: Date.now(), list };
    } catch (err) {
      console.warn('[MSD APOD] legacy feed failed:', err?.message || err);
    }
    return feedCache.list;
  };

  const markApiDown = (err) => {
    apiDownUntil = Date.now() + API_RETRY_MS;
    console.warn('[MSD APOD] APOD REST API unavailable, using RSS feed:', err?.message || err);
  };

  const loadToday = async () => {
    const etToday = easternToday();
    // Keep the in-memory item only while it really is today's (Eastern) entry; a dashboard left open past
    // midnight, or NASA publishing late, must re-fetch instead of showing yesterday's picture forever.
    if (todayItem && !todayItem.legacy && todayItem.date >= etToday) return todayItem;
    if (todayItem?.legacy && todayItem.date >= etToday && Date.now() < apiDownUntil) return todayItem;
    const staleItem = todayItem;
    todayItem = null;
    if (Date.now() < apiDownUntil) {
      todayItem = (await getFeed())[0] || null;
      return todayItem;
    }
    try {
      const cached = JSON.parse(localStorage.getItem(TODAY_CACHE_KEY) || 'null');
      // Only trust a cached entry that is already today's Eastern APOD
      if (cached?.item && cached.item.date >= etToday) {
        todayItem = cached.item;
        return todayItem;
      }
    } catch (_) {}
    try {
      const norm = normalizeApod((await apodFetch('per_page=1')).json[0]);
      if (norm) {
        todayItem = norm;
        // Cache only once it is today's entry; if NASA hasn't posted yet we re-check next time
        if (norm.date >= etToday) {
          try {
            localStorage.setItem(TODAY_CACHE_KEY, JSON.stringify({ fetchedOn: etToday, item: norm }));
          } catch (_) {}
        }
      }
    } catch (err) {
      markApiDown(err);
    }
    if (!todayItem) todayItem = (await getFeed())[0] || null;
    if (!todayItem) todayItem = staleItem;
    return todayItem;
  };

  const takeRandomLegacy = async () => {
    const list = (await getFeed()).filter((it) => it.date !== todayItem?.date);
    const fresh = list.filter((it) => !shownDates.includes(it.date));
    const pickFrom = fresh.length ? fresh : list;
    return pickFrom.length ? pickFrom[Math.floor(Math.random() * pickFrom.length)] : null;
  };

  let archiveTotal = APOD_TOTAL_GUESS;

  // "On this day": find the archive position of a specific calendar date. The archive is ~1 entry per day,
  // newest first, so position ~= days back from today; a couple of quick corrections land on the exact day.
  const findPageForDate = async (targetDate, newestDate) => {
    const target = utcDay(targetDate);
    const newest = utcDay(newestDate);
    if (!Number.isFinite(target) || !Number.isFinite(newest) || target > newest) return 0;
    let idx = Math.round(newest - target);
    for (let tries = 0; tries < 4; tries++) {
      const { json } = await apodFetch(`per_page=1&page=${idx + 1}`);
      const got = utcDay(json[0]?.date);
      if (!Number.isFinite(got)) return 0;
      if (got === target) return idx + 1;
      idx = Math.max(0, idx + Math.round(got - target)); // entries newer than target -> move further back
    }
    return 0;
  };

  const takeOnThisDay = async () => {
    // Same calendar date as today (Eastern), regardless of which entry is currently the newest
    const base = easternToday();
    const newest = todayItem?.date || base;
    const [yy, mm, dd] = base.split('-').map(Number);
    const firstDay = utcDay('1995-06-16');
    const years = [];
    for (let y = 1995; y < yy; y++) { // (years strictly before today's)
      const d = new Date(Date.UTC(y, mm - 1, dd));
      if (d.getUTCMonth() !== mm - 1) continue; // e.g. Feb 29 in a non-leap year
      if (utcDay(d.toISOString().slice(0, 10)) < firstDay) continue;
      if (!shownDates.includes(d.toISOString().slice(0, 10))) years.push(d.toISOString().slice(0, 10));
    }
    // Try a few random years (a year can occasionally lack an entry for that exact date)
    for (let attempt = 0; attempt < 3 && years.length; attempt++) {
      const target = years.splice(Math.floor(Math.random() * years.length), 1)[0];
      try {
        const page = await findPageForDate(target, newest);
        if (!page) continue;
        const { json } = await apodFetch(`per_page=1&page=${page}`);
        const item = normalizeApod(json[0]);
        if (item && item.date === target) return { ...item, onThisDay: true };
      } catch (err) {
        markApiDown(err);
        return null;
      }
    }
    return null;
  };

  const takeRandom = async () => {
    if (Date.now() < apiDownUntil) return takeRandomLegacy();
    const sameDay = await takeOnThisDay(); // preferred: this calendar date in a different year
    if (sameDay) return sameDay;
    if (Date.now() < apiDownUntil) return takeRandomLegacy();
    for (let attempt = 0; attempt < 4; attempt++) {
      const page = 2 + Math.floor(Math.random() * Math.max(1, archiveTotal - 1));
      try {
        const { json, total } = await apodFetch(`per_page=1&page=${page}`);
        if (total > 0) archiveTotal = total;
        const item = normalizeApod(json[0]);
        if (item && item.date !== todayItem?.date && !shownDates.includes(item.date)) return item;
      } catch (err) {
        if (/HTTP 400/.test(String(err?.message))) {
          archiveTotal = Math.floor(archiveTotal * 0.9); // page past the end: shrink the range and retry
          continue;
        }
        markApiDown(err);
        return takeRandomLegacy();
      }
    }
    return takeRandomLegacy();
  };

  // ----- Display -------------------------------------------------------------------------------
  const preload = (url) =>
    new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(url);
      im.onerror = () => reject(new Error('image failed'));
      im.src = url;
    });

  const clearVideo = () => {
    if (videoFrame) {
      videoFrame.remove();
      videoFrame = null;
    }
    moduleEl.classList.remove('is-apod-playing');
  };

  const show = async (item, isToday) => {
    try {
      await preload(item.src);
    } catch (_) {
      try {
        if (!item.altSrc) throw new Error('no alt');
        await preload(item.altSrc);
        item = { ...item, src: item.altSrc };
      } catch (_2) {
        return false;
      }
    }
    shownDates.push(item.date);
    if (shownDates.length > 12) shownDates.shift();
    clearVideo();
    const nextIdx = 1 - frontIdx;
    const front = imgEls[frontIdx];
    const back = imgEls[nextIdx];
    back.classList.remove('is-loaded');
    back.src = item.src;
    back.alt = item.title;
    void back.offsetWidth;
    back.classList.add('is-loaded');
    startKenBurns(back); // Movies-app style sweeps, chained for as long as the photo is up
    front.classList.remove('is-loaded');
    frontIdx = nextIdx;
    current = item;
    moduleEl.classList.toggle('has-apod-video', item.kind === 'video');
    setTitle(item, isToday);
    setHoverTitle(item, isToday);
    setCaption(item);
    updateButton();
    return true;
  };

  const advance = async () => {
    if (busy) return;
    busy = true;
    moduleEl.classList.add('is-mars-loading');
    try {
      for (let tries = 0; tries < 4; tries++) {
        const nextSlot = (slot + 1) % 3;
        const isToday = nextSlot === 0;
        let item = isToday ? await loadToday() : await takeRandom();
        if (!item && isToday) item = await takeRandom(); // today unavailable: fall back to a random pick
        if (!item) {
          slot = nextSlot;
          continue;
        }
        slot = nextSlot;
        if (await show(item, isToday)) return;
      }
    } finally {
      moduleEl.classList.remove('is-mars-loading');
      busy = false;
    }
  };

  const playVideo = () => {
    if (!current || current.kind !== 'video' || videoFrame) return;
    const sep = current.embed.includes('?') ? '&' : '?';
    videoFrame = document.createElement('iframe');
    videoFrame.className = 'msd-apod-video';
    videoFrame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    videoFrame.setAttribute('allowfullscreen', '');
    videoFrame.src = `${current.embed}${sep}autoplay=1&rel=0`;
    (moduleEl.querySelector('.msd-mars-clip') || moduleEl).appendChild(videoFrame);
    moduleEl.classList.add('is-apod-playing');
  };

  playEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    playVideo();
  });

  btnEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    advance();
    start(); // restart the 3-minute clock from this manual change
  });

  const start = () => {
    if (timer) clearInterval(timer);
    timerDot.start(slotMs);
    timer = setInterval(() => {
      timerDot.start(slotMs);
      // Don't yank away a video the user is watching; hop at the next tick after it's closed
      if (document.visibilityState !== 'visible' || videoFrame) return;
      advance();
    }, Math.max(0.5, rotateMin) * 60 * 1000);
  };

  advance();
  start();
  return { next: () => btnEl?.click() };
}
