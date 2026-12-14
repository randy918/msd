// =============================================================================
// 🍿 AMC20-TOP.JS - AMC Southroads 20 (Tulsa) #1 Movie Cell for MSD
// Mirrors Movies App's exact AMC 20 ranking algorithm:
//   - Fetches https://randymillerportfolio.com/movies/amc20.php (15-min GoDaddy cache)
//   - Ranks strictly by full-day showings with 2x PLF bias (IMAX / Dolby / 3D / PLF)
//   - Keeps only movies with live, non-expired, available showtimes today
//     (auto-rolls over to tomorrow's schedule late at night after final showtime)
//   - Honors https://randymillerportfolio.com/movies/blackball.json
//   - Displays the #1 ranked movie's English 16:9 TMDB backdrop inside the AMC 20 cell
// =============================================================================

import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';

const TMDB_API_KEY       = 'ca1f26ba6eb2ba4fb641257b39d3bea7';
const TMDB_IMG_BASE      = 'https://image.tmdb.org/t/p/w1280';
const MOVIES_BLACKBALL   = 'https://randymillerportfolio.com/movies/blackball.json';

function formatLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cleanAmc20MovieTitle(rawTitle) {
  if (!rawTitle || typeof rawTitle !== 'string') return '';
  return rawTitle
    .replace(/\s*\(\d{4}\)\s*$/g, '')
    .replace(/\s*\[[^\]]*\]\s*$/g, '')
    .trim();
}

function normalizeTitleKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/^disney's\s+/i, '')
    .replace(/^marvel studios'\s+/i, '')
    .replace(/[^a-z0-9]+/g, '');
}

function parseAmc20ShowtimeTimestamp(st, fallbackDateStr) {
  if (!st) return 0;
  if (typeof st.ticketingDate === 'string' && st.ticketingDate.includes('+')) {
    const [dPart, tPart] = st.ticketingDate.split('+');
    const [yr, mo, dy] = dPart.split('-').map(Number);
    const [hr, mn] = tPart.split(':').map(Number);
    if (yr && mo && dy && !Number.isNaN(hr) && !Number.isNaN(mn)) {
      return new Date(yr, mo - 1, dy, hr, mn, 0, 0).getTime();
    }
  }
  if (typeof st.date === 'string' && fallbackDateStr) {
    const m = st.date.trim().match(/^(\d{1,2}):(\d{2})\s*([ap])/i);
    if (m) {
      let hr = parseInt(m[1], 10);
      const mn = parseInt(m[2], 10);
      const mer = m[3].toLowerCase();
      if (mer === 'p' && hr < 12) hr += 12;
      if (mer === 'a' && hr === 12) hr = 0;
      const [yr, mo, dy] = fallbackDateStr.split('-').map(Number);
      if (yr && mo && dy) {
        return new Date(yr, mo - 1, dy, hr, mn, 0, 0).getTime();
      }
    }
  }
  return 0;
}

function isPlfShowtime(variant, amenityGroup, showtime) {
  const header = (variant?.filmFormatHeader || '').trim();
  const amenityNames = (amenityGroup?.amenities || []).map((a) => a?.name || '').join(' | ');
  const stFormats = (showtime?.filmFormat || []).map((f) => f?.filterName || '').join(' | ');
  const combined = `${header} | ${amenityNames} | ${stFormats}`;

  return (
    /imax/i.test(combined) ||
    /dolby/i.test(combined) ||
    /reald\s*3d|\b3d\b/i.test(combined) ||
    /prime|big\s*d|xl\s*at\s*amc|plf/i.test(combined) ||
    /premium\s*format/i.test(header)
  );
}

