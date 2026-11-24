// =============================================================================
// 🦸 COMIC-COVER.JS - Silver Age "Comic Cover of the Day" for MSD
// Reads public/data/comic-covers.json (auto-alphabetized), fetches live covers
// via GoDaddy's cached Comic Vine proxy, applies Movies-app external BlowGlow
// and 360° hue-rotate Color Shift Crossfade, and dynamically packs the dense grid.
// =============================================================================

const DEFAULT_PROXY_URL = 'https://randymillerportfolio.com/api/comic-cover-proxy.php';
const DEFAULT_JSON_URL  = './data/comic-covers.json';

/**
 * Maintain alphabetical order by title in memory even if JSON is hand-edited.
 */
export function sortSeriesAlphabetically(series = []) {
  return [...series].sort((a, b) =>
    String(a?.title || '').trim().localeCompare(String(b?.title || '').trim(), undefined, { sensitivity: 'base' })
  );
}

/**
 * Simple deterministic hash from a string (e.g. "2026-11-23") -> unsigned 32-bit int.
 */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Pick a deterministic (series, issueNumber) from the curated ranges for a given seed.
 */
function pickIssueForSeed(seriesList, seedOffset = 0) {
  if (!Array.isArray(seriesList) || seriesList.length === 0) return null;

  let totalIssues = 0;
  const buckets = seriesList.map((s) => {
    const start = Math.max(1, Number(s.startIssue) || 1);
    const end   = Math.max(start, Number(s.endIssue) || start);
    const count = end - start + 1;
    const bucket = { series: s, start, count, offset: totalIssues };
    totalIssues += count;
    return bucket;
  });

  if (totalIssues <= 0) return null;
  const hash = hashString(`${getTodayKey()}::${seedOffset}`);
  const target = hash % totalIssues;

  for (const b of buckets) {
    if (target < b.offset + b.count) {
      return {
        series: b.series,
        issueNumber: b.start + (target - b.offset)
      };
    }
  }
  return { series: buckets[0].series, issueNumber: buckets[0].start };
}

/**
 * Format cover date ("1964-05-01") -> "MAY 1964"
 */
function formatCoverDate(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0])) return '';
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = months[(parts[1] || 1) - 1] || '';
  return month ? `${month} ${parts[0]}` : String(parts[0]);
}

/**
 * Build a crisp 2:3 Silver Age preview cover SVG data URL when the GoDaddy
 * Comic Vine proxy isn't configured yet, so BlowGlow + Color Shift + natural
 * portrait height all work immediately out of the box.
 */
