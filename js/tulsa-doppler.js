// =============================================================================
// 📡 TULSA-DOPPLER.JS - Weather 4.0 Curated Tulsa Doppler Radar Popup Cell
// Mirrors Weather 4.0's exact visual curation AND automatic popup judgement:
//   - Offscreen 128×128 circular pixel scan using Weather 4.0's exact
//     "remove-blue-haze" red/orange/yellow storm-core color matrix:
//       a'  = 3.0*R + 0.0*G - 5.0*B + 1.0*A - 0.6
//       a'' = a'*10.0 - 4.0 > 0.1
//     against Close (z=7, threshold 300) & Far (z=5, threshold 150) circles,
//     plus Weather 4.0's OpenWeather active-precip / alert / 3h forecast check.
//   - Auto-pops up (#msdCellDoppler) ONLY when activity is detected (or when
//     alwaysShow = true), and turns cleanly OFF when calm.
// Modes: close-still (default), close-loop, far-still, far-loop
//   - Click cell (map): cycles STILL <-> LOOP
//   - Click title area: cycles CLOSE <-> FAR
// =============================================================================

const TULSA_LAT          = 36.10336;
const TULSA_LON          = -95.92734;
const RAINVIEWER_API_URL = 'https://api.rainviewer.com/public/weather-maps.json';
const ONECALL_PROXY_URL  = 'https://randymillerportfolio.com/api/onecall-proxy.php';

const RADAR_TILE_SIZE    = 512;
const RADAR_COLOR_SCHEME = 1;
const RADAR_FRAME_COUNT  = 12;
const RADAR_FRAME_MS     = 500;
const RADAR_END_PAUSE_MS = 1500;
const TILE_ZOOM_SCALE    = 2 / 1.5; // Exact Weather 4.0 Oo = 2 / Do (Do = 1.5)

// Exact Weather 4.0 "remove-blue-haze" storm-core color matrix constants
const MATRIX_R           = 3.0;
const MATRIX_G           = 0.0;
const MATRIX_B           = -5.0;
const MATRIX_OFFSET      = -0.6;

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

/**
 * Exact Weather 4.0 offscreen 128×128 circular RainViewer pixel scanner.
 * Counts visible yellow/orange/red storm-core pixels after applying the
 * Weather 4.0 "remove-blue-haze" color matrix.
 */
async function scanRainViewerStormPixels(rvData, zoomLevel) {
  const past = rvData?.radar?.past;
  if (!Array.isArray(past) || past.length === 0) return 0;

  const latestFrame = past[past.length - 1];
  const host = rvData.host || 'https://tilecache.rainviewer.com';
  const path = latestFrame.path;

  const coords = latLonToTileFloat(TULSA_LAT, TULSA_LON, zoomLevel);
  const x0 = Math.floor(coords.x);
  const y0 = Math.floor(coords.y);
  const xStart = coords.x - x0 < 0.5 ? x0 - 1 : x0;
  const yStart = coords.y - y0 < 0.5 ? y0 - 1 : y0;
  const gridLeftPct = (0.5 - (coords.x - xStart)) * 100;
  const gridTopPct  = (0.5 - (coords.y - yStart)) * 100;

  const tileUrls = [
    `${host}${path}/${RADAR_TILE_SIZE}/${zoomLevel}/${xStart}/${yStart}/${RADAR_COLOR_SCHEME}/0_0.png?cors=true`,
    `${host}${path}/${RADAR_TILE_SIZE}/${zoomLevel}/${xStart + 1}/${yStart}/${RADAR_COLOR_SCHEME}/0_0.png?cors=true`,
    `${host}${path}/${RADAR_TILE_SIZE}/${zoomLevel}/${xStart}/${yStart + 1}/${RADAR_COLOR_SCHEME}/0_0.png?cors=true`,
    `${host}${path}/${RADAR_TILE_SIZE}/${zoomLevel}/${xStart + 1}/${yStart + 1}/${RADAR_COLOR_SCHEME}/0_0.png?cors=true`
  ];

  const loadTile = async (url) => {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tId = controller ? setTimeout(() => controller.abort(), 5500) : null;
      const res = await fetch(url, controller ? { signal: controller.signal } : {});
      if (tId) clearTimeout(tId);
      if (!res.ok) return null; // 404 = empty clear-sky tile
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ img, objectUrl });
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        };
        img.src = objectUrl;
      });
    } catch (_) {
      return null;
    }
  };

  const results = await Promise.all(tileUrls.map(loadTile));
  try {
    if (!results.some(Boolean)) return 0;

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;

    const gridLeft = (gridLeftPct / 100) * size;
    const gridTop  = (gridTopPct / 100) * size;
    if (results[0]) ctx.drawImage(results[0].img, gridLeft, gridTop, size, size);
    if (results[1]) ctx.drawImage(results[1].img, gridLeft + size, gridTop, size, size);
    if (results[2]) ctx.drawImage(results[2].img, gridLeft, gridTop + size, size, size);
    if (results[3]) ctx.drawImage(results[3].img, gridLeft + size, gridTop + size, size, size);

    const pixels = ctx.getImageData(0, 0, size, size).data;
    const radius = size / 2;
    const rSq = radius * radius;
    let count = 0;

    for (let y = 0; y < size; y++) {
      const dy = y - radius;
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        if (dx * dx + dy * dy <= rSq) {
          const idx = (y * size + x) * 4;
          const r = pixels[idx] / 255;
          const g = pixels[idx + 1] / 255;
          const b = pixels[idx + 2] / 255;
          const a = pixels[idx + 3] / 255;
          const aPrime = MATRIX_R * r + MATRIX_G * g + MATRIX_B * b + 1.0 * a + MATRIX_OFFSET;
          const aDoublePrime = aPrime * 10.0 - 4.0;
          if (aDoublePrime > 0.1) {
            count++;
          }
        }
      }
    }
    return count;
  } finally {
    results.forEach((r) => {
      if (r?.objectUrl) URL.revokeObjectURL(r.objectUrl);
    });
  }
}

