// =============================================================================
// 🎬 MOVIE-HERO.JS - Horizontal Hero Movie Cell for MSD
// Mirrors the Movies app's TMDB horizontal hero selection (honoring Movies'
// blackball.json), displays the 16:9 backdrop edge-to-edge in a normal 1x1
// cell with the movie title underneath (no year), and opens Movies in same tab.
// =============================================================================

const TMDB_API_KEY       = 'ca1f26ba6eb2ba4fb641257b39d3bea7';
const TMDB_IMG_BASE      = 'https://image.tmdb.org/t/p/w1280';
const MOVIES_BLACKBALL   = 'https://randymillerportfolio.com/movies/blackball.json';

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
    moduleEl = document.getElementById('msdModuleMovie'),
    imgEl = document.getElementById('msdMovieImg'),
    titleEl = document.getElementById('msdMovieTitle')
  } = config;

  if (!enabled || !moduleEl || !imgEl) return;

  let heroMovies = [];
  let lastMovieId = null;
  let hasShownInitial = false;
  let isTransitioning = false;

  // Clicking the MOVIES cell goes directly to your Movies app in the same tab
  moduleEl.title = 'Open Movies App';
  moduleEl.addEventListener('click', () => {
    window.location.href = moviesAppUrl;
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

      const backdropUrl = await fetchEnglishHeroBackdrop(movie);
      if (!backdropUrl) return;

      // Preload before swapping so fade is completely smooth
      const ok = await new Promise((resolve) => {
        const pre = new Image();
        pre.onload = () => resolve(true);
        pre.onerror = () => resolve(false);
        pre.src = backdropUrl;
      });
      if (!ok) return;

      lastMovieId = movie.id;

      // Movie title only (no year), using local cell-title style
      if (titleEl) {
        titleEl.textContent = movie.title;
      }

      if (!hasShownInitial) {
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

        const anim = cross.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 850, easing: 'ease-in-out', fill: 'forwards' }
        );
        try {
          await anim.finished;
        } catch (_) {}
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
