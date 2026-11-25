// =============================================================================
// 🎬 MOVIE-HERO.JS - Horizontal Hero Movie Cell for MSD
// Mirrors the Movies app's TMDB horizontal hero selection (honoring Movies'
// blackball.json), displays the 16:9 backdrop edge-to-edge in a normal 1x1
// cell with the movie title underneath (no year), and opens Movies in same tab.
// =============================================================================

const TMDB_API_KEY       = 'ca1f26ba6eb2ba4fb641257b39d3bea7';
const TMDB_IMG_BASE      = 'https://image.tmdb.org/t/p/w1280';
const MOVIES_BLACKBALL   = 'https://randymillerportfolio.com/movies/blackball.json';
const MAX_STREAMERS      = 3;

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

async function fetchMovieFlatrateProviders(movie) {
  try {
    const res = await fetch(`https://api.themoviedb.org/3/movie/${movie.id}/watch/providers?api_key=${TMDB_API_KEY}`);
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

function buildDiscoverHeroUrl(page = 1) {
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

async function fetchEnglishHeroBackdrop(movie) {
  try {
    const res = await fetch(`https://api.themoviedb.org/3/movie/${movie.id}/images?api_key=${TMDB_API_KEY}`);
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
  return movie.backdrop_path ? `${TMDB_IMG_BASE}${movie.backdrop_path}` : '';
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

  const moviesBase = moviesAppUrl.endsWith('/') ? moviesAppUrl : `${moviesAppUrl}/`;

  function renderMovieStreamers(providers) {
    if (!streamersEl) return;
    streamersEl.innerHTML = '';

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

      const tvIcon = document.createElement('img');
      tvIcon.className = 'msd-movie-not-streaming-icon';
      tvIcon.src = `${moviesBase}img/no-streaming.png`;
      tvIcon.alt = 'Not streaming';
      tvIcon.draggable = false;
      box.appendChild(tvIcon);

      const slash = document.createElement('span');
      slash.className = 'msd-movie-not-streaming-slash';
      slash.setAttribute('aria-hidden', 'true');
      box.appendChild(slash);

      streamersEl.appendChild(box);
    }

    streamersEl.classList.add('is-loaded');
  }

  let heroMovies = [];
  let currentMovie = null;
  let lastMovieId = null;
  let hasShownInitial = false;
  let isTransitioning = false;

  // Clicking the MOVIES cell deep-links directly to the currently displayed movie's details page
  moduleEl.title = 'Open movie details in Movies App';
  moduleEl.addEventListener('click', () => {
    const base = moviesAppUrl.endsWith('/') ? moviesAppUrl : `${moviesAppUrl}/`;
    if (currentMovie && currentMovie.id) {
      const mediaType = currentMovie.media_type || 'movie';
      window.location.href = `${base}movie.html?id=${encodeURIComponent(currentMovie.id)}&type=${encodeURIComponent(mediaType)}`;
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

  async function loadHeroPool() {
    const blackballedIds = await fetchMoviesBlackballIds();
    try {
      const [r1, r2] = await Promise.all([
        fetch(buildDiscoverHeroUrl(1)).then((r) => (r.ok ? r.json() : { results: [] })),
        fetch(buildDiscoverHeroUrl(2)).then((r) => (r.ok ? r.json() : { results: [] }))
      ]);
      const combined = [...(r1.results || []), ...(r2.results || [])];
      const seen = new Set();
      heroMovies = combined.filter((m) => {
        if (!m || !m.id || !m.backdrop_path || !m.title) return false;
        if (blackballedIds.has(String(m.id))) return false;
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
    } catch (err) {
      console.warn('🎬 MSD Movie Hero discover fetch failed:', err);
    }

    if (heroMovies.length === 0) {
      try {
        const res = await fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_API_KEY}`);
        if (res.ok) {
          const data = await res.json();
          heroMovies = (data?.results || []).filter(
            (m) => m && m.id && m.backdrop_path && m.title && !blackballedIds.has(String(m.id))
          );
        }
      } catch (_) {}
    }
  }

  async function showNextHeroMovie() {
    if (isTransitioning || heroMovies.length === 0) return;
    isTransitioning = true;
    try {
      const candidates = heroMovies.length > 1
        ? heroMovies.filter((m) => m.id !== lastMovieId)
        : heroMovies;
      const movie = candidates[Math.floor(Math.random() * candidates.length)];
      if (!movie) return;

      const [backdropUrl, providers] = await Promise.all([
        fetchEnglishHeroBackdrop(movie),
        fetchMovieFlatrateProviders(movie)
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

      currentMovie = movie;
      lastMovieId = movie.id;
      moduleEl.title = `Open "${movie.title}" in Movies App`;

      if (!hasShownInitial) {
        if (titleEl) {
          titleEl.textContent = movie.title;
        }
        renderMovieStreamers(providers);
        imgEl.src = backdropUrl;
        imgEl.alt = movie.title;
        void imgEl.offsetWidth;
        requestAnimationFrame(() => {
          imgEl.classList.add('is-loaded');
        });
        hasShownInitial = true;
      } else {
        const cross = document.createElement('img');
        cross.className = 'msd-movie-img msd-movie-cross-img';
        cross.alt = movie.title;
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
          incomingEl.textContent = movie.title;
          incomingEl.style.opacity = '0';
          wrapEl.appendChild(incomingEl);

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
              { letterSpacing: '0px',       transform: 'scaleX(0.80)', opacity: 0,                  offset: 0 },
              { letterSpacing: '0px',       transform: 'scaleX(0.84)', opacity: baseOpacity * 0.9,  offset: 0.42 },
              { letterSpacing: baseKerning, transform: 'scaleX(1)',    opacity: baseOpacity,        offset: 1 }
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
                renderMovieStreamers(providers);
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
            renderMovieStreamers(providers);
          }

          titleTransitionPromise = Promise.all([
            outAnim.finished.catch(() => {}),
            inAnim.finished.catch(() => {}),
            streamerPromise
          ]).then(() => {
            titleEl.textContent = movie.title;
            outAnim.cancel();
            inAnim.cancel();
            incomingEl.remove();
          });
        } else {
          if (titleEl) {
            titleEl.textContent = movie.title;
          }
          renderMovieStreamers(providers);
        }

        await Promise.all([
          backdropAnim.finished.catch(() => {}),
          titleTransitionPromise
        ]);
        imgEl.src = backdropUrl;
        imgEl.alt = movie.title;
        cross.remove();
      }
      console.log(`🎬 MSD Movie Hero: ${movie.title}`);
    } finally {
      isTransitioning = false;
    }
  }

  (async () => {
    await loadHeroPool();
    await showNextHeroMovie();
    if (cycleIntervalMs > 0) {
      setInterval(() => {
        if (!document.hidden) showNextHeroMovie();
      }, cycleIntervalMs);
    }
  })();
}