/**
 * Exact Weather 4.0 OpenWeather OneCall fallback check (active precip, storm alerts, or imminent 3h precip).
 */
function checkOneCallPrecipOrStorm(data) {
  if (!data) return { activeNow: false, fallbackHourly: false };

  let activeNow = false;
  const currentId = data.current?.weather?.[0]?.id;
  if (currentId && currentId >= 200 && currentId < 700) {
    activeNow = true;
  }
  const currentRain = data.current?.rain?.['1h'] || (typeof data.current?.rain === 'number' ? data.current.rain : 0);
  const currentSnow = data.current?.snow?.['1h'] || (typeof data.current?.snow === 'number' ? data.current.snow : 0);
  if (currentRain > 0.01 || currentSnow > 0.01) {
    activeNow = true;
  }
  if (Array.isArray(data.alerts) && data.alerts.length > 0) {
    const stormAlert = data.alerts.some((a) => {
      const ev = String(a?.event || '').toLowerCase();
      return (
        ev.includes('thunderstorm') ||
        ev.includes('tornado') ||
        ev.includes('flood') ||
        ev.includes('storm') ||
        ev.includes('winter') ||
        ev.includes('blizzard') ||
        ev.includes('snow') ||
        ev.includes('rain') ||
        ev.includes('squall') ||
        ev.includes('hail')
      );
    });
    if (stormAlert) activeNow = true;
  }

  let fallbackHourly = false;
  const hourly = Array.isArray(data.hourly) ? data.hourly : [];
  for (let i = 0; i < Math.min(3, hourly.length); i++) {
    const h = hourly[i];
    const hId = h?.weather?.[0]?.id;
    const hPop = h?.pop || 0;
    const hRain = h?.rain?.['1h'] || (typeof h?.rain === 'number' ? h.rain : 0);
    const hSnow = h?.snow?.['1h'] || (typeof h?.snow === 'number' ? h.snow : 0);
    if (hId && hId >= 200 && hId < 700 && (hPop > 0.30 || hRain > 0.1 || hSnow > 0.1)) {
      fallbackHourly = true;
      break;
    }
  }

  return { activeNow, fallbackHourly };
}