function buildPreviewCoverDataUrl(title, issueNumber, publisher = 'DC') {
  const palettes = [
    { bg1: '#b91c1c', bg2: '#7f1d1d', accent: '#facc15', burst: '#ef4444', ink: '#111827' },
    { bg1: '#1d4ed8', bg2: '#1e1b4b', accent: '#fbbf24', burst: '#38bdf8', ink: '#0f172a' },
    { bg1: '#047857', bg2: '#064e3b', accent: '#fde047', burst: '#34d399', ink: '#052e16' },
    { bg1: '#9333ea', bg2: '#3b0764', accent: '#fb923c', burst: '#e879f9', ink: '#1e1b4b' }
  ];
  const p = palettes[hashString(`${title}#${issueNumber}`) % palettes.length];
  const esc = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const upperTitle = esc(title.toUpperCase());
  const pubBadge   = esc((publisher || 'SILVER AGE').toUpperCase());
  const issueText  = `#${esc(issueNumber)}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
    <defs>
      <radialGradient id="g" cx="50%" cy="46%" r="65%">
        <stop offset="0%" stop-color="${p.burst}"/>
        <stop offset="55%" stop-color="${p.bg1}"/>
        <stop offset="100%" stop-color="${p.bg2}"/>
      </radialGradient>
    </defs>
    <rect width="600" height="900" fill="url(#g)"/>
    <rect x="20" y="20" width="560" height="860" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="6"/>
    <rect x="34" y="34" width="110" height="132" rx="6" fill="#fef3c7" stroke="${p.ink}" stroke-width="5"/>
    <text x="89" y="72" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="22" fill="${p.ink}">${pubBadge}</text>
    <text x="89" y="108" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="30" fill="#b91c1c">12¢</text>
    <text x="89" y="148" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="24" fill="${p.ink}">${issueText}</text>
    <text x="355" y="114" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="44" fill="${p.accent}" stroke="${p.ink}" stroke-width="6" paint-order="stroke">${upperTitle.slice(0, 18)}</text>
    <circle cx="300" cy="490" r="195" fill="${p.accent}" fill-opacity="0.18" stroke="${p.accent}" stroke-width="5" stroke-dasharray="14 10"/>
    <polygon points="300,315 344,432 468,432 368,505 406,625 300,552 194,625 232,505 132,432 256,432" fill="${p.accent}" stroke="${p.ink}" stroke-width="8"/>
    <text x="300" y="758" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="28" fill="#ffffff" letter-spacing="3">SILVER AGE PREVIEW</text>
    <text x="300" y="804" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#ffffff" fill-opacity="0.78">Add Comic Vine API key to comic-cover-proxy.php</text>
    <text x="300" y="834" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="#ffffff" fill-opacity="0.65">Click cover to preview Color Shift + BlowGlow</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function initComicCoverModule(config = {}) {
  const {
    enabled = true,
    proxyUrl = DEFAULT_PROXY_URL,
    jsonUrl = DEFAULT_JSON_URL,
    autoAdvanceMs = 20000,
    colorShiftDurationMs = 1500,
    cellEl = document.getElementById('msdCellComic'),
    moduleEl = document.getElementById('msdModuleComic'),
    imgEl = document.getElementById('msdComicImg'),
    glowWrapEl = document.getElementById('msdComicGlow'),
    glowImgEl = document.getElementById('msdComicGlowImg'),
    titleEl = document.getElementById('msdComicTitle')
  } = config;

  if (!enabled || !cellEl || !moduleEl || !imgEl) {
    return { nextCover: () => {} };
  }

  let curatedSeries = [];
  let currentSeedOffset = 0;
  let activeTransitions = [];
  let isLoadingCover = false;
  let hasShownInitial = false;
  let autoAdvanceTimerId = null;
  let lastPickedKey = '';

  /**
   * Dynamically size `grid-row: span N` on desktop so the naturally tall
   * 2-wide comic cover packs cleanly beside 1x1 cells with zero row gaps.
   */
  function syncComicGridRowSpan() {
    if (!cellEl) return;
    if (window.innerWidth < 1024) {
      cellEl.style.removeProperty('--msd-comic-row-span');
      return;
    }

    const sampleSingleCell = document.querySelector('.msd-cell:not(.msd-cell-comic):not(.is-hidden)');
    if (!sampleSingleCell) return;

    const singleHeight = sampleSingleCell.getBoundingClientRect().height;
    const comicHeight  = cellEl.getBoundingClientRect().height;
    if (singleHeight > 20 && comicHeight > 20) {
      const span = Math.max(1, Math.round(comicHeight / singleHeight));
      cellEl.style.setProperty('--msd-comic-row-span', String(span));
    }
  }

  function triggerColorShift(el) {
    if (!el) return;
    el.classList.remove('msd-color-shifting');
    void el.offsetWidth;
    el.classList.add('msd-color-shifting');
    setTimeout(() => {
      el.classList.remove('msd-color-shifting');
    }, colorShiftDurationMs + 80);
  }

  function transitionExternalGlow(newUrl, durationMs) {
    if (!glowWrapEl || !glowImgEl) return;

    if (!glowImgEl.src || !hasShownInitial) {
      glowImgEl.src = newUrl;
      glowImgEl.style.opacity = '1';
      void glowWrapEl.offsetWidth;
      requestAnimationFrame(() => {
        glowWrapEl.classList.add('is-loaded');
      });
      return;
    }

    // Remove any leftover crossfade glow layers
    glowWrapEl.querySelectorAll('.msd-comic-glow-cross').forEach((el) => el.remove());

    const crossGlow = document.createElement('img');
    crossGlow.className = 'msd-comic-glow-img msd-comic-glow-cross';
    crossGlow.alt = '';
    crossGlow.setAttribute('aria-hidden', 'true');
    crossGlow.style.opacity = '0';
    crossGlow.src = newUrl;
    glowWrapEl.appendChild(crossGlow);

    // Cross-dissolve: fade old glow OUT while fading new glow IN so brightness never spikes or snaps
    const fadeOutAnim = glowImgEl.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: durationMs, easing: 'ease-in-out', fill: 'forwards' }
    );
    const fadeInAnim = crossGlow.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: durationMs, easing: 'ease-in-out', fill: 'forwards' }
    );

    fadeInAnim.finished
      .then(() => {
        glowImgEl.src = newUrl;
        fadeOutAnim.cancel();
        fadeInAnim.cancel();
        glowImgEl.style.opacity = '1';
        crossGlow.remove();
      })
      .catch(() => {
        fadeOutAnim.cancel();
        glowImgEl.style.opacity = '1';
        crossGlow.remove();
      });
  }

  async function displayCoverWithColorShift(newUrl, titleText) {
    // Cancel any in-flight crossfade cleanly
    activeTransitions.forEach(({ crossImg, anim, heightAnim }) => {
      try { anim.cancel(); } catch (_) {}
      try { if (heightAnim) heightAnim.cancel(); } catch (_) {}
      crossImg.remove();
    });
    activeTransitions = [];
    moduleEl.style.height = '';

    const preload = new Image();
    const loadOk = await new Promise((resolve) => {
      preload.onload = () => resolve(true);
      preload.onerror = () => resolve(false);
      preload.src = newUrl;
    });
    if (!loadOk) return false;
    if (typeof preload.decode === 'function') {
      try { await preload.decode(); } catch (_) {}
    }

    if (titleEl && titleText) {
      titleEl.textContent = titleText;
    }

    // Initial reveal: smooth gradual opacity fade-in for both cover & external BlowGlow
    if (!hasShownInitial) {
      imgEl.src = newUrl;
      void imgEl.offsetWidth;
      requestAnimationFrame(() => {
        imgEl.classList.add('is-loaded');
        syncComicGridRowSpan();
      });
      transitionExternalGlow(newUrl, colorShiftDurationMs);
      hasShownInitial = true;
      return true;
    }

    // Calculate exact natural height of incoming cover so the box glides smoothly
    // during the 1.5s crossfade and NEVER jumps or downsizes at the end.
    const currentBoxHeight = moduleEl.getBoundingClientRect().height;
    const innerWidth = moduleEl.clientWidth || imgEl.getBoundingClientRect().width;
    const borderY = moduleEl.offsetHeight - moduleEl.clientHeight;
    const targetBoxHeight =
      preload.naturalWidth > 0 && preload.naturalHeight > 0 && innerWidth > 0
        ? Math.round(innerWidth * (preload.naturalHeight / preload.naturalWidth) + borderY)
        : currentBoxHeight;

    // Exact Movies-app Color Shift Crossfade (360° hue-rotate + 0->1 opacity)
    const crossImg = document.createElement('img');
    crossImg.className = 'msd-comic-img msd-comic-cross-img';
    crossImg.alt = titleText || 'Comic Book Cover';
    crossImg.style.opacity = '0';
    crossImg.src = newUrl;
    moduleEl.appendChild(crossImg);

    moduleEl.classList.add('is-crossfading');
    let heightAnim = null;
    if (Math.abs(targetBoxHeight - currentBoxHeight) >= 1) {
      heightAnim = moduleEl.animate(
        [{ height: `${currentBoxHeight}px` }, { height: `${targetBoxHeight}px` }],
        { duration: colorShiftDurationMs, easing: 'ease-in-out', fill: 'forwards' }
      );
    }

    triggerColorShift(imgEl);
    triggerColorShift(crossImg);
    transitionExternalGlow(newUrl, colorShiftDurationMs);

    const anim = crossImg.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: colorShiftDurationMs, easing: 'ease-in-out', fill: 'forwards' }
    );

    const record = { crossImg, anim, heightAnim };
    activeTransitions.push(record);

    try {
      await anim.finished;
    } catch (_) {
      moduleEl.classList.remove('is-crossfading');
      return false;
    }

    if (activeTransitions.includes(record)) {
      imgEl.src = newUrl;
      if (heightAnim) heightAnim.cancel();
      moduleEl.style.height = '';
      moduleEl.classList.remove('is-crossfading');
      crossImg.remove();
      activeTransitions = activeTransitions.filter((t) => t !== record);
      requestAnimationFrame(() => syncComicGridRowSpan());
    }
    return true;
  }

  async function fetchIssueFromProxy(series, issueNumber) {
    if (!proxyUrl) return null;
    try {
      const qs = new URLSearchParams({
        title: series.title,
        issue: String(issueNumber),
        startYear: String(series.startYear || 0)
      });
      const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.ok && data.imageUrl) {
        return data;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function pickRandomIssue() {
    if (curatedSeries.length === 0) return null;
    for (let i = 0; i < 6; i++) {
      const series = curatedSeries[Math.floor(Math.random() * curatedSeries.length)];
      const start = Math.max(1, Number(series.startIssue) || 1);
      const end   = Math.max(start, Number(series.endIssue) || start);
      const issueNumber = start + Math.floor(Math.random() * (end - start + 1));
      const key = `${series.title}#${issueNumber}`;
      if (key !== lastPickedKey) {
        lastPickedKey = key;
        return { series, issueNumber };
      }
    }
    const fallback = curatedSeries[0];
    return { series: fallback, issueNumber: Math.max(1, Number(fallback.startIssue) || 1) };
  }

  async function loadCover({ random = false, offset = 0 } = {}) {
    if (isLoadingCover || curatedSeries.length === 0) return;
    isLoadingCover = true;

    try {
      // Try up to 3 curated picks in case an issue lacks a cover scan
      let chosen = null;
      let liveData = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const pick = random
          ? pickRandomIssue()
          : pickIssueForSeed(curatedSeries, offset + attempt * 17);
        if (!pick) break;
        chosen = pick;
        lastPickedKey = `${pick.series.title}#${pick.issueNumber}`;
        const result = await fetchIssueFromProxy(pick.series, pick.issueNumber);
        if (result) {
          liveData = result;
          break;
        }
      }

      if (liveData) {
        const datePart = formatCoverDate(liveData.coverDate);
        const label = datePart
          ? `${liveData.title} #${liveData.issueNumber} · ${datePart}`
          : `${liveData.title} #${liveData.issueNumber}`;
        console.log(`🦸 MSD Comic Cover: ${label} (${liveData.cached ? 'cached' : 'live'})`);
        await displayCoverWithColorShift(liveData.imageUrl, label);
      } else if (chosen) {
        const previewUrl = buildPreviewCoverDataUrl(
          chosen.series.title,
          chosen.issueNumber,
          chosen.series.publisher
        );
        const label = `${chosen.series.title} #${chosen.issueNumber}`;
        await displayCoverWithColorShift(previewUrl, label);
      }
    } finally {
      isLoadingCover = false;
    }
  }

  function scheduleAutoAdvance() {
    if (autoAdvanceTimerId) {
      clearInterval(autoAdvanceTimerId);
      autoAdvanceTimerId = null;
    }
    if (!autoAdvanceMs || autoAdvanceMs <= 0) return;
    autoAdvanceTimerId = setInterval(() => {
      if (document.hidden || isLoadingCover) return;
      loadCover({ random: true });
    }, autoAdvanceMs);
  }

  async function bootstrap() {
    try {
      const res = await fetch(`${jsonUrl}?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        curatedSeries = sortSeriesAlphabetically(json?.series || []);
        console.log(
          `📚 MSD Comic List v${json?.meta?.version || '1.0'} (${curatedSeries.length} Silver Age series, alphabetical)`
        );
      }
    } catch (err) {
      console.warn('📚 Could not load comic-covers.json:', err);
    }

    if (curatedSeries.length === 0) {
      curatedSeries = [{ title: 'Action Comics', publisher: 'DC', startYear: 1938, startIssue: 250, endIssue: 500 }];
    }

    await loadCover({ random: false, offset: currentSeedOffset });
    scheduleAutoAdvance();
  }

  // Click cover to cycle immediately to a random Silver Age cover & reset the 20s timer
  moduleEl.addEventListener('click', () => {
    currentSeedOffset += 1;
    loadCover({ random: true });
    scheduleAutoAdvance();
  });

  // Re-sync dense grid row span whenever the image loads or window resizes
  imgEl.addEventListener('load', syncComicGridRowSpan);
  window.addEventListener('resize', syncComicGridRowSpan);

  bootstrap();

  return {
    nextCover: () => {
      currentSeedOffset += 1;
      loadCover({ random: true });
      scheduleAutoAdvance();
    }
  };
}
