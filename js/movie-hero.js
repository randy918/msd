// =============================================================================
// 🎬 MOVIE-HERO.JS - Horizontal Hero Movie & TV Cell for MSD
// Mirrors the Movies app's exact startup random hero pools & probabilities:
//   - 50% Movies (60% Current Theatrical + 40% Upcoming 8-Friday Releases)
//   - 50% Hot TV Shows (TMDB trending/tv/week)
//   - Honors https://randymillerportfolio.com/movies/blackball.json,
//     MIN_MOVIE_RUNTIME (40m), recent 10-slide no-dup window, English backdrops,
//     Movies-app streamer badges, and deep-links to movie.html?id=&type=
// =============================================================================

import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';

const TMDB_API_KEY                    = 'ca1f26ba6eb2ba4fb641257b39d3bea7';
const TMDB_IMG_BASE                   = 'https://image.tmdb.org/t/p/w1280';
const MOVIES_BLACKBALL                = 'https://randymillerportfolio.com/movies/blackball.json';
const MAX_STREAMERS                   = 3;

// Exact Movies-app hero pool constants (matches 5-22-26-2038-MOVIE-400/js/movies2.js)
const HERO_SLIDESHOW_POOL_SIZE        = 40;
const HERO_MOVIE_PROBABILITY          = 0.50; // 50% Movies / 50% TV Shows
const HERO_POOL1_MOVIE_PROPORTION     = 0.60; // 60% Current Theatrical Movies
const HERO_POOL2_UPCOMING_PROPORTION  = 0.40; // 40% Upcoming Releases (8 Fridays)
const HERO_UPCOMING_WINDOW_FRIDAYS    = 8;
const SUBHERO_UPCOMING_MIN_POPULARITY = 5.0;
const MIN_MOVIE_RUNTIME               = 40;
const RECENT_HISTORY_WINDOW           = 10;
const STROKE_COLOR_TV                 = 'rgba(255, 255, 255, 0.2)';

// Mirrors Movies app's approved streaming provider logo map
const PROVIDER_LOGO_MAP = {
  'Apple TV Plus':                   'img/s-apple-o.png',
  'Apple TV+':                       'img/s-apple-o.png',
  'Apple TV':                        'img/s-apple-o.png',
  'Disney Plus':                     'img/s-disney-o.png',
  'Disney+':                         'img/s-disney-o.png',
  'Max':                             'img/s-hbo-o.png',
  'HBO Max':                         'img/s-hbo-o.png',
  'HBO Max Amazon Channel':          'img/s-hbo-o.png',
  'Hulu':                            'img/s-hulu-o.png',
  'Netflix':                         'img/s-netflix-o.png',
  'Paramount Plus':                  'img/s-paramount-o.png',
  'Paramount+':                      'img/s-paramount-o.png',
  'Paramount+ with Showtime':        'img/s-paramount-o.png',
  'Paramount Plus Apple TV Channel': 'img/s-paramount-o.png',
  'Paramount Plus Premium':          'img/s-paramount-o.png',
  'Paramount Plus Essential':        'img/s-paramount-o.png',
  'Paramount Plus Basic with Ads':   'img/s-paramount-o.png',
  'Paramount+ Amazon Channel':       'img/s-paramount-o.png',
  'Paramount+ Roku Premium Channel': 'img/s-paramount-o.png',
  'Peacock Premium':                 'img/s-peacock-o.png',
  'Peacock':                         'img/s-peacock-o.png',
  'Amazon Prime Video':              'img/s-prime-o.png',
  'Prime Video':                     'img/s-prime-o.png',
  'Amazon Prime Video with Ads':     'img/s-prime-o.png',
  'Plex':                            'img/s-plex-o.png',
  'Tubi TV':                         'img/s-tubi-o.png',
  'Pluto TV':                        'img/s-pluto-o.png',
};

