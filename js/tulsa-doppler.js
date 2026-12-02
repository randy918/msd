// =============================================================================
// 📡 TULSA-DOPPLER.JS - Weather 4.0 Curated Tulsa Doppler Radar Cell (4 Modes)
// Mirrors Weather 4.0's exact visual curation:
//   - 2x2 stitched CartoDB Dark Matter base map centered on Tulsa (36.10336, -95.92734)
//   - Live RainViewer 12-frame (512px, color scheme 1) radar tiles with 1.2px softening blur
//   - Exact Weather 4.0 Oklahoma state vector outline + crisp white Tulsa center dot
// Modes: close-still (default), close-loop, far-still, far-loop
//   - Click cell (map): cycles STILL <-> LOOP (no default looping!)
//   - Click title area: cycles CLOSE <-> FAR
// =============================================================================

const TULSA_LAT          = 36.10336;
const TULSA_LON          = -95.92734;
const RAINVIEWER_API_URL = 'https://api.rainviewer.com/public/weather-maps.json';
const RADAR_TILE_SIZE    = 512;
const RADAR_COLOR_SCHEME = 1;
const RADAR_FRAME_COUNT  = 12;
const RADAR_FRAME_MS     = 500;
const RADAR_END_PAUSE_MS = 1500;
const TILE_ZOOM_SCALE    = 2 / 1.5; // Exact Weather 4.0 Oo = 2 / Do (Do = 1.5)

const STORAGE_KEY_RANGE  = 'msd_doppler_range_v1'; // 'close' | 'far'
const STORAGE_KEY_PLAY   = 'msd_doppler_play_v1';  // 'still' | 'loop'

// Exact Oklahoma state outline polygon from Weather 4.0
const OKLAHOMA_POLYGON = [
  [-100.0004,34.7464],[-100.0004,36.4997],[-103.0024,36.5004],[-103.0022,37.0001],[-102.0422,36.9931],
  [-100.1157,37.0022],[-94.6181,36.9981],[-94.6179,36.4994],[-94.4312,35.3943],[-94.4859,33.6379],
  [-94.4907,33.6256],[-94.5284,33.616],[-94.661,33.6603],[-94.7351,33.6913],[-94.7606,33.7271],
  [-94.8225,33.7327],[-94.8693,33.7459],[-95.0395,33.8606],[-95.0673,33.9174],[-95.2194,33.9616],
  [-95.2311,33.9604],[-95.2529,33.9336],[-95.2482,33.9123],[-95.2555,33.892],[-95.2876,33.8736],
  [-95.4078,33.8663],[-95.5443,33.8801],[-95.5521,33.8884],[-95.5491,33.9079],[-95.5594,33.9302],
  [-95.5997,33.9342],[-95.7572,33.8673],[-95.7636,33.848],[-95.8247,33.8377],[-95.9499,33.8575],
  [-96.0975,33.8475],[-96.1481,33.8378],[-96.1701,33.7692],[-96.1817,33.7585],[-96.2205,33.7474],
  [-96.3047,33.7459],[-96.3696,33.7168],[-96.4234,33.7764],[-96.448,33.781],[-96.5003,33.7726],
  [-96.6129,33.8339],[-96.6158,33.8534],[-96.6115,33.8753],[-96.6154,33.8811],[-96.6586,33.9001],
  [-96.6723,33.8996],[-96.6786,33.8928],[-96.6946,33.85],[-96.7124,33.8316],[-96.7616,33.8244],
  [-96.8561,33.8475],[-96.883,33.868],[-96.8957,33.8964],[-96.8994,33.9337],[-96.9074,33.95],
  [-96.9221,33.9596],[-96.9729,33.9357],[-96.9856,33.8865],[-97.048,33.8179],[-97.0924,33.7332],
  [-97.1072,33.7211],[-97.1211,33.7172],[-97.1513,33.7226],[-97.1722,33.7375],[-97.2048,33.7999],
  [-97.205,33.8189],[-97.1997,33.8273],[-97.1716,33.8353],[-97.1666,33.8473],[-97.1808,33.8952],
  [-97.2109,33.9161],[-97.2265,33.9146],[-97.3108,33.8725],[-97.3729,33.8195],[-97.4265,33.8194],
  [-97.4531,33.8285],[-97.4629,33.8418],[-97.4515,33.8709],[-97.451,33.8914],[-97.4581,33.9016],
  [-97.4865,33.917],[-97.501,33.9196],[-97.555,33.8973],[-97.5874,33.9025],[-97.5971,33.9179],
  [-97.5896,33.9536],[-97.6091,33.9681],[-97.6562,33.9895],[-97.6718,33.9914],[-97.6931,33.9837],
  [-97.7337,33.9364],[-97.7853,33.8907],[-97.8343,33.8577],[-97.8774,33.8502],[-97.9667,33.8819],
  [-97.9779,33.8899],[-97.9534,33.9364],[-97.9457,33.9898],[-97.9835,34.0016],[-98.0411,33.9935],
  [-98.0853,34.0033],[-98.1691,34.1142],[-98.2939,34.133],[-98.3254,34.151],[-98.364,34.1571],
  [-98.3832,34.1478],[-98.4005,34.1218],[-98.4751,34.0643],[-98.5042,34.0724],[-98.5537,34.1337],
  [-98.5998,34.1606],[-98.6523,34.161],[-98.7002,34.136],[-98.7656,34.1364],[-98.8584,34.1527],
  [-98.9667,34.2012],[-99.0603,34.2048],[-99.1192,34.2017],[-99.1909,34.2153],[-99.2116,34.2922],
  [-99.2114,34.3379],[-99.2613,34.4035],[-99.3567,34.4421],[-99.3986,34.3758],[-99.4072,34.3726],
  [-99.4408,34.3741],[-99.4535,34.3888],[-99.5154,34.4143],[-99.5744,34.4183],[-99.6168,34.3754],
  [-99.6639,34.3737],[-99.695,34.3783],[-99.7672,34.4305],[-99.8848,34.547],[-99.9232,34.5746],
  [-99.9546,34.5782],[-100.0004,34.5605],[-100.0004,34.7464]
];