async function fetchBlackballSet() {
  try {
    const res = await fetch(`${MOVIES_BLACKBALL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return new Set();
    const list = await res.json();
    if (!Array.isArray(list)) return new Set();
    return new Set(list.map((s) => String(s || '').toLowerCase().trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

async function fetchAmc20RawJson(proxyUrl, dateStr) {
  try {
    const sep = proxyUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${proxyUrl}${sep}date=${encodeURIComponent(dateStr)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) {
      const text = await res.text();
      if (!text.trim().startsWith('{')) return null;
      return JSON.parse(text);
    }
    return await res.json();
  } catch {
    return null;
  }
}

function rankAmc20Movies(payload, dateStr, plfWeight, blackballSet) {
  const rawMovies = payload?.viewModel?.movies;
  if (!Array.isArray(rawMovies) || rawMovies.length === 0) return [];

  const nowMs = Date.now();
  const parsed = [];

  for (const rm of rawMovies) {
    const cleanTitle = cleanAmc20MovieTitle(rm.title || '');
    if (!cleanTitle) continue;
    if (blackballSet.has(cleanTitle.toLowerCase())) continue;

    const releaseYear = rm.releaseDate
      ? parseInt(String(rm.releaseDate).substring(0, 4), 10)
      : new Date().getFullYear();

    let totalDayShowings = 0;
    let plfDayShowings = 0;
    let weightedDayScore = 0;
    let liveShowingsCount = 0;

    const variants = Array.isArray(rm.variants) ? rm.variants : [];
    for (const variant of variants) {
      const amenityGroups = Array.isArray(variant.amenityGroups) ? variant.amenityGroups : [];
      for (const ag of amenityGroups) {
        const showtimes = Array.isArray(ag.showtimes) ? ag.showtimes : [];
        for (const st of showtimes) {
          const isPlf = isPlfShowtime(variant, ag, st);
          const weight = isPlf ? plfWeight : 1.0;
          const ts = parseAmc20ShowtimeTimestamp(st, dateStr);
          const isExpired = Boolean(st.expired) || (ts > 0 && ts < nowMs);
          const isSoldOut =
            Boolean(st.isSoldOut) ||
            (typeof st.type === 'string' && st.type.toLowerCase() !== 'available');

          totalDayShowings += 1;
          if (isPlf) plfDayShowings += 1;
          weightedDayScore += weight;

          if (!isExpired && !isSoldOut) {
            liveShowingsCount += 1;
          }
        }
      }
    }

    if (liveShowingsCount <= 0) continue;

    parsed.push({
      fandangoId: rm.id,
      cleanTitle,
      releaseYear,
      totalDayShowings,
      plfDayShowings,
      weightedDayScore,
      liveShowingsCount,
      fallbackPoster: rm.poster?.size?.full || rm.poster?.size?.large || ''
    });
  }

  // Exact Movies App sort: locked full-day weighted score (2x PLF), then PLF count, then total showings, then A-Z
  parsed.sort((a, b) => {
    if (b.weightedDayScore !== a.weightedDayScore) return b.weightedDayScore - a.weightedDayScore;
    if (b.plfDayShowings !== a.plfDayShowings) return b.plfDayShowings - a.plfDayShowings;
    if (b.totalDayShowings !== a.totalDayShowings) return b.totalDayShowings - a.totalDayShowings;
    return a.cleanTitle.localeCompare(b.cleanTitle);
  });

  return parsed;
}

async function matchMovieToTmdb(cleanTitle, releaseYear) {
  const targetNorm = normalizeTitleKey(cleanTitle);
  if (!targetNorm) return null;

  const queries = [cleanTitle];
  const stripped = cleanTitle.replace(/^(?:Disney's|Marvel Studios'|Tyler Perry's)\s+/i, '').trim();
  if (stripped && stripped !== cleanTitle) queries.push(stripped);

  for (const q of queries) {
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(q)}&include_adult=false&region=US`
      );
      if (!res.ok) continue;
      const data = await res.json();
      const results = (data.results || []).filter((m) => m && (m.backdrop_path || m.poster_path));
      if (results.length === 0) continue;

      const exactMatches = results.filter(
        (m) => normalizeTitleKey(m.title) === targetNorm || normalizeTitleKey(m.title) === normalizeTitleKey(q)
      );
      const pool = exactMatches.length > 0 ? exactMatches : results;
      pool.sort((a, b) => {
        const aHasBackdrop = a.backdrop_path ? 1 : 0;
        const bHasBackdrop = b.backdrop_path ? 1 : 0;
        if (aHasBackdrop !== bHasBackdrop) return bHasBackdrop - aHasBackdrop;
        const aYr = parseInt((a.release_date || '').substring(0, 4), 10) || 0;
        const bYr = parseInt((b.release_date || '').substring(0, 4), 10) || 0;
        if (releaseYear && (aYr === releaseYear) !== (bYr === releaseYear)) {
          return aYr === releaseYear ? -1 : 1;
        }
        return (b.popularity || 0) - (a.popularity || 0);
      });
      return pool[0];
    } catch {
      // Try next query
    }
  }
  return null;
}

async function fetchEnglishBackdrop(tmdbMovie) {
  if (!tmdbMovie?.id) return '';
  try {
    const res = await fetch(`https://api.themoviedb.org/3/movie/${tmdbMovie.id}/images?api_key=${TMDB_API_KEY}`);
    if (res.ok) {
      const data = await res.json();
      const backdrops = Array.isArray(data?.backdrops) ? data.backdrops : [];
      const enLogo = backdrops.find((b) => b.iso_639_1 === 'en' && b.file_path);
      if (enLogo?.file_path) return `${TMDB_IMG_BASE}${enLogo.file_path}`;
    }
  } catch {
    // Fall back to default backdrop
  }
  if (tmdbMovie.backdrop_path) return `${TMDB_IMG_BASE}${tmdbMovie.backdrop_path}`;
  if (tmdbMovie.poster_path) return `${TMDB_IMG_BASE}${tmdbMovie.poster_path}`;
  return '';
}