export function initTulsaDopplerModule({
  enabled = true,
  alwaysShow = false,
  defaultRange = 'close',
  defaultPlay = 'still',
  closeZoom = 7,
  farZoom = 5,
  closePixelThreshold = 300,
  farPixelThreshold = 150,
  refreshIntervalMs = 5 * 60 * 1000,
  onVisibilityChange = null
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

  let alwaysVisible = Boolean(alwaysShow);
  let isCurrentlyVisible = null;
  let lastRadarActive = false;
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
    if (!isCurrentlyVisible || frameEls.length === 0) return;

    if (playMode === 'still') {
      frameIndex = frameEls.length - 1;
      showFrameAt(frameIndex);
      return;
    }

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
    if (!isCurrentlyVisible) {
      stageEl.innerHTML = '';
      frameEls = [];
      return;
    }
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

    const squareEl = document.createElement('div');
    squareEl.className = 'msd-doppler-square';
    stageEl.appendChild(squareEl);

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

    const dotEl = document.createElement('div');
    dotEl.className = 'msd-doppler-center-dot';
    stageEl.appendChild(dotEl);

    moduleEl.classList.add('is-loaded');
    applyPlayMode();
  };

  const applyVisibility = (radarActive) => {
    lastRadarActive = Boolean(radarActive);
    const shouldShow = alwaysVisible || lastRadarActive;
    const changed = isCurrentlyVisible !== shouldShow;
    isCurrentlyVisible = shouldShow;
    cellEl.style.display = shouldShow ? '' : 'none';
    if (shouldShow) {
      renderRadarStage();
    } else {
      stopLoop();
      stageEl.innerHTML = '';
      frameEls = [];
    }
    if (changed && typeof onVisibilityChange === 'function') {
      onVisibilityChange(shouldShow);
    }
  };

  const evaluateActivityAndRender = async () => {
    let oneCallData = null;
    try {
      const [rvRes, ocRes] = await Promise.allSettled([
        fetch(`${RAINVIEWER_API_URL}?_t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${ONECALL_PROXY_URL}?lat=${TULSA_LAT}&lon=${TULSA_LON}&units=imperial&_t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
      ]);
      if (rvRes.status === 'fulfilled' && rvRes.value) {
        rvData = rvRes.value;
      }
      if (ocRes.status === 'fulfilled' && ocRes.value) {
        oneCallData = ocRes.value;
      }
    } catch (_) {}

    if (alwaysVisible) {
      applyVisibility(true);
      return;
    }

    const [farPixels, closePixels] = rvData
      ? await Promise.all([
          scanRainViewerStormPixels(rvData, farZoom),
          scanRainViewerStormPixels(rvData, closeZoom)
        ])
      : [0, 0];

    const farActive   = farPixels >= farPixelThreshold;
    const closeActive = closePixels >= closePixelThreshold;
    const { activeNow, fallbackHourly } = checkOneCallPrecipOrStorm(oneCallData);
    const shouldPopup = closeActive || farActive || activeNow || fallbackHourly;

    if (typeof window !== 'undefined') {
      window.MsdDopplerDebug = {
        closePixels,
        closeThreshold: closePixelThreshold,
        closeActive,
        farPixels,
        farThreshold: farPixelThreshold,
        farActive,
        activeNow,
        fallbackHourly,
        visible: shouldPopup
      };
    }
    console.log(
      `📡 MSD Doppler Popup Check: Close=${closePixels}/${closePixelThreshold}, ` +
      `Far=${farPixels}/${farPixelThreshold}, Now=${activeNow}, 3h=${fallbackHourly} -> ${shouldPopup ? 'SHOW' : 'HIDDEN'}`
    );

    applyVisibility(shouldPopup);
  };

  // Set initial hidden/shown state synchronously before first paint
  cellEl.style.display = alwaysVisible ? '' : 'none';
  isCurrentlyVisible = alwaysVisible;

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

  evaluateActivityAndRender();

  if (refreshIntervalMs > 0) {
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        evaluateActivityAndRender();
      }
    }, refreshIntervalMs);
  }

  return {
    refresh: evaluateActivityAndRender,
    setAlwaysShow(nextVal) {
      alwaysVisible = Boolean(nextVal);
      if (alwaysVisible && !rvData) {
        evaluateActivityAndRender();
      } else {
        applyVisibility(lastRadarActive);
      }
    }
  };
}