function filterProviders(flatrate) {
  const disneyPath = PROVIDER_LOGO_MAP['Disney Plus'];
  const huluPath   = PROVIDER_LOGO_MAP['Hulu'];
  const resolve    = (p) => PROVIDER_LOGO_MAP[p.provider_name];

  const hasDisney = flatrate.some((p) => resolve(p) === disneyPath);
  const hasHulu   = flatrate.some((p) => resolve(p) === huluPath);

  if (!hasHulu) return flatrate;
  if (hasDisney) {
    // Disney + Hulu together -> drop Hulu, keep Disney
    return flatrate.filter((p) => resolve(p) !== huluPath);
  }
  // Hulu alone (no Disney) -> swap Hulu for Disney
  return flatrate.map((p) => (resolve(p) === huluPath ? { provider_name: 'Disney Plus' } : p));
}

async function fetchFlatrateProviders(item) {
  const mediaType = item?.media_type === 'tv' ? 'tv' : 'movie';
  try {
    const res = await fetch(`https://api.themoviedb.org/3/${mediaType}/${item.id}/watch/providers?api_key=${TMDB_API_KEY}`);
    if (!res.ok) return [];
    const data = await res.json();
    const raw = Array.isArray(data?.results?.US?.flatrate) ? data.results.US.flatrate : [];
    const filtered = filterProviders(raw);
    const seen = new Set();
    const providers = [];
    for (const p of filtered) {
      const logoRel = PROVIDER_LOGO_MAP[p.provider_name];
      if (!logoRel || seen.has(logoRel)) continue;
      seen.add(logoRel);
      providers.push({ name: p.provider_name, logoRel });
      if (providers.length >= MAX_STREAMERS) break;
    }
    return providers;
  } catch (_) {
    return [];
  }
}

function formatLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getUpcomingFridayCutoffDate(numFridays) {
  const now = new Date();
  const localToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = localToday.getDay(); // 0=Sun..5=Fri..6=Sat
  let daysToNextFri = (5 - dayOfWeek + 7) % 7;
  if (daysToNextFri === 0) daysToNextFri = 7; // On Friday, start from next Friday
  const target = new Date(localToday);
  target.setDate(localToday.getDate() + daysToNextFri + (Math.max(1, numFridays) - 1) * 7 + 6);
  return formatLocalDate(target);
}

function buildDiscoverTopMoviesUrl(page = 1) {
  const now = new Date();
  const today = formatLocalDate(now);
  const past = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 120);
  const minPrimary = new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
  return (
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}` +
    `&region=US&with_release_type=2|3` +
    `&release_date.gte=${formatLocalDate(past)}&release_date.lte=${today}` +
    `&primary_release_date.gte=${formatLocalDate(minPrimary)}` +
    `&with_original_language=en|ko&without_genres=99&sort_by=popularity.desc&page=${page}`
  );
}

function buildUpcomingMoviesUrl(minReleaseStr, cutoffStr, page = 1) {
  return (
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}` +
    `&region=US&with_release_type=2|3` +
    `&release_date.gte=${minReleaseStr}&release_date.lte=${cutoffStr}` +
    `&sort_by=popularity.desc&page=${page}`
  );
}

async function fetchEnglishHeroBackdrop(item) {
  const mediaType = item?.media_type === 'tv' ? 'tv' : 'movie';
  try {
    const res = await fetch(`https://api.themoviedb.org/3/${mediaType}/${item.id}/images?api_key=${TMDB_API_KEY}`);
    if (res.ok) {
      const data = await res.json();
      const backdrops = Array.isArray(data?.backdrops) ? data.backdrops : [];
      // Match Movies app preference: English-titled horizontal backdrop first, then default backdrop
      const enLogo = backdrops.find((b) => b.iso_639_1 === 'en' && b.file_path);
      if (enLogo?.file_path) {
        return `${TMDB_IMG_BASE}${enLogo.file_path}`;
      }
    }
  } catch (_) {}
  return item?.backdrop_path ? `${TMDB_IMG_BASE}${item.backdrop_path}` : '';
}