export function initAmc20TopModule(config = {}) {
  const {
    enabled = true,
    proxyUrl = 'https://randymillerportfolio.com/movies/amc20.php',
    moviesAppUrl = 'https://randymillerportfolio.com/movies/',
    plfWeight = 2.0,
    refreshIntervalMs = 15 * 60 * 1000,
    moduleEl = document.getElementById('msdModuleAmc20'),
    imgEl = document.getElementById('msdAmc20Img'),
    titleEl = document.getElementById('msdAmc20Title')
  } = config;

  const cellEl = document.getElementById('msdCellAmc20');
  if (!enabled) {
    if (cellEl) cellEl.style.display = 'none';
    return;
  }
  if (!moduleEl || !imgEl) return;

  const amcTimerDotEl = document.getElementById('msdAmc20TimerDot');
  const amcTimerDot = amcTimerDotEl
    ? createSubjectFacingTimerDot({ dotEl: amcTimerDotEl, ctrlCellEl: cellEl, subjectCellEl: cellEl })
    : null;

  if (titleEl) titleEl.textContent = 'AMC 20';

  moduleEl.title = 'AMC 20 — Open Movies App';
  moduleEl.addEventListener('click', () => {
    window.location.href = moviesAppUrl;
  });

  let lastImageUrl = '';
  let inFlight = false;

  async function refreshAmc20Top() {
    if (inFlight) return;
    inFlight = true;
    try {
      const blackballSet = await fetchBlackballSet();
      const todayStr = formatLocalDate(new Date());
      const rawToday = await fetchAmc20RawJson(proxyUrl, todayStr);
      let ranked = rankAmc20Movies(rawToday, todayStr, plfWeight, blackballSet);

      // Late-night automatic rollover to tomorrow's schedule if 0 live showings remain today
      if (ranked.length === 0 && rawToday?.viewModel?.movies?.length > 0) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = formatLocalDate(tomorrow);
        const rawTomorrow = await fetchAmc20RawJson(proxyUrl, tomorrowStr);
        ranked = rankAmc20Movies(rawTomorrow, tomorrowStr, plfWeight, blackballSet);
      }

      if (ranked.length === 0) return;

      // Pick #1 movie (falling back down list only if #1 has zero artwork anywhere)
      let chosen = null;
      let chosenTmdb = null;
      let imgUrl = '';
      for (const candidate of ranked.slice(0, 5)) {
        const tmdb = await matchMovieToTmdb(candidate.cleanTitle, candidate.releaseYear);
        const url = (await fetchEnglishBackdrop(tmdb)) || candidate.fallbackPoster || '';
        if (url) {
          chosen = candidate;
          chosenTmdb = tmdb;
          imgUrl = url;
          break;
        }
      }

      if (!chosen || !imgUrl) return;

      // Publish current AMC 20 #1 movie so the random Movie Hero cell never duplicates it
      const amcInfo = {
        tmdbId: chosenTmdb?.id != null ? String(chosenTmdb.id) : '',
        title: chosen.cleanTitle,
        normTitle: normalizeTitleKey(chosen.cleanTitle)
      };
      if (typeof window !== 'undefined') {
        const prev = window.__msdAmc20CurrentMovie;
        window.__msdAmc20CurrentMovie = amcInfo;
        if (!prev || prev.tmdbId !== amcInfo.tmdbId || prev.normTitle !== amcInfo.normTitle) {
          window.dispatchEvent(new CustomEvent('msd:amc20-change', { detail: amcInfo }));
        }
      }

      moduleEl.title = `AMC 20 #1: ${chosen.cleanTitle} — Open Movies App`;
      imgEl.alt = `AMC 20 #1: ${chosen.cleanTitle}`;

      if (imgUrl === lastImageUrl) return;
      lastImageUrl = imgUrl;

      const preloader = new Image();
      preloader.onload = () => {
        if (imgEl.classList.contains('is-loaded') && imgEl.src) {
          imgEl.classList.remove('is-loaded');
          setTimeout(() => {
            imgEl.src = imgUrl;
            requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
          }, 320);
        } else {
          imgEl.src = imgUrl;
          requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
        }
      };
      preloader.src = imgUrl;
      console.log(
        `🍿 MSD AMC 20 #1: ${chosen.cleanTitle} (score ${chosen.weightedDayScore}, ` +
        `${chosen.totalDayShowings} showings, ${chosen.plfDayShowings} PLF)`
      );
    } catch (err) {
      console.warn('[MSD AMC 20] Could not load #1 movie:', err?.message || err);
    } finally {
      inFlight = false;
    }
  }

  refreshAmc20Top();
  if (refreshIntervalMs > 0) {
    amcTimerDot?.start(refreshIntervalMs);
    setInterval(() => {
      refreshAmc20Top();
      amcTimerDot?.start(refreshIntervalMs);
    }, refreshIntervalMs);
  }
}
