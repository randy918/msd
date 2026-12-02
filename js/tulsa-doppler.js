// =============================================================================
// 📡 TULSA-DOPPLER.JS - Live Tulsa NEXRAD Doppler Radar Cell (4 Modes)
// Modes: close-still, close-loop, faraway-still, faraway-loop
//   - Click cell (image): cycles STILL <-> LOOP
//   - Click title area:   cycles CLOSE <-> FAR
// Uses official NOAA NWS RIDGE standard radar feeds (KINX Tulsa & SOUTHPLAINS)
// =============================================================================

const DOPPLER_FEEDS = {
  close: {
    still: 'https://radar.weather.gov/ridge/standard/KINX_0.gif',
    loop:  'https://radar.weather.gov/ridge/standard/KINX_loop.gif'
  },
  far: {
    still: 'https://radar.weather.gov/ridge/standard/SOUTHPLAINS_0.gif',
    loop:  'https://radar.weather.gov/ridge/standard/SOUTHPLAINS_loop.gif'
  }
};

const STORAGE_KEY_RANGE = 'msd_doppler_range_v1'; // 'close' | 'far'
const STORAGE_KEY_PLAY  = 'msd_doppler_play_v1';  // 'still' | 'loop'

export function initTulsaDopplerModule({
  enabled = true,
  defaultRange = 'close',
  defaultPlay = 'still',
  refreshIntervalMs = 5 * 60 * 1000
} = {}) {
  const cellEl   = document.getElementById('msdCellDoppler');
  const moduleEl = document.getElementById('msdModuleDoppler');
  const imgEl    = document.getElementById('msdDopplerImg');
  const titleEl  = document.getElementById('msdDopplerTitle');

  if (!cellEl || !moduleEl || !imgEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  let rangeMode = defaultRange === 'far' ? 'far' : 'close';
  let playMode  = defaultPlay === 'still' ? 'still' : 'loop';

  try {
    const savedRange = localStorage.getItem(STORAGE_KEY_RANGE);
    const savedPlay  = localStorage.getItem(STORAGE_KEY_PLAY);
    if (savedRange === 'close' || savedRange === 'far') rangeMode = savedRange;
    if (savedPlay === 'still' || savedPlay === 'loop') playMode = savedPlay;
  } catch (_) {}

  const updateTitle = () => {
    if (!titleEl) return;
    const rangeWord = rangeMode === 'close' ? 'CLOSE' : 'FAR';
    const playWord  = playMode === 'loop' ? 'LOOP' : 'STILL';
    titleEl.textContent = `${rangeWord} · ${playWord}`;
    titleEl.style.cursor = 'pointer';
    titleEl.title = `Click title to switch Close / Far (currently ${rangeWord} ${playWord})`;
  };

  const loadRadarImage = () => {
    const baseUrl = DOPPLER_FEEDS[rangeMode][playMode];
    moduleEl.dataset.range = rangeMode;
    moduleEl.dataset.play  = playMode;
    moduleEl.title = `Tulsa Doppler (${rangeMode === 'close' ? 'Close' : 'Far'} · ${playMode === 'loop' ? 'Loop' : 'Still'}) — Click image to toggle Still / Loop`;
    updateTitle();

    imgEl.classList.remove('is-loaded');
    const nextUrl = `${baseUrl}?_t=${Date.now()}`;
    const probe = new Image();
    probe.onload = () => {
      imgEl.src = nextUrl;
      requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
    };
    probe.onerror = () => {
      // Fall back to direct src assignment if probe fails
      imgEl.src = nextUrl;
      requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
    };
    probe.src = nextUrl;
  };

  // Click cell image -> toggle STILL <-> LOOP
  moduleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    playMode = playMode === 'loop' ? 'still' : 'loop';
    try { localStorage.setItem(STORAGE_KEY_PLAY, playMode); } catch (_) {}
    loadRadarImage();
  });

  // Click title area -> toggle CLOSE <-> FAR
  if (titleEl) {
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      rangeMode = rangeMode === 'close' ? 'far' : 'close';
      try { localStorage.setItem(STORAGE_KEY_RANGE, rangeMode); } catch (_) {}
      loadRadarImage();
    });
  }

  loadRadarImage();

  if (refreshIntervalMs > 0) {
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadRadarImage();
      }
    }, refreshIntervalMs);
  }

  return { refresh: loadRadarImage };
}