export function initMovieHeroModule(config = {}) {
  const {
    enabled = true,
    moviesAppUrl = 'https://randymillerportfolio.com/movies/',
    cycleIntervalMs = 45000,
    titleAnimEnabled = true,
    titleAnimDurationMs = 950,
    moduleEl = document.getElementById('msdModuleMovie'),
    imgEl = document.getElementById('msdMovieImg'),
    titleEl = document.getElementById('msdMovieTitle'),
    streamersEl = document.getElementById('msdMovieStreamers')
  } = config;

  if (!enabled || !moduleEl || !imgEl) return;

  const movieCellEl = document.getElementById('msdCellMovie');
  const movieTimerDotEl = document.getElementById('msdMovieTimerDot');
  const movieTimerDot = movieTimerDotEl
    ? createSubjectFacingTimerDot({ dotEl: movieTimerDotEl, ctrlCellEl: movieCellEl, subjectCellEl: movieCellEl })
    : null;

  const moviesBase = moviesAppUrl.endsWith('/') ? moviesAppUrl : `${moviesAppUrl}/`;

  function renderMovieStreamers(providers) {
    if (!streamersEl) return;
    streamersEl.innerHTML = '';
    streamersEl.style.removeProperty('--msd-movie-streamer-stroke-color');

    if (providers.length > 0) {
      providers.slice(0, MAX_STREAMERS).forEach((provider) => {
        const box = document.createElement('div');
        box.className = 'msd-movie-streamer-box';
        box.title = provider.name;
        const logo = document.createElement('img');
        logo.src = `${moviesBase}${provider.logoRel}`;
        logo.alt = provider.name;
        logo.draggable = false;
        logo.onerror = () => box.remove();
        box.appendChild(logo);
        streamersEl.appendChild(box);
      });
    } else {
      const box = document.createElement('div');
      box.className = 'msd-movie-streamer-box is-not-streaming';
      box.setAttribute('aria-label', 'Not currently streaming');
      box.title = 'Not currently streaming';

      const slash = document.createElement('span');
      slash.className = 'msd-movie-not-streaming-slash';
      slash.setAttribute('aria-hidden', 'true');
      box.appendChild(slash);

      streamersEl.appendChild(box);
    }

    streamersEl.classList.add('is-loaded');
  }

  let topMovies = [];
  let upcomingMovies = [];
  let topTVShows = [];
  let currentItem = null;
  let recentSlideKeys = [];
  let hasShownInitial = false;
  let isTransitioning = false;

  // Clicking the MOVIES cell deep-links directly to the currently displayed movie/TV details page
  moduleEl.title = 'Open details in Movies App';
  moduleEl.addEventListener('click', () => {
    const base = moviesAppUrl.endsWith('/') ? moviesAppUrl : `${moviesAppUrl}/`;
    if (currentItem && currentItem.id) {
      const mediaType = currentItem.media_type === 'tv' ? 'tv' : 'movie';
      window.location.href = `${base}movie.html?id=${encodeURIComponent(currentItem.id)}&type=${encodeURIComponent(mediaType)}`;
    } else {
      window.location.href = base;
    }
  });

  async function fetchMoviesBlackballIds() {
    const ids = new Set();
    try {
      const res = await fetch(`${MOVIES_BLACKBALL}?_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return ids;
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data?.items || data?.blackball || []);
      list.forEach((entry) => {
        if (typeof entry === 'number' || typeof entry === 'string') {
          ids.add(String(entry));
        } else if (entry && entry.id != null) {
          ids.add(String(entry.id));
        }
      });
    } catch (_) {}
    return ids;
  }

  async function loadHeroPools() {
    const blackballedIds = await fetchMoviesBlackballIds();

    // Upcoming releases date window (same logic as Movies app: start tomorrow if Friday, else today, through 8 Fridays)
    const now = new Date();
    const localToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const minDate = new Date(localToday);
    if (localToday.getDay() === 5) {
      minDate.setDate(minDate.getDate() + 1);
    }
    const minReleaseStr = formatLocalDate(minDate);
    const cutoffStr = getUpcomingFridayCutoffDate(HERO_UPCOMING_WINDOW_FRIDAYS);

    const safeJson = (p) => p.then((r) => (r.ok ? r.json() : { results: [] })).catch(() => ({ results: [] }));

    try {
      const [top1, top2, up1, up2, up3, up4, tvData] = await Promise.all([
        safeJson(fetch(buildDiscoverTopMoviesUrl(1))),
        safeJson(fetch(buildDiscoverTopMoviesUrl(2))),
        safeJson(fetch(buildUpcomingMoviesUrl(minReleaseStr, cutoffStr, 1))),
        safeJson(fetch(buildUpcomingMoviesUrl(minReleaseStr, cutoffStr, 2))),
        safeJson(fetch(buildUpcomingMoviesUrl(minReleaseStr, cutoffStr, 3))),
        safeJson(fetch(buildUpcomingMoviesUrl(minReleaseStr, cutoffStr, 4))),
        safeJson(fetch(`https://api.themoviedb.org/3/trending/tv/week?api_key=${TMDB_API_KEY}`))
      ]);

      // Pool 1: Current Top Theatrical Movies
      const seenTop = new Set();
      topMovies = [...(top1.results || []), ...(top2.results || [])]
        .filter((m) => {
          if (!m || !m.id || !m.backdrop_path || !m.title) return false;
          if (blackballedIds.has(String(m.id))) return false;
          if (seenTop.has(m.id)) return false;
          seenTop.add(m.id);
          return true;
        })
        .map((m) => ({ ...m, media_type: 'movie' }))
        .slice(0, HERO_SLIDESHOW_POOL_SIZE);

      // Pool 2: Upcoming Theatrical Movies (8 Fridays, popularity >= 5.0, English, no docs)
      const seenUp = new Set();
      upcomingMovies = [...(up1.results || []), ...(up2.results || []), ...(up3.results || []), ...(up4.results || [])]
        .filter((m) => {
          if (!m || !m.id || !m.backdrop_path || !m.title) return false;
          if (blackballedIds.has(String(m.id))) return false;
          if (!m.release_date || m.release_date < minReleaseStr || m.release_date > cutoffStr) return false;
          if ((m.popularity || 0) < SUBHERO_UPCOMING_MIN_POPULARITY) return false;
          if (Array.isArray(m.genre_ids) && m.genre_ids.includes(99)) return false;
          if (m.original_language !== 'en') return false;
          if (seenUp.has(m.id)) return false;
          seenUp.add(m.id);
          return true;
        })
        .sort((a, b) => {
          const dateDiff = (a.release_date || '').localeCompare(b.release_date || '');
          return dateDiff !== 0 ? dateDiff : (b.popularity || 0) - (a.popularity || 0);
        })
        .map((m) => ({ ...m, media_type: 'movie', isUpcoming: true }))
        .slice(0, HERO_SLIDESHOW_POOL_SIZE);

      // Pool 3: Hot TV Shows (trending/tv/week)
      const seenTv = new Set();
      topTVShows = (tvData.results || [])
        .filter((t) => {
          if (!t || !t.id || !t.backdrop_path || !t.poster_path || !(t.name || t.title)) return false;
          if (blackballedIds.has(String(t.id))) return false;
          if (seenTv.has(t.id)) return false;
          seenTv.add(t.id);
          return true;
        })
        .map((t) => ({ ...t, media_type: 'tv' }))
        .slice(0, HERO_SLIDESHOW_POOL_SIZE);
    } catch (err) {
      console.warn('🎬 MSD Movie/TV Hero pool fetch failed:', err);
    }

    if (topMovies.length === 0 && upcomingMovies.length === 0 && topTVShows.length === 0) {
      try {
        const res = await fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_API_KEY}`);
        if (res.ok) {
          const data = await res.json();
          topMovies = (data?.results || [])
            .filter((m) => m && m.id && m.backdrop_path && m.title && !blackballedIds.has(String(m.id)))
            .map((m) => ({ ...m, media_type: 'movie' }));
        }
      } catch (_) {}
    }
  }

  function normalizeMovieTitleKey(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/^disney's\s+/i, '')
      .replace(/^marvel studios'\s+/i, '')
      .replace(/[^a-z0-9]+/g, '');
  }

  function isCurrentAmc20Movie(item) {
    if (!item || item.media_type === 'tv') return false;
    const amc = typeof window !== 'undefined' ? window.__msdAmc20CurrentMovie : null;
    if (!amc) return false;
    if (amc.tmdbId && item.id != null && String(item.id) === String(amc.tmdbId)) return true;
    const itemNorm = normalizeMovieTitleKey(item.title || item.name);
    if (amc.normTitle && itemNorm && itemNorm === amc.normTitle) return true;
    return false;
  }

  function filterFreshPool(arr, type) {
    const allowed = type === 'movie' ? arr.filter((c) => !isCurrentAmc20Movie(c)) : arr;
    const fresh = allowed.filter((c) => !recentSlideKeys.includes(`${type}_${c.id}`));
    return fresh.length > 0 ? fresh : allowed;
  }

  async function pickNextHeroItem() {
    const hasMovies =
      topMovies.some((m) => !isCurrentAmc20Movie(m)) ||
      upcomingMovies.some((m) => !isCurrentAmc20Movie(m));
    const hasTV = topTVShows.length > 0;
    if (!hasMovies && !hasTV) return null;

    for (let attempt = 0; attempt < 15; attempt++) {
      let isMovie = Math.random() < HERO_MOVIE_PROBABILITY;
      if (isMovie && !hasMovies) isMovie = false;
      if (!isMovie && !hasTV) isMovie = true;

      if (isMovie) {
        const freshPool1 = filterFreshPool(topMovies, 'movie');
        const freshPool2 = filterFreshPool(upcomingMovies, 'movie');
        const totalRatio = (HERO_POOL1_MOVIE_PROPORTION + HERO_POOL2_UPCOMING_PROPORTION) || 1.0;
        const threshold = HERO_POOL1_MOVIE_PROPORTION / totalRatio;
        const chosenPool = Math.random() < threshold
          ? (freshPool1.length > 0 ? freshPool1 : freshPool2)
          : (freshPool2.length > 0 ? freshPool2 : freshPool1);

        if (chosenPool.length === 0) continue;
        const candidate = chosenPool[Math.floor(Math.random() * chosenPool.length)];
        if (isCurrentAmc20Movie(candidate)) continue;

        // Honor Movies app's MIN_MOVIE_RUNTIME filter (skip shorts <= 40m)
        try {
          const res = await fetch(`https://api.themoviedb.org/3/movie/${candidate.id}?api_key=${TMDB_API_KEY}`);
          if (res.ok) {
            const d = await res.json();
            if (d.runtime > 0 && d.runtime <= MIN_MOVIE_RUNTIME) {
              continue;
            }
          }
        } catch (_) {}

        if (isCurrentAmc20Movie(candidate)) continue;
        return candidate;
      } else {
        const freshTV = filterFreshPool(topTVShows, 'tv');
        if (freshTV.length === 0) continue;
        return freshTV[Math.floor(Math.random() * freshTV.length)];
      }
    }

    return (
      topMovies.find((m) => !isCurrentAmc20Movie(m)) ||
      upcomingMovies.find((m) => !isCurrentAmc20Movie(m)) ||
      topTVShows[0] ||
      null
    );
  }

  async function showNextHeroMovie() {
    if (isTransitioning) return;
    isTransitioning = true;
    try {
      const item = await pickNextHeroItem();
      if (!item) return;

      const itemTitle = item.title || item.name || 'MOVIES';
      const mediaType = item.media_type === 'tv' ? 'tv' : 'movie';

      const [backdropUrl, providers] = await Promise.all([
        fetchEnglishHeroBackdrop(item),
        streamersEl ? fetchFlatrateProviders(item) : Promise.resolve([])
      ]);
      if (!backdropUrl) return;

      // Preload before swapping so fade is completely smooth
      const ok = await new Promise((resolve) => {
        const pre = new Image();
        pre.onload = () => resolve(true);
        pre.onerror = () => resolve(false);
        pre.src = backdropUrl;
      });
      if (!ok) return;

      currentItem = item;
      const slideKey = `${mediaType}_${item.id}`;
      recentSlideKeys = recentSlideKeys.filter((k) => k !== slideKey);
      recentSlideKeys.push(slideKey);
      if (recentSlideKeys.length > RECENT_HISTORY_WINDOW) {
        recentSlideKeys = recentSlideKeys.slice(-RECENT_HISTORY_WINDOW);
      }
      moduleEl.title = `Open "${itemTitle}" in Movies App`;

      if (!hasShownInitial) {
        if (titleEl) {
          if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
            window.msdFitCellTitle(titleEl, { maxLines: 3, rawText: itemTitle });
          } else {
            titleEl.textContent = itemTitle;
          }
        }
        renderMovieStreamers(providers, mediaType);
        imgEl.src = backdropUrl;
        imgEl.alt = itemTitle;
        void imgEl.offsetWidth;
        requestAnimationFrame(() => {
          imgEl.classList.add('is-loaded');
        });
        hasShownInitial = true;
      } else {
        const cross = document.createElement('img');
        cross.className = 'msd-movie-img msd-movie-cross-img';
        cross.alt = itemTitle;
        cross.src = backdropUrl;
        cross.style.opacity = '0';
        moduleEl.appendChild(cross);

        const backdropAnim = cross.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: Math.max(850, titleAnimDurationMs), easing: 'ease-in-out', fill: 'forwards' }
        );

        let titleTransitionPromise = Promise.resolve();
        if (titleAnimEnabled && titleEl && titleEl.parentElement) {
          const wrapEl = titleEl.parentElement;
          wrapEl.querySelectorAll('.msd-movie-title-incoming').forEach((n) => n.remove());

          const cs = getComputedStyle(titleEl);
          const baseKerning = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
          const baseOpacity = parseFloat(cs.opacity) || 0.55;
          const stageMs = Math.max(260, Math.round(titleAnimDurationMs * 0.58));
          const overlapDelay = Math.round(stageMs * 0.56);

          // Incoming title clone overlaps while condensed (kerning 0, scaleX 0.80) then spreads out
          const incomingEl = document.createElement('div');
          incomingEl.className = 'msd-cell-title msd-movie-title-incoming';
          incomingEl.textContent = itemTitle;
          incomingEl.style.opacity = '0';
          wrapEl.appendChild(incomingEl);
          if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
            window.msdFitCellTitle(incomingEl, { maxLines: 3, rawText: itemTitle });
          }
          const targetCs = getComputedStyle(incomingEl);
          const targetKerning = targetCs.letterSpacing === 'normal' ? '0px' : targetCs.letterSpacing;
          const targetScale = 'scaleX(1)';

          // Stage 1: outgoing title kerning -> 0, condensing 100% -> 80%, fades toward end
          const outAnim = titleEl.animate(
            [
              { letterSpacing: baseKerning, transform: 'scaleX(1)',    opacity: baseOpacity,        offset: 0 },
              { letterSpacing: '0px',       transform: 'scaleX(0.84)', opacity: baseOpacity * 0.82, offset: 0.55 },
              { letterSpacing: '0px',       transform: 'scaleX(0.80)', opacity: 0,                  offset: 1 }
            ],
            { duration: stageMs, easing: 'ease-in-out', fill: 'forwards' }
          );

          // Stage 2 (overlapping): incoming title fades in condensed, then spreads condensing & kerning back
          const inAnim = incomingEl.animate(
            [
              { letterSpacing: '0px',         transform: 'scaleX(0.80)', opacity: 0,                  offset: 0 },
              { letterSpacing: '0px',         transform: 'scaleX(0.84)', opacity: baseOpacity * 0.9,  offset: 0.42 },
              { letterSpacing: targetKerning, transform: targetScale,    opacity: baseOpacity,        offset: 1 }
            ],
            { duration: stageMs, delay: overlapDelay, easing: 'ease-in-out', fill: 'forwards' }
          );

          // Streamers fade out during Stage 1, swap, then fade back in during Stage 2
          let streamerPromise = Promise.resolve();
          if (streamersEl) {
            const fadeOutMs = Math.max(180, Math.round(stageMs * 0.65));
            const sOut = streamersEl.animate(
              [{ opacity: 1 }, { opacity: 0 }],
              { duration: fadeOutMs, easing: 'ease-in-out', fill: 'forwards' }
            );
            streamerPromise = sOut.finished
              .catch(() => {})
              .then(() => {
                renderMovieStreamers(providers, mediaType);
                const sIn = streamersEl.animate(
                  [{ opacity: 0 }, { opacity: 1 }],
                  { duration: Math.max(220, Math.round(stageMs * 0.75)), easing: 'ease-in-out', fill: 'forwards' }
                );
                return sIn.finished
                  .catch(() => {})
                  .then(() => {
                    sOut.cancel();
                    sIn.cancel();
                  });
              });
          } else {
            renderMovieStreamers(providers, mediaType);
          }

          titleTransitionPromise = Promise.all([
            outAnim.finished.catch(() => {}),
            inAnim.finished.catch(() => {}),
            streamerPromise
          ]).then(() => {
            // Cancel fill:forwards animations BEFORE fitting so titleEl measures at true resting width/kerning!
            outAnim.cancel();
            inAnim.cancel();
            incomingEl.remove();
            if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
              window.msdFitCellTitle(titleEl, { maxLines: 3, rawText: itemTitle });
            } else {
              titleEl.textContent = itemTitle;
            }
          });
        } else {
          if (titleEl) {
            if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
              window.msdFitCellTitle(titleEl, { maxLines: 3, rawText: itemTitle });
            } else {
              titleEl.textContent = itemTitle;
            }
          }
          renderMovieStreamers(providers, mediaType);
        }

        await Promise.all([
          backdropAnim.finished.catch(() => {}),
          titleTransitionPromise
        ]);
        imgEl.src = backdropUrl;
        imgEl.alt = itemTitle;
        cross.remove();
      }
      console.log(`🎬 MSD Hero (${mediaType.toUpperCase()}): ${itemTitle}`);
    } finally {
      isTransitioning = false;
      if (currentItem && isCurrentAmc20Movie(currentItem)) {
        // AMC 20 resolved to the same movie during this transition — immediately pass to the next one
        queueMicrotask(() => showNextHeroMovie());
      }
    }
  }

  // If AMC 20 loads or updates and matches the currently displayed Movie Hero item, immediately pass to the next one
  if (typeof window !== 'undefined') {
    window.addEventListener('msd:amc20-change', () => {
      if (!isTransitioning && currentItem && isCurrentAmc20Movie(currentItem)) {
        showNextHeroMovie();
      }
    });
  }

  (async () => {
    await loadHeroPools();
    await showNextHeroMovie();
    if (cycleIntervalMs > 0) {
      movieTimerDot?.start(cycleIntervalMs);
      setInterval(() => {
        if (!document.hidden) {
          showNextHeroMovie();
          movieTimerDot?.start(cycleIntervalMs);
        }
      }, cycleIntervalMs);
    }
  })();
}