function latLonToTileFloat(lat, lon, z) {
  const n = Math.pow(2, z);
  const x = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function buildOklahomaSvgPath(z, tileX0, tileY0) {
  return (
    OKLAHOMA_POLYGON.map(([lon, lat], i) => {
      const pt = latLonToTileFloat(lat, lon, z);
      const px = (pt.x - tileX0).toFixed(4);
      const py = (pt.y - tileY0).toFixed(4);
      return `${i === 0 ? 'M' : 'L'}${px},${py}`;
    }).join(' ') + ' Z'
  );
}

export function initTulsaDopplerModule({
  enabled = true,
  defaultRange = 'close',
  defaultPlay = 'still',
  closeZoom = 7,
  farZoom = 5,
  refreshIntervalMs = 5 * 60 * 1000
} = {}) {
  const cellEl   = document.getElementById('msdCellDoppler');
  const moduleEl = document.getElementById('msdModuleDoppler');
  const stageEl  = document.getElementById('msdDopplerStage');
  const titleEl  = document.getElementById('msdDopplerTitle');

  if (!cellEl || !moduleEl || !stageEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    return null;
  }

  let rangeMode  = defaultRange === 'far' ? 'far' : 'close';
  let playMode   = defaultPlay === 'loop' ? 'loop' : 'still';
  let rvData     = null;
  let frameEls   = [];
  let loopTimer  = null;
  let frameIndex = 0;

  try {
    const savedRange = localStorage.getItem(STORAGE_KEY_RANGE);
    const savedPlay  = localStorage.getItem(STORAGE_KEY_PLAY);
    if (savedRange === 'close' || savedRange === 'far') rangeMode = savedRange;
    if (savedPlay === 'still' || savedPlay === 'loop') playMode = savedPlay;
  } catch (_) {}

  const stopLoop = () => {
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
  };

  const showFrameAt = (idx) => {
    frameEls.forEach((el, i) => {
      el.style.opacity = i === idx ? '1' : '0';
    });
  };

  const applyPlayMode = () => {
    stopLoop();
    if (frameEls.length === 0) return;

    if (playMode === 'still') {
      // Show ONLY the newest live radar frame (no animation)
      frameIndex = frameEls.length - 1;
      showFrameAt(frameIndex);
      return;
    }

    // Smooth Weather 4.0 loop: 500ms/frame + 1500ms hold on latest frame
    frameIndex = 0;
    const step = () => {
      showFrameAt(frameIndex);
      const isLast = frameIndex === frameEls.length - 1;
      const delay = isLast ? RADAR_END_PAUSE_MS : RADAR_FRAME_MS;
      frameIndex = isLast ? 0 : frameIndex + 1;
      loopTimer = setTimeout(step, delay);
    };
    step();
  };

  const updateTitle = () => {
    if (!titleEl) return;
    const rangeWord = rangeMode === 'close' ? 'CLOSE' : 'FAR';
    const playWord  = playMode === 'loop' ? 'LOOP' : 'STILL';
    titleEl.textContent = `${rangeWord} · ${playWord}`;
    titleEl.style.cursor = 'pointer';
    titleEl.title = `Click title to switch Close / Far (currently ${rangeWord} ${playWord})`;
    moduleEl.title = `Tulsa Doppler (${rangeWord} · ${playWord}) — Click map to toggle Still / Loop`;
  };

  const renderRadarStage = () => {
    stopLoop();
    updateTitle();

    const z = rangeMode === 'close' ? closeZoom : farZoom;
    const pt = latLonToTileFloat(TULSA_LAT, TULSA_LON, z);
    const fx = Math.floor(pt.x);
    const fy = Math.floor(pt.y);
    const tileX0 = pt.x - fx < 0.5 ? fx - 1 : fx;
    const tileY0 = pt.y - fy < 0.5 ? fy - 1 : fy;

    const fracX = pt.x - tileX0;
    const fracY = pt.y - tileY0;
    const boxPct = 200 * TILE_ZOOM_SCALE;
    const leftPct = 50 - fracX * 100 * TILE_ZOOM_SCALE;
    const topPct  = 50 - fracY * 100 * TILE_ZOOM_SCALE;

    // Free, watermark-free Esri World Dark Gray Canvas base + reference labels (note ArcGIS uses /{z}/{y}/{x})
    const mapBaseUrls = [
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${tileY0}/${tileX0}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${tileY0}/${tileX0 + 1}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${tileY0 + 1}/${tileX0}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${tileY0 + 1}/${tileX0 + 1}`
    ];
    const mapRefUrls = [
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${z}/${tileY0}/${tileX0}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${z}/${tileY0}/${tileX0 + 1}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${z}/${tileY0 + 1}/${tileX0}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${z}/${tileY0 + 1}/${tileX0 + 1}`
    ];

    const pastFrames = rvData?.radar?.past ? rvData.radar.past.slice(-RADAR_FRAME_COUNT) : [];
    const rvHost = rvData?.host || 'https://tilecache.rainviewer.com';
    const okPath = buildOklahomaSvgPath(z, tileX0, tileY0);

    stageEl.innerHTML = '';

    // 1:1 square inner stage centered inside the 16:10 card so map tiles, RainViewer radar,
    // and the Oklahoma vector outline are 100% unstretched (exact true aspect ratio!)
    const squareEl = document.createElement('div');
    squareEl.className = 'msd-doppler-square';
    stageEl.appendChild(squareEl);

    // 1. Esri World Dark Gray 2x2 stitched base map (crushed to rich pure black via CSS filter)
    const mapBgEl = document.createElement('div');
    mapBgEl.className = 'msd-doppler-map-bg';
    mapBgEl.style.cssText = `
      width: ${boxPct}%;
      height: ${boxPct}%;
      left: ${leftPct}%;
      top: ${topPct}%;
      background-image:
        url('${mapRefUrls[0]}'), url('${mapRefUrls[1]}'), url('${mapRefUrls[2]}'), url('${mapRefUrls[3]}'),
        url('${mapBaseUrls[0]}'), url('${mapBaseUrls[1]}'), url('${mapBaseUrls[2]}'), url('${mapBaseUrls[3]}');
      background-position:
        0% 0%, 100% 0%, 0% 100%, 100% 100%,
        0% 0%, 100% 0%, 0% 100%, 100% 100%;
      background-size:
        50% 50%, 50% 50%, 50% 50%, 50% 50%,
        50% 50%, 50% 50%, 50% 50%, 50% 50%;
    `;
    squareEl.appendChild(mapBgEl);

    // 2. RainViewer 12-frame dynamic radar layer
    const framesWrapEl = document.createElement('div');
    framesWrapEl.className = 'msd-doppler-frames';
    frameEls = pastFrames.map((frame) => {
      const fEl = document.createElement('div');
      fEl.className = 'msd-doppler-frame';
      const u0 = `${rvHost}${frame.path}/${RADAR_TILE_SIZE}/${z}/${tileX0}/${tileY0}/${RADAR_COLOR_SCHEME}/0_0.png`;
      const u1 = `${rvHost}${frame.path}/${RADAR_TILE_SIZE}/${z}/${tileX0 + 1}/${tileY0}/${RADAR_COLOR_SCHEME}/0_0.png`;
      const u2 = `${rvHost}${frame.path}/${RADAR_TILE_SIZE}/${z}/${tileX0}/${tileY0 + 1}/${RADAR_COLOR_SCHEME}/0_0.png`;
      const u3 = `${rvHost}${frame.path}/${RADAR_TILE_SIZE}/${z}/${tileX0 + 1}/${tileY0 + 1}/${RADAR_COLOR_SCHEME}/0_0.png`;
      fEl.style.cssText = `
        width: ${boxPct}%;
        height: ${boxPct}%;
        left: ${leftPct}%;
        top: ${topPct}%;
        background-image: url('${u0}'), url('${u1}'), url('${u2}'), url('${u3}');
      `;
      framesWrapEl.appendChild(fEl);
      return fEl;
    });
    squareEl.appendChild(framesWrapEl);

    // 3. Exact Weather 4.0 Oklahoma state vector outline
    const okEl = document.createElement('div');
    okEl.className = 'msd-doppler-ok-outline';
    okEl.style.cssText = `
      width: ${boxPct}%;
      height: ${boxPct}%;
      left: ${leftPct}%;
      top: ${topPct}%;
    `;
    okEl.innerHTML = `
      <svg viewBox="0 0 2 2" preserveAspectRatio="none">
        <path d="${okPath}" fill="none" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.2px" vector-effect="non-scaling-stroke" />
      </svg>
    `;
    squareEl.appendChild(okEl);

    // 4. Crisp white Tulsa center dot
    const dotEl = document.createElement('div');
    dotEl.className = 'msd-doppler-center-dot';
    stageEl.appendChild(dotEl);

    moduleEl.classList.add('is-loaded');
    applyPlayMode();
  };

  const fetchRainViewerAndRender = async () => {
    try {
      const res = await fetch(`${RAINVIEWER_API_URL}?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        rvData = await res.json();
      }
    } catch (_) {
      // Render map even if RainViewer temporarily hiccups
    }
    renderRadarStage();
  };

  // Click cell map -> toggle STILL <-> LOOP
  moduleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    playMode = playMode === 'loop' ? 'still' : 'loop';
    try { localStorage.setItem(STORAGE_KEY_PLAY, playMode); } catch (_) {}
    updateTitle();
    applyPlayMode();
  });

  // Click title area -> toggle CLOSE <-> FAR
  if (titleEl) {
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      rangeMode = rangeMode === 'close' ? 'far' : 'close';
      try { localStorage.setItem(STORAGE_KEY_RANGE, rangeMode); } catch (_) {}
      renderRadarStage();
    });
  }

  fetchRainViewerAndRender();

  if (refreshIntervalMs > 0) {
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchRainViewerAndRender();
      }
    }, refreshIntervalMs);
  }

  return { refresh: fetchRainViewerAndRender };
}
