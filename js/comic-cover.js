// =============================================================================
// 🦸 COMIC-COVER.JS - Silver Age "Comic Cover of the Day" for MSD
// Reads public/data/comic-covers.json (auto-alphabetized), fetches live covers
// via GoDaddy's cached Comic Vine proxy, applies Movies-app external BlowGlow
// and 360° hue-rotate Color Shift Crossfade, and dynamically packs the dense grid.
// =============================================================================

import { createSubjectFacingTimerDot } from './ctrl-timer-dot.js';
import { getLayoutPrefs, saveLayoutPrefs, onLayoutPrefsSync } from './view-prefs.js';

const DEFAULT_PROXY_URL      = 'https://randymillerportfolio.com/api/comic-cover-proxy.php';
const DEFAULT_JSON_URL       = './data/comic-covers.json';
const DEFAULT_SF_MAG_JSON_URL = './data/sf-magazines.json';
const DEFAULT_DC_COVER_IMG   = './img/d-default-comic-dc.jpg';
const DEFAULT_MARVEL_COVER_IMG = './img/d-default-comic-marvel.jpg';

/**
 * Detect Comic Vine's generic non-cover / placeholder images (question mark, blank, etc.)
 * so we can replace them with our own DC or Marvel filler cover.
 */
function isComicVinePlaceholderUrl(url) {
  if (!url) return true;
  const lower = String(url).toLowerCase();
  return (
    lower.includes('question_mark') ||
    lower.includes('image_not_available') ||
    lower.includes('no_image') ||
    lower.includes('no-image') ||
    lower.includes('default_image') ||
    /\/blank(\.|_|-)/i.test(lower) ||
    /\/1-(male|female)-(good|evil)/i.test(lower)
  );
}

/**
 * Deduplicate identical series entries & maintain alphabetical order by title in memory.
 */
export function sortSeriesAlphabetically(series = []) {
  const seen = new Set();
  const unique = [];
  for (const s of series) {
    if (!s || !s.title) continue;
    const sig = [
      String(s.title).trim().toLowerCase(),
      Number(s.startYear) || 0,
      Number(s.startIssue) || 1,
      Number(s.endIssue) || 1,
      String(s.issuePrefix || '').trim().toLowerCase()
    ].join('|');
    if (seen.has(sig)) continue;
    seen.add(sig);
    unique.push(s);
  }
  return unique.sort((a, b) =>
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

const MAGAZINE_SERIES_TITLES_LOWER = new Set([
  '1984',
  '1994',
  'bizarre adventures',
  'blazing combat',
  'cheval noir',
  'comix international',
  'conan saga',
  'conan the savage',
  'crazy magazine',
  'creepy',
  'devilina',
  'doc savage',
  'dracula lives!',
  'echo of futurepast',
  'eerie',
  'epic illustrated',
  'famous monsters of filmland',
  'foom',
  'help!',
  'howard the duck',
  'imagine',
  'kull and the barbarians',
  'marvel preview',
  'marvel super special',
  'monsters of the movies',
  'monsters unleashed!',
  'movie monsters',
  'planet of the apes',
  'savage tales',
  'tales of the zombie',
  'the amazing world of dc comics',
  'the deadly hands of kung fu',
  'the haunt of horror',
  'the hulk!',
  'the rampaging hulk',
  'the rook',
  'the savage sword of conan',
  'the spirit',
  'thrilling adventure stories',
  'unknown worlds of science fiction',
  'vampire tales',
  'vampirella',
  'weird tales of the macabre',
  'witzend'
]);

const ROMANCE_SERIES_TITLES_LOWER = new Set([
  'chili',
  'date with debbi',
  'falling in love',
  "girls' love stories",
  "girls' romances",
  'heart throbs',
  'love romances',
  'millie the model',
  'modeling with millie',
  'my love',
  'night nurse',
  'our love story',
  'patsy and hedy',
  'patsy walker',
  'secret hearts',
  'swing with scooter',
  'young love',
  'young romance'
]);

const WESTERN_SERIES_TITLES_LOWER = new Set([
  'jonah hex',
  'kid colt outlaw',
  'red wolf',
  'ringo kid',
  'the outlaw kid',
  'the rawhide kid',
  'two-gun kid',
  'weird western tales',
  'western action',
  'western gunfighters'
]);

const WAR_SERIES_TITLES_LOWER = new Set([
  'blazing battle tales',
  'blazing combat',
  'captain savage and his leatherneck raiders',
  'combat kelly and the deadly dozen',
  'g.i. combat',
  'our army at war',
  'savage combat tales',
  'sgt. fury and his howling commandos',
  'star spangled war stories',
  'weird war tales'
]);

function isMagazineSeries(s) {
  if (!s) return false;
  if (s.isMagazine || s.isSfMagazine) return true;
  const pubUpper = String(s.publisher || '').trim().toUpperCase();
  if (pubUpper === 'SCI-FI' || pubUpper === 'WARREN') return true;
  const titleLower = String(s.title || '').trim().toLowerCase();
  // Note: Doc Savage (1975) & Howard the Duck (1979) in comic-covers.json are the Curtis/Marvel magazines
  if (titleLower === 'doc savage') return Number(s.startYear) === 1975 || Boolean(s.isMagazine);
  if (titleLower === 'howard the duck') return Number(s.startYear) === 1979 || Boolean(s.isMagazine);
  return MAGAZINE_SERIES_TITLES_LOWER.has(titleLower);
}

function isRomanceSeries(s) {
  if (!s) return false;
  if (String(s.genre || '').trim().toLowerCase() === 'romance') return true;
  return ROMANCE_SERIES_TITLES_LOWER.has(String(s.title || '').trim().toLowerCase());
}

function isWesternSeries(s) {
  if (!s) return false;
  if (String(s.genre || '').trim().toLowerCase() === 'western') return true;
  return WESTERN_SERIES_TITLES_LOWER.has(String(s.title || '').trim().toLowerCase());
}

function isWarSeries(s) {
  if (!s) return false;
  if (String(s.genre || '').trim().toLowerCase() === 'war') return true;
  return WAR_SERIES_TITLES_LOWER.has(String(s.title || '').trim().toLowerCase());
}

/**
 * Build a weighted per-issue bucket table where:
 *   - Unwhitelisted Romance = romanceIssueWeight (0.125x)
 *   - Unwhitelisted Western = westernIssueWeight (0.125x)
 *   - Unwhitelisted War     = warIssueWeight (0.5x)
 *   - Any Magazine issue    = magazineIssueWeight (0.5x — Warren, SF/Film mags, Marvel/Atlas B&W mags, indie mags)
 *   - Regular non-DC comic  = 1x
 *   - Regular DC comic      = dcIssueWeight (2x)
 *   - Any whitelisted cover = superseding whitelistIssueWeight (4x, replacing base weight cleanly)
 */
function buildWeightedIssuePool(
  seriesList,
  dcIssueWeight = 2,
  whitelistKeys = null,
  whitelistIssueWeight = 4,
  magazineIssueWeight = 0.5,
  {
    romanceIssueWeight = 0.125,
    westernIssueWeight = 0.125,
    warIssueWeight = 0.5
  } = {}
) {
  if (!Array.isArray(seriesList) || seriesList.length === 0) {
    return { buckets: [], bonusEntries: [], totalWeight: 0 };
  }
  const dcWeight      = Number.isFinite(Number(dcIssueWeight)) ? Math.max(0, Number(dcIssueWeight)) : 2;
  const magWeight     = Number.isFinite(Number(magazineIssueWeight)) ? Math.max(0, Number(magazineIssueWeight)) : 0.5;
  const romanceWeight = Number.isFinite(Number(romanceIssueWeight)) ? Math.max(0, Number(romanceIssueWeight)) : 0.125;
  const westernWeight = Number.isFinite(Number(westernIssueWeight)) ? Math.max(0, Number(westernIssueWeight)) : 0.125;
  const warWeight     = Number.isFinite(Number(warIssueWeight)) ? Math.max(0, Number(warIssueWeight)) : 0.5;
  const wlWeight      = Math.max(1, Number(whitelistIssueWeight) || 4);
  let totalWeight = 0;

  const seriesByLowerTitle = new Map();
  const buckets = seriesList.map((s) => {
    const start = Math.max(1, Number(s.startIssue) || 1);
    const end   = Math.max(start, Number(s.endIssue) || start);
    const count = end - start + 1;
    const pubUpper = String(s.publisher || '').trim().toUpperCase();
    const isRom = isRomanceSeries(s);
    const isWst = !isRom && isWesternSeries(s);
    const isWar = !isRom && !isWst && isWarSeries(s);
    const isMag = isMagazineSeries(s);
    let perIssueWeight;
    if (isRom) {
      perIssueWeight = romanceWeight;
    } else if (isWst) {
      perIssueWeight = westernWeight;
    } else if (isWar) {
      perIssueWeight = isMag ? Math.min(warWeight, magWeight) : warWeight;
    } else if (isMag) {
      perIssueWeight = magWeight;
    } else if (pubUpper === 'DC') {
      perIssueWeight = dcWeight;
    } else {
      perIssueWeight = 1;
    }
    const bucketWeight = count * perIssueWeight;
    const bucket = {
      series: s,
      start,
      end,
      count,
      perIssueWeight,
      offset: totalWeight,
      bucketWeight
    };
    totalWeight += bucketWeight;
    seriesByLowerTitle.set(String(s.title || '').trim().toLowerCase(), bucket);
    return bucket;
  });

  // Add exact top-up tickets so every whitelisted cover in the curated pool gets
  // a superseding total weight of `wlWeight` (e.g. 4x = base 2 + 2 for DC, base 1 + 3 for Marvel)
  const bonusEntries = [];
  if (whitelistKeys && whitelistKeys.size > 0) {
    whitelistKeys.forEach((key) => {
      const hashIdx = String(key).lastIndexOf('#');
      if (hashIdx <= 0) return;
      const titleLower = String(key).slice(0, hashIdx).trim().toLowerCase();
      const rawIssue   = String(key).slice(hashIdx + 1).trim();
      const bucket = seriesByLowerTitle.get(titleLower);
      if (!bucket) return;

      const prefix = bucket.series.issuePrefix ? String(bucket.series.issuePrefix) : '';
      const numPart = prefix && rawIssue.toUpperCase().startsWith(prefix.toUpperCase())
        ? parseInt(rawIssue.slice(prefix.length), 10)
        : parseInt(rawIssue, 10);
      if (Number.isNaN(numPart) || numPart < bucket.start || numPart > bucket.end) return;

      const extraWeight = Math.max(0, wlWeight - bucket.perIssueWeight);
      if (extraWeight > 0) {
        bonusEntries.push({
          series: bucket.series,
          issueNumber: prefix ? `${prefix}${numPart}` : numPart,
          offset: totalWeight,
          bonusWeight: extraWeight
        });
        totalWeight += extraWeight;
      }
    });
  }

  return { buckets, bonusEntries, totalWeight };
}

function drawFromWeightedPool(pool, ticketFloat) {
  if (!pool || pool.totalWeight <= 0 || pool.buckets.length === 0) return null;
  const target = ((ticketFloat % pool.totalWeight) + pool.totalWeight) % pool.totalWeight;

  for (const b of pool.buckets) {
    if (b.bucketWeight > 0 && target < b.offset + b.bucketWeight) {
      const localWeight = target - b.offset;
      const issueIdx = Math.min(b.count - 1, Math.floor(localWeight / b.perIssueWeight));
      const num = b.start + issueIdx;
      const prefix = b.series.issuePrefix ? String(b.series.issuePrefix) : '';
      return {
        series: b.series,
        issueNumber: prefix ? `${prefix}${num}` : num
      };
    }
  }

  for (const bonus of (pool.bonusEntries || [])) {
    if (target < bonus.offset + bonus.bonusWeight) {
      return {
        series: bonus.series,
        issueNumber: bonus.issueNumber
      };
    }
  }

  const last = pool.buckets[pool.buckets.length - 1];
  const lastPrefix = last.series.issuePrefix ? String(last.series.issuePrefix) : '';
  return { series: last.series, issueNumber: lastPrefix ? `${lastPrefix}${last.start}` : last.start };
}

/**
 * Pick a deterministic (series, issueNumber) from the weighted per-issue pool for a given seed.
 */
function pickIssueForSeed(
  seriesList,
  seedOffset = 0,
  dcIssueWeight = 2,
  whitelistKeys = null,
  whitelistIssueWeight = 4,
  magazineIssueWeight = 0.5,
  genreWeights = {}
) {
  const pool = buildWeightedIssuePool(seriesList, dcIssueWeight, whitelistKeys, whitelistIssueWeight, magazineIssueWeight, genreWeights);
  if (pool.totalWeight <= 0) return null;
  const hash = hashString(`${getTodayKey()}::${seedOffset}`);
  const fraction = hash / 4294967296; // [0, 1)
  return drawFromWeightedPool(pool, fraction * pool.totalWeight);
}

/**
 * Format cover date ("1964-05-01") -> "MAY\u00A01964" (month + year locked together as one word)
 */
function formatCoverDate(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0])) return '';
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = months[(parts[1] || 1) - 1] || '';
  return month ? `${month}\u00A0${parts[0]}` : String(parts[0]);
}

/**
 * Typographically wise line breaking for comic titles:
 *  - Treats "#NN" issue number as the last word of the title
 *  - Keeps Month + Year locked together on its own final line
 *  - Uses "," as preferred line-break points (e.g. "Superman's Pal," / "Jimmy Olsen #44")
 *  - Balances line lengths around the natural average without increasing total line count
 */
function breakComicTitleWisely(titleLine, maxCharsPerLine = 23) {
  const clean = String(titleLine || '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length <= maxCharsPerLine) return clean;

  const words = clean.split(' ');
  if (words.length <= 1) return clean;

  // Compute minimum number of lines needed via greedy packing (never exceed this count)
  let minLines = 1;
  let curLen = 0;
  for (const w of words) {
    const add = curLen === 0 ? w.length : curLen + 1 + w.length;
    if (add > maxCharsPerLine && curLen > 0) {
      minLines += 1;
      curLen = w.length;
    } else {
      curLen = add;
    }
  }
  if (minLines <= 1) return clean;

  // Exact DP over word indices to partition into `minLines` lines with best balance + comma preference
  const n = words.length;
  const targetAvg = clean.length / minLines;
  const lineText = (i, j) => words.slice(i, j).join(' ');

  // dp[k][i] = best cost to lay out words[i..n-1] in k lines
  const dp = Array.from({ length: minLines + 1 }, () => new Array(n + 1).fill(Infinity));
  const nextBreak = Array.from({ length: minLines + 1 }, () => new Array(n + 1).fill(-1));
  dp[0][n] = 0;

  for (let k = 1; k <= minLines; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j <= n - (k - 1); j++) {
        if (dp[k - 1][j] === Infinity) continue;
        const txt = lineText(i, j);
        const len = txt.length;
        // Strongly avoid overflowing maxCharsPerLine unless a single word is longer
        if (len > maxCharsPerLine && j - i > 1) continue;

        let cost = (len - targetAvg) * (len - targetAvg);

        // Prefer breaking right after a comma (natural phrase boundary)
        const endsWithComma = txt.endsWith(',');
        if (k > 1 && endsWithComma) {
          cost -= 80;
        }
        // Discourage splitting right before a lone "#NN" issue token if avoidable
        if (k === 1 && j === n && j - i === 1 && words[i].startsWith('#')) {
          cost += 120;
        }

        const total = cost + dp[k - 1][j];
        if (total < dp[k][i]) {
          dp[k][i] = total;
          nextBreak[k][i] = j;
        }
      }
    }
  }

  // Reconstruct optimal lines if DP found a valid partition
  if (dp[minLines][0] < Infinity) {
    const lines = [];
    let idx = 0;
    for (let k = minLines; k >= 1; k--) {
      const nxt = nextBreak[k][idx];
      if (nxt <= idx) break;
      lines.push(lineText(idx, nxt));
      idx = nxt;
    }
    if (idx === n && lines.length > 0) {
      return lines.join('\n');
    }
  }

  return clean;
}

function formatSmartComicLabel(rawTitleText, maxCharsPerLine = 23) {
  const normalized = String(rawTitleText || '').replace(/\s*·\s*/g, '\n').trim();
  if (!normalized) return '';
  const parts = normalized.split('\n').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return '';

  const dateRegex = /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[\s\u00A0]+\d{4}$/i;
  let dateLine = '';
  let titleParts = parts;
  if (parts.length > 1 && dateRegex.test(parts[parts.length - 1])) {
    dateLine = parts[parts.length - 1].replace(/\s+/g, '\u00A0');
    titleParts = parts.slice(0, -1);
  }
  const combinedTitle = titleParts.join(' ');
  const wrappedTitle = maxCharsPerLine <= 15
    ? combinedTitle
    : breakComicTitleWisely(combinedTitle, maxCharsPerLine);
  return dateLine ? `${wrappedTitle}\n${dateLine}` : wrappedTitle;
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
    defaultVisible = true,
    proxyUrl = DEFAULT_PROXY_URL,
    jsonUrl = DEFAULT_JSON_URL,
    sfMagEnabled = true,
    sfMagJsonUrl = DEFAULT_SF_MAG_JSON_URL,
    sfMagIssueWeight = 0.5,
    magazineIssueWeight = sfMagIssueWeight,
    romanceIssueWeight = 0.125,
    westernIssueWeight = 0.125,
    warIssueWeight = 0.5,
    omniMaxYear = 1995,
    autoAdvanceMs = 45000,
    noDupHistorySize = 30,
    dcIssueWeight = 2,
    whitelistIssueWeight = 4,
    colorShiftDurationMs = 1500,
    titleAnimEnabled = true,
    titleAnimDurationMs = 950,
    defaultDcImg = DEFAULT_DC_COVER_IMG,
    defaultMarvelImg = DEFAULT_MARVEL_COVER_IMG,
    persistLayout = true,
    onLayoutChange = null,
    cellEl = document.getElementById('msdCellComic'),
    moduleEl = document.getElementById('msdModuleComic'),
    imgEl = document.getElementById('msdComicImg'),
    glowWrapEl = document.getElementById('msdComicGlow'),
    glowImgEl = document.getElementById('msdComicGlowImg'),
    fillGlowWrapEl = document.getElementById('msdComicFillGlow'),
    fillGlowImgEl = document.getElementById('msdComicFillGlowImg'),
    titleEl = document.getElementById('msdComicTitle'),
    heroToggleBtn = document.getElementById('msdComicHeroToggle'),
    heroToggleRow = document.getElementById('msdComicHeroToggleRow'),
    autoToggleBtn = document.getElementById('msdComicAutoToggle'),
    autoToggleRow = document.getElementById('msdComicAutoToggleRow'),
    autoToggleLabel = document.getElementById('msdComicAutoLabel'),
    greatToggleBtn = document.getElementById('msdComicGreatToggle'),
    greatToggleRow = document.getElementById('msdComicGreatToggleRow'),
    prevBtn = document.getElementById('msdComicPrevBtn'),
    nextBtn = document.getElementById('msdComicNextBtn'),
    seriesPrevBtn = document.getElementById('msdComicSeriesPrevBtn'),
    seriesNextBtn = document.getElementById('msdComicSeriesNextBtn'),
    copyBtn = document.getElementById('msdComicCopyBtn'),
    whitelistBtn = document.getElementById('msdComicWhitelistBtn'),
    blackballBtn = document.getElementById('msdComicBlackballBtn')
  } = config;

  if (!enabled || !cellEl || !moduleEl || !imgEl) {
    return { nextCover: () => {}, prevCover: () => {}, setHeroVisible: () => {}, setAutoAdvance: () => {} };
  }

  const STORAGE_KEY_VISIBLE         = 'msd_comic_hero_visible';
  const STORAGE_KEY_AUTO            = 'msd_comic_auto_advance';
  const STORAGE_KEY_GREAT           = 'msd_comic_great_mode'; // legacy boolean migration
  const STORAGE_KEY_MODE            = 'msd_comic_filter_mode'; // 'all' | 'liked' | 'loved'
  const STORAGE_KEY_WHITELIST       = 'msd_comic_whitelist';
  const STORAGE_KEY_SUPER_WHITELIST = 'msd_comic_super_whitelist';
  const STORAGE_KEY_BLACKBALL       = 'msd_comic_blackball';
  const STORAGE_KEY_RECENT          = 'msd_comic_recent_30';
  const STORAGE_KEY_RECENT_GREAT    = 'msd_comic_recent_great_20';
  const STORAGE_KEY_RECENT_LOVED    = 'msd_comic_recent_loved_20';
  const STORAGE_KEY_CLOUD_MIGRATED  = 'msd_comic_cloud_migrated_v1';

  const modeLabelEl = document.getElementById('msdComicModeLabel');
  const cacheLightEl = document.getElementById('msdComicCacheLight');
  const ctrlCellEl = document.getElementById('msdCellComicCtrl');
  const timerDotEl = document.getElementById('msdComicTimerDot');
  const comicTimerDot = createSubjectFacingTimerDot({
    dotEl: timerDotEl,
    ctrlCellEl,
    subjectCellEl: cellEl
  });

  let isHeroVisible = defaultVisible;
  let isAutoAdvanceOn = autoAdvanceMs > 0;
  let filterMode = 'all'; // 'all' | 'liked' | 'loved'
  let isRateLimited = false;
  let rateLimitCooldownUntil = 0;
  const customCoverSlugs = new Set();

  function makeCustomSlugClient(title, issueNumber) {
    return `${String(title || '').trim()}_${String(issueNumber || '').trim()}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function makeCustomSlugFromKey(key) {
    const hashIdx = String(key || '').lastIndexOf('#');
    if (hashIdx <= 0) return '';
    const t = String(key).slice(0, hashIdx).trim();
    const i = String(key).slice(hashIdx + 1).trim();
    return t && i ? makeCustomSlugClient(t, i) : '';
  }

  function buildCoverDisplayLabel(liveData, fallbackSeries = null) {
    const datePart = formatCoverDate(liveData?.coverDate);
    const isSf = Boolean(liveData?.isSfMagazine || fallbackSeries?.isSfMagazine);
    if (isSf) {
      const tag = liveData?.issueTag ? ` ${liveData.issueTag}` : '';
      return datePart ? `${liveData.title}${tag}\n${datePart}` : `${liveData.title || ''}${tag}`.trim();
    }
    return datePart
      ? `${liveData.title} #${liveData.issueNumber}\n${datePart}`
      : `${liveData.title} #${liveData.issueNumber}`;
  }

  function setCacheWarningLight(active) {
    isRateLimited = Boolean(active);
    if (cacheLightEl) {
      cacheLightEl.classList.toggle('is-active', isRateLimited);
    }
  }
  let whitelistMap = new Map();      // Liked covers (blue !) — inclusive of superWhitelistMap
  let superWhitelistMap = new Map(); // Super/Loved covers (red !)
  let blackballSet = new Set();
  let recentKeys = [];
  let recentGreatKeys = [];
  let recentLovedKeys = [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY_VISIBLE);
    if (saved === '0') isHeroVisible = false;
    else if (saved === '1') isHeroVisible = true;

    const savedAuto = localStorage.getItem(STORAGE_KEY_AUTO);
    if (savedAuto === '0') isAutoAdvanceOn = false;
    else if (savedAuto === '1') isAutoAdvanceOn = true;

    const savedMode = localStorage.getItem(STORAGE_KEY_MODE);
    if (savedMode === 'all' || savedMode === 'liked' || savedMode === 'loved') {
      filterMode = savedMode;
    } else if (localStorage.getItem(STORAGE_KEY_GREAT) === '1') {
      filterMode = 'liked';
    }

    if (persistLayout) {
      const initLayout = getLayoutPrefs();
      if (initLayout.updatedAt > 0) {
        isHeroVisible = Boolean(initLayout.comicVisible);
        isAutoAdvanceOn = Boolean(initLayout.comicAuto);
        if (['all', 'liked', 'loved'].includes(initLayout.comicMode)) {
          filterMode = initLayout.comicMode;
        }
      }
    }

      const savedWhitelist = JSON.parse(localStorage.getItem(STORAGE_KEY_WHITELIST) || '[]');
      if (Array.isArray(savedWhitelist)) {
        savedWhitelist.forEach((item) => {
          if (item && item.key && item.imageUrl && !/^m[eé]tal\s+hurlant#/i.test(String(item.key).trim())) {
            whitelistMap.set(String(item.key), item);
          }
        });
      }

      const savedSuperWhitelist = JSON.parse(localStorage.getItem(STORAGE_KEY_SUPER_WHITELIST) || '[]');
      if (Array.isArray(savedSuperWhitelist)) {
        savedSuperWhitelist.forEach((item) => {
          if (item && item.key && item.imageUrl && !/^m[eé]tal\s+hurlant#/i.test(String(item.key).trim())) {
            const k = String(item.key);
            superWhitelistMap.set(k, item);
            // Inclusivity: Super/Loved membership always implies Liked membership
            whitelistMap.set(k, item);
          }
        });
      }

    const savedBlackball = JSON.parse(localStorage.getItem(STORAGE_KEY_BLACKBALL) || '[]');
    if (Array.isArray(savedBlackball)) {
      blackballSet = new Set(savedBlackball.map(String));
    }

    const savedRecent = JSON.parse(localStorage.getItem(STORAGE_KEY_RECENT) || '[]');
    if (Array.isArray(savedRecent)) {
      recentKeys = savedRecent.map(String).slice(-noDupHistorySize);
    }

    const savedRecentGreat = JSON.parse(localStorage.getItem(STORAGE_KEY_RECENT_GREAT) || '[]');
    if (Array.isArray(savedRecentGreat)) {
      recentGreatKeys = savedRecentGreat.map(String).slice(-20);
    }

    const savedRecentLoved = JSON.parse(localStorage.getItem(STORAGE_KEY_RECENT_LOVED) || '[]');
    if (Array.isArray(savedRecentLoved)) {
      recentLovedKeys = savedRecentLoved.map(String).slice(-20);
    }
  } catch (_) {}

  let curatedSeries = [];
  let currentSeedOffset = 0;
  let activeTransitions = [];
  let activeTitleTransition = null;
  let isLoadingCover = false;
  let hasShownInitial = false;
  let autoAdvanceTimerId = null;
  let hideTimerId = null;
  let displayHistory = []; // [{ key, title, issueNumber, label, imageUrl }]
  let historyIndex = -1;

  /**
   * Desktop comic cover is locked to an exact standard cell multiple (2 wide x 4 tall)
   * via --desktop-comic-row-span so neighbor rows never stretch unevenly.
   */
  let lastRawTitleText = '';

  const getCurrentComicSize = () => {
    if (!cellEl) return '2x4';
    if (cellEl.classList.contains('is-comic-1x2')) return '1x2';
    if (cellEl.classList.contains('is-comic-3x6')) return '3x6';
    if (cellEl.classList.contains('is-comic-4x8')) return '4x8';
    return '2x4';
  };

  const buildComicTitleVariants = (rawTitleText) => {
    const normalized = String(rawTitleText || '').replace(/\s*·\s*/g, '\n').trim();
    if (!normalized) return { oneLine: '', multiLine: '' };
    const parts = normalized.split('\n').map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) return { oneLine: '', multiLine: '' };

    const dateRegex = /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[\s\u00A0]+\d{4}$/i;
    let datePart = '';
    let titleParts = parts;
    if (parts.length > 1 && dateRegex.test(parts[parts.length - 1])) {
      datePart = parts[parts.length - 1].replace(/\s+/g, '\u00A0');
      titleParts = parts.slice(0, -1);
    }
    const combinedTitle = titleParts.join(' ').replace(/\s+/g, ' ').trim();
    if (!datePart) {
      return { oneLine: combinedTitle, multiLine: combinedTitle };
    }
    return {
      oneLine: `${combinedTitle} · ${datePart}`,
      multiLine: `${combinedTitle}\n${datePart}`
    };
  };

  const applyComicTitleFit = (el, rawTitleText) => {
    if (!el) return;
    const { oneLine, multiLine } = buildComicTitleVariants(rawTitleText);
    const maxLines = getCurrentComicSize() === '1x2' ? 2 : 3;
    if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(el, {
        maxLines,
        rawText: oneLine,
        multiLineText: multiLine
      });
    } else {
      el.classList.remove('is-fit-s1', 'is-fit-s2', 'is-fit-s3', 'is-fit-ellipsis');
      el.textContent = oneLine;
    }
  };

  const syncComicSizeTooltips = () => {
    const isDesktop = window.innerWidth >= 1024;
    const sz = getCurrentComicSize();
    const isMax = isDesktop ? sz === '4x8' : sz !== '1x2';
    moduleEl.classList.toggle('is-max-size', isMax);
    moduleEl.removeAttribute('title');
    if (titleEl) {
      titleEl.style.cursor = 'pointer';
      titleEl.title = 'Click title for next comic cover';
    }
  };

  const setComicSize = (rawNextSize, { persist = true } = {}) => {
    if (!cellEl) return;
    const nextSize = rawNextSize === '4x6' ? '4x8' : rawNextSize;
    cellEl.classList.toggle('is-comic-1x2', nextSize === '1x2');
    cellEl.classList.toggle('is-comic-3x6', nextSize === '3x6');
    cellEl.classList.toggle('is-comic-4x8', nextSize === '4x8');
    moduleEl.style.height = '';
    syncComicSizeTooltips();
    if (persist && persistLayout) {
      saveLayoutPrefs({ comicSize: nextSize });
    }
    if (typeof onLayoutChange === 'function') onLayoutChange();
    requestAnimationFrame(() => {
      if (lastRawTitleText && titleEl) {
        applyComicTitleFit(titleEl, lastRawTitleText);
      }
    });
  };

  if (persistLayout) {
    const initLayout = getLayoutPrefs();
    const initSz = initLayout.comicSize === '4x6' ? '4x8' : initLayout.comicSize;
    if (['1x2', '2x4', '3x6', '4x8'].includes(initSz) && initSz !== '2x4') {
      setComicSize(initSz, { persist: false });
    }
  }

  if (typeof window !== 'undefined') {
    // Used by the DATE / TIME "home arrangement" click in msd.js
    window.msdGetComicSize = () => getCurrentComicSize();
    window.msdSetComicSize = (sz, opts) => setComicSize(sz, opts);
  }

  const cycleComicSize = () => {
    if (!isHeroVisible) return;
    const isDesktop = window.innerWidth >= 1024;
    const cur = getCurrentComicSize();
    if (isDesktop) {
      const order = ['1x2', '2x4', '3x6', '4x8'];
      const next = order[(order.indexOf(cur) + 1) % order.length];
      setComicSize(next);
    } else {
      setComicSize(cur === '1x2' ? '2x4' : '1x2');
    }
  };

  function syncComicGridRowSpan() {
    if (!cellEl) return;
    cellEl.style.removeProperty('--msd-comic-row-span');
    syncComicSizeTooltips();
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
    if (fillGlowImgEl && fillGlowWrapEl) {
      fillGlowImgEl.src = newUrl;
      requestAnimationFrame(() => fillGlowWrapEl.classList.add('is-loaded'));
    }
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

  function transitionComicTitle(nextTitleText) {
    if (!titleEl || !nextTitleText) return;
    lastRawTitleText = nextTitleText;

    // Clean up any in-flight comic title transition before starting a new one
    if (activeTitleTransition) {
      try { activeTitleTransition.outAnim.cancel(); } catch (_) {}
      try { activeTitleTransition.inAnim.cancel(); } catch (_) {}
      activeTitleTransition.incomingEl.remove();
      activeTitleTransition = null;
    }

    if (!titleAnimEnabled || !hasShownInitial || !titleEl.parentElement) {
      applyComicTitleFit(titleEl, nextTitleText);
      return;
    }

    const wrapEl = titleEl.parentElement;
    wrapEl.querySelectorAll('.msd-comic-title-incoming').forEach((n) => n.remove());

    const cs = getComputedStyle(titleEl);
    const baseKerning = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const baseOpacity = parseFloat(cs.opacity) || 0.55;
    const stageMs = Math.max(260, Math.round(titleAnimDurationMs * 0.58));
    const overlapDelay = Math.round(stageMs * 0.56);

    const incomingEl = document.createElement('div');
    incomingEl.className = 'msd-cell-title msd-comic-title-incoming';
    incomingEl.style.opacity = '0';
    wrapEl.appendChild(incomingEl);
    applyComicTitleFit(incomingEl, nextTitleText);
    const targetCs = getComputedStyle(incomingEl);
    const targetKerning = targetCs.letterSpacing === 'normal' ? '0px' : targetCs.letterSpacing;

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
        { letterSpacing: targetKerning, transform: 'scaleX(1)',    opacity: baseOpacity,        offset: 1 }
      ],
      { duration: stageMs, delay: overlapDelay, easing: 'ease-in-out', fill: 'forwards' }
    );

    const record = { outAnim, inAnim, incomingEl };
    activeTitleTransition = record;

    Promise.all([
      outAnim.finished.catch(() => {}),
      inAnim.finished.catch(() => {})
    ]).then(() => {
      if (activeTitleTransition !== record) return;
      outAnim.cancel();
      inAnim.cancel();
      incomingEl.remove();
      applyComicTitleFit(titleEl, nextTitleText);
      activeTitleTransition = null;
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

    transitionComicTitle(titleText);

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
    const isFixedGridBox = window.innerWidth >= 1024 || cellEl.classList.contains('is-comic-1x2');
    if (!isFixedGridBox && Math.abs(targetBoxHeight - currentBoxHeight) >= 1) {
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

  function getPublisherFillerUrl(publisher) {
    const isDc = String(publisher || '').trim().toUpperCase().includes('DC');
    return isDc ? defaultDcImg : defaultMarvelImg;
  }

  function buildExcludeParam() {
    const combined = new Set([...recentKeys.slice(-noDupHistorySize), ...blackballSet]);
    return Array.from(combined).slice(0, 60).join('|');
  }

  async function fetchRandomCachedFromProxy() {
    if (!proxyUrl) return null;
    try {
      const wlKeys = getActiveWhitelistKeySet();
      let lastValid = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        const qs = new URLSearchParams({
          randomCached: '1',
          exclude: buildExcludeParam(),
          _t: `${Date.now()}_${attempt}`
        });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        if (!res.ok) return lastValid;
        const data = await res.json();
        if (data && data.ok && data.imageUrl) {
          data.isPlaceholder = isComicVinePlaceholderUrl(data.imageUrl);
          lastValid = data;
          const k = makeCoverKey(data.title, data.issueNumber);
          if (!wlKeys.has(k)) {
            const pseudo = { title: data.title, publisher: data.publisher };
            let acceptProb = 1;
            if (isRomanceSeries(pseudo)) acceptProb = Math.min(1, Number(romanceIssueWeight) || 0.125);
            else if (isWesternSeries(pseudo)) acceptProb = Math.min(1, Number(westernIssueWeight) || 0.125);
            else if (isWarSeries(pseudo)) acceptProb = Math.min(1, Number(warIssueWeight) || 0.5);
            else if (isMagazineSeries(pseudo)) acceptProb = Math.min(1, Number(magazineIssueWeight) || 0.5);
            if (acceptProb < 1 && attempt < 3 && Math.random() > acceptProb) {
              continue;
            }
          }
          return data;
        }
        return lastValid;
      }
      return lastValid;
    } catch (_) {
      return null;
    }
  }

  async function fetchIssueFromProxy(series, issueNumber, { allowFallback = false } = {}) {
    // 1955–1980 SF Magazines resolve instantaneously from their verified static manifest (0 Comic Vine API calls!)
    if (series?.isSfMagazine && Array.isArray(series.issues) && series.issues.length > 0) {
      const idx = Math.max(0, Math.min(series.issues.length - 1, (parseInt(String(issueNumber), 10) || 1) - 1));
      const item = series.issues[idx];
      if (item && item.url) {
        const slug = makeCustomSlugClient(series.title, String(idx + 1));
        const hasCustom = proxyUrl && customCoverSlugs.has(slug);
        const resolvedUrl = hasCustom
          ? `${proxyUrl}?customImage=${encodeURIComponent(slug)}`
          : item.url;
        return {
          ok: true,
          cached: true,
          isSfMagazine: true,
          remastered: Boolean(hasCustom),
          title: series.title,
          issueNumber: String(idx + 1),
          issueTag: item.issueTag || '',
          coverDate: item.date || '',
          imageUrl: resolvedUrl,
          publisher: series.publisher || 'Sci-Fi',
          isPlaceholder: false
        };
      }
      return null;
    }

    if (!proxyUrl) return null;
    try {
      const qs = new URLSearchParams({
        title: series.cvTitle || series.title,
        issue: String(issueNumber),
        startYear: String(series.startYear || 0)
      });
      if (allowFallback) {
        qs.set('allowFallback', '1');
        qs.set('exclude', buildExcludeParam());
      }
      const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.rateLimited) {
        setCacheWarningLight(true);
        rateLimitCooldownUntil = Date.now() + 5 * 60 * 1000;
      } else if (data && data.ok && !data.cached) {
        // Fresh live Comic Vine response succeeded — clear the red CACHE engine light!
        setCacheWarningLight(false);
        rateLimitCooldownUntil = 0;
      }
      if (data && data.ok && data.imageUrl) {
        // Guarantee custom remastered covers resolve even when Comic Vine's volume.name
        // differs from comic-covers.json's title (e.g. "The Amazing Spider-Man" vs "Amazing Spider-Man",
        // "Uncanny X-Men" vs "X-Men", or year-disambiguated cvTitle volumes)!
        const seriesSlug = makeCustomSlugClient(series.title, String(issueNumber));
        if (customCoverSlugs.has(seriesSlug) && !String(data.imageUrl).includes('customImage=')) {
          data.originalImageUrl = data.originalImageUrl || data.imageUrl;
          data.imageUrl = `${proxyUrl}?customImage=${encodeURIComponent(seriesSlug)}`;
          data.remastered = true;
        }
        // Flag Comic Vine placeholder images so caller swaps in our custom DC/Marvel filler
        data.isPlaceholder = isComicVinePlaceholderUrl(data.imageUrl);
        return data;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function makeCoverKey(title, issueNumber) {
    return `${String(title || '').trim().toLowerCase()}#${String(issueNumber || '').trim()}`;
  }

  function saveWhitelistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY_WHITELIST, JSON.stringify(Array.from(whitelistMap.values())));
    } catch (_) {}
  }

  function saveSuperWhitelistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY_SUPER_WHITELIST, JSON.stringify(Array.from(superWhitelistMap.values())));
    } catch (_) {}
  }

  function saveBlackballLocal() {
    try {
      localStorage.setItem(STORAGE_KEY_BLACKBALL, JSON.stringify(Array.from(blackballSet)));
    } catch (_) {}
  }

  function getCoverStatus(key) {
    if (!key) return 'all';
    if (superWhitelistMap.has(key)) return 'loved';
    if (whitelistMap.has(key)) return 'liked';
    return 'all';
  }

  function recordRecentKey(key) {
    if (!key) return;
    recentKeys = recentKeys.filter((k) => k !== key);
    recentKeys.push(key);
    if (recentKeys.length > noDupHistorySize) {
      recentKeys = recentKeys.slice(-noDupHistorySize);
    }
    try {
      localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(recentKeys));
    } catch (_) {}
  }

  function parseSeriesAndIssue(key) {
    if (!key || curatedSeries.length === 0) return null;
    const hashIdx = String(key).lastIndexOf('#');
    if (hashIdx <= 0) return null;
    const titleLower = String(key).slice(0, hashIdx).trim().toLowerCase();
    const rawIssue = String(key).slice(hashIdx + 1).trim();
    const series = curatedSeries.find(
      (s) => String(s?.title || '').trim().toLowerCase() === titleLower
    );
    if (!series) return null;
    const prefix = series.issuePrefix ? String(series.issuePrefix) : '';
    const numStr = prefix && rawIssue.toUpperCase().startsWith(prefix.toUpperCase())
      ? rawIssue.slice(prefix.length)
      : rawIssue;
    const num = parseInt(numStr, 10);
    if (Number.isNaN(num)) return null;
    const start = Math.max(1, Number(series.startIssue) || 1);
    const end = Math.max(start, Number(series.endIssue) || start);
    return { series, prefix, num, start, end };
  }

  let lastSavedComicKey = '';
  let lastSavedComicUrl = '';
  let nextComicSaveCloud = false;

  function syncNavButtons() {
    const current = historyIndex >= 0 ? displayHistory[historyIndex] : null;
    if (
      persistLayout &&
      current &&
      current.key &&
      current.imageUrl &&
      (current.key !== lastSavedComicKey || current.imageUrl !== lastSavedComicUrl)
    ) {
      lastSavedComicKey = current.key;
      lastSavedComicUrl = current.imageUrl;
      const sendCloud = nextComicSaveCloud;
      nextComicSaveCloud = false;
      saveLayoutPrefs(
        { comicLast: { key: current.key, label: current.label || '', imageUrl: current.imageUrl } },
        { cloud: sendCloud }
      );
    }
    if (prevBtn) {
      prevBtn.disabled = historyIndex <= 0;
    }
    const parsed = current && isHeroVisible ? parseSeriesAndIssue(current.key) : null;
    if (seriesPrevBtn) {
      const canPrev = Boolean(parsed && parsed.num > parsed.start);
      seriesPrevBtn.disabled = !canPrev;
      if (canPrev) {
        const prevEntry = parsed.series.isSfMagazine ? parsed.series.issues?.[parsed.num - 2] : null;
        const prevDate = prevEntry?.date;
        const prevTag = prevEntry?.issueTag ? ` ${prevEntry.issueTag}` : '';
        seriesPrevBtn.title = prevDate
          ? `${parsed.series.title}${prevTag} · ${formatCoverDate(prevDate)}`
          : `${parsed.series.title} #${parsed.prefix}${parsed.num - 1}`;
      } else {
        seriesPrevBtn.title = 'At start of series range';
      }
    }
    if (seriesNextBtn) {
      const canNext = Boolean(parsed && parsed.num < parsed.end);
      seriesNextBtn.disabled = !canNext;
      if (canNext) {
        const nextEntry = parsed.series.isSfMagazine ? parsed.series.issues?.[parsed.num] : null;
        const nextDate = nextEntry?.date;
        const nextTag = nextEntry?.issueTag ? ` ${nextEntry.issueTag}` : '';
        seriesNextBtn.title = nextDate
          ? `${parsed.series.title}${nextTag} · ${formatCoverDate(nextDate)}`
          : `${parsed.series.title} #${parsed.prefix}${parsed.num + 1}`;
      } else {
        seriesNextBtn.title = 'At end of series range';
      }
    }
    if (copyBtn) {
      copyBtn.disabled = !isHeroVisible || !current || !current.imageUrl;
      syncCopiedCheckmarkForCurrent();
      if (current && current.imageUrl) {
        warmCoverPngCache(current.imageUrl);
      }
    }
    if (whitelistBtn) {
      whitelistBtn.disabled = !isHeroVisible || !current;
      const status = current ? getCoverStatus(current.key) : 'all';
      whitelistBtn.classList.toggle('is-liked', status === 'liked');
      whitelistBtn.classList.toggle('is-loved', status === 'loved');
      whitelistBtn.classList.toggle('is-whitelisted', status !== 'all');
      if (status === 'loved') {
        whitelistBtn.title = 'Loved (red ! — in Super & Liked lists). Click to clear to Blank.';
      } else if (status === 'liked') {
        whitelistBtn.title = 'Liked (blue !). Click to promote to Loved (red !).';
      } else {
        whitelistBtn.title = 'Collection only (blank). Click to add to Liked (blue !).';
      }
    }
    if (blackballBtn) {
      const status = current ? getCoverStatus(current.key) : 'all';
      const isProtected = status === 'liked' || status === 'loved';
      blackballBtn.disabled = !isHeroVisible || !current || isProtected;
      blackballBtn.title = isProtected
        ? `Protected (${status === 'loved' ? 'Loved' : 'Liked'} — clear whitelist first to blacklist)`
        : 'Blacklist this cover';
    }
    const curSlug = current?.key ? makeCustomSlugFromKey(current.key) : '';
    const isRemastered = Boolean(
      current &&
      ((current.imageUrl && String(current.imageUrl).includes('customImage=')) ||
        (curSlug && customCoverSlugs.has(curSlug)))
    );
    moduleEl.classList.toggle('is-remastered', isRemastered);
  }

  let syncListsInFlight = false;
  let comicMutationQueue = Promise.resolve();

  const enqueueComicMutation = (fn) => {
    const next = comicMutationQueue.then(fn, fn);
    comicMutationQueue = next.catch(() => {});
    return next;
  };

  async function syncServerLists() {
    if (!proxyUrl || syncListsInFlight) return;
    syncListsInFlight = true;
    try {
      await comicMutationQueue;
      const t = Date.now();
      const [bbRes, wlRes, superRes, customRes] = await Promise.all([
        fetch(`${proxyUrl}?blackball=list&_t=${t}`, { cache: 'no-store' }),
        fetch(`${proxyUrl}?whitelist=list&_t=${t}`, { cache: 'no-store' }),
        fetch(`${proxyUrl}?superWhitelist=list&_t=${t}`, { cache: 'no-store' }),
        fetch(`${proxyUrl}?customCover=list&_t=${t}`, { cache: 'no-store' })
      ]);
      if (customRes.ok) {
        const cData = await customRes.json();
        if (cData && cData.ok && Array.isArray(cData.customCovers)) {
          customCoverSlugs.clear();
          cData.customCovers.forEach((c) => {
            if (c && c.slug) customCoverSlugs.add(String(c.slug));
          });
        }
      }
      if (bbRes.ok && wlRes.ok && superRes.ok) {
        const [bbData, wlData, superData] = await Promise.all([
          bbRes.json(),
          wlRes.json(),
          superRes.json()
        ]);
        if (
          bbData?.ok &&
          Array.isArray(bbData.blackball) &&
          wlData?.ok &&
          Array.isArray(wlData.whitelist) &&
          superData?.ok &&
          Array.isArray(superData.superWhitelist)
        ) {
          const isComicKey = (k) =>
            Boolean(k) &&
            !String(k).startsWith('pb::') &&
            !/^m[eé]tal\s+hurlant#/i.test(String(k).trim());

          const serverBb = new Set();
          bbData.blackball.forEach((k) => {
            if (isComicKey(k)) serverBb.add(String(k));
          });

          const serverWl = new Map();
          wlData.whitelist.forEach((item) => {
            if (item && isComicKey(item.key) && item.imageUrl) {
              serverWl.set(String(item.key), item);
            }
          });

          const serverSuper = new Map();
          superData.superWhitelist.forEach((item) => {
            if (item && isComicKey(item.key) && item.imageUrl) {
              const k = String(item.key);
              serverSuper.set(k, item);
              serverWl.set(k, item); // Inclusivity: Loved always implies Liked
            }
          });

          // One-time union migration per browser so any offline local picks merge upward first
          let alreadyMigrated = false;
          try {
            alreadyMigrated = localStorage.getItem(STORAGE_KEY_CLOUD_MIGRATED) === '1';
          } catch (_) {}

          if (!alreadyMigrated) {
            const pushResults = [];
            blackballSet.forEach((k) => {
              if (isComicKey(k) && !serverBb.has(k)) {
                serverBb.add(k);
                pushResults.push(pushServerBlackball(k));
              }
            });
            superWhitelistMap.forEach((entry, k) => {
              if (isComicKey(k) && !serverBb.has(k) && !serverSuper.has(k) && entry?.imageUrl) {
                serverSuper.set(k, entry);
                serverWl.set(k, entry);
                pushResults.push(pushServerSuperWhitelist('add', entry));
              }
            });
            whitelistMap.forEach((entry, k) => {
              if (isComicKey(k) && !serverBb.has(k) && !serverWl.has(k) && entry?.imageUrl) {
                serverWl.set(k, entry);
                pushResults.push(pushServerWhitelist('add', entry));
              }
            });
            const outcomes = pushResults.length > 0 ? await Promise.all(pushResults) : [];
            if (outcomes.every(Boolean)) {
              try {
                localStorage.setItem(STORAGE_KEY_CLOUD_MIGRATED, '1');
              } catch (_) {}
            }
          }

          // Authoritative sync: replace local maps/set with GoDaddy's master state so both
          // additions AND removals stay 100% identical across all machines!
          blackballSet.clear();
          serverBb.forEach((k) => blackballSet.add(k));

          whitelistMap.clear();
          serverWl.forEach((v, k) => {
            if (!blackballSet.has(k)) whitelistMap.set(k, v);
          });

          superWhitelistMap.clear();
          serverSuper.forEach((v, k) => {
            if (!blackballSet.has(k)) superWhitelistMap.set(k, v);
          });

          saveBlackballLocal();
          saveWhitelistLocal();
          saveSuperWhitelistLocal();
        }
      }
      syncNavButtons();
    } catch (_) {} finally {
      syncListsInFlight = false;
    }
  }

  function pushServerBlackball(key, action = 'add') {
    if (!proxyUrl || !key) return Promise.resolve(false);
    return enqueueComicMutation(async () => {
      try {
        const qs = new URLSearchParams({ blackball: action, key });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  }

  function pushServerWhitelist(action, entry) {
    if (!proxyUrl || !entry?.key) return Promise.resolve(false);
    return enqueueComicMutation(async () => {
      try {
        const qs = new URLSearchParams({
          whitelist: action,
          key: entry.key,
          label: entry.label || '',
          imageUrl: entry.imageUrl || ''
        });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  }

  function pushServerSuperWhitelist(action, entry) {
    if (!proxyUrl || !entry?.key) return Promise.resolve(false);
    return enqueueComicMutation(async () => {
      try {
        const qs = new URLSearchParams({
          superWhitelist: action,
          key: entry.key,
          label: entry.label || '',
          imageUrl: entry.imageUrl || ''
        });
        const res = await fetch(`${proxyUrl}?${qs.toString()}`, { cache: 'no-store' });
        return res.ok;
      } catch (_) {
        return false;
      }
    });
  }

  function getActiveWhitelistKeySet() {
    const keys = new Set();
    whitelistMap.forEach((_, key) => {
      if (!blackballSet.has(key)) keys.add(key);
    });
    superWhitelistMap.forEach((_, key) => {
      if (!blackballSet.has(key)) keys.add(key);
    });
    return keys;
  }

  const genreWeights = { romanceIssueWeight, westernIssueWeight, warIssueWeight };

  function pickRandomIssue() {
    const pool = buildWeightedIssuePool(curatedSeries, dcIssueWeight, getActiveWhitelistKeySet(), whitelistIssueWeight, magazineIssueWeight, genreWeights);
    if (pool.totalWeight <= 0) return null;
    const recentSet = new Set(recentKeys.slice(-noDupHistorySize));

    // Pass 1: true per-issue weighted draw (DC = dcIssueWeight x), avoiding blackball + last 30
    for (let i = 0; i < 80; i++) {
      const drawn = drawFromWeightedPool(pool, Math.random() * pool.totalWeight);
      if (!drawn) continue;
      const key = makeCoverKey(drawn.series.title, drawn.issueNumber);
      if (!blackballSet.has(key) && !recentSet.has(key)) {
        return { ...drawn, key };
      }
    }

    // Pass 2 (fallback if eligible pool < 30): still strictly honor blackball
    for (let i = 0; i < 50; i++) {
      const drawn = drawFromWeightedPool(pool, Math.random() * pool.totalWeight);
      if (!drawn) continue;
      const key = makeCoverKey(drawn.series.title, drawn.issueNumber);
      if (!blackballSet.has(key)) {
        return { ...drawn, key };
      }
    }

    const fallback = drawFromWeightedPool(pool, Math.random() * pool.totalWeight);
    return fallback
      ? { ...fallback, key: makeCoverKey(fallback.series.title, fallback.issueNumber) }
      : null;
  }

  async function showHistoryEntry(idx) {
    if (idx < 0 || idx >= displayHistory.length || isLoadingCover) return;
    isLoadingCover = true;
    try {
      const entry = displayHistory[idx];
      historyIndex = idx;
      syncNavButtons();
      await displayCoverWithColorShift(entry.imageUrl, entry.label);
    } finally {
      isLoadingCover = false;
      syncNavButtons();
    }
  }

  function recordRecentGreatKey(key) {
    if (!key) return;
    recentGreatKeys = recentGreatKeys.filter((k) => k !== key);
    recentGreatKeys.push(key);
    if (recentGreatKeys.length > 20) {
      recentGreatKeys = recentGreatKeys.slice(-20);
    }
    try {
      localStorage.setItem(STORAGE_KEY_RECENT_GREAT, JSON.stringify(recentGreatKeys));
    } catch (_) {}
  }

  function recordRecentLovedKey(key) {
    if (!key) return;
    recentLovedKeys = recentLovedKeys.filter((k) => k !== key);
    recentLovedKeys.push(key);
    if (recentLovedKeys.length > 20) {
      recentLovedKeys = recentLovedKeys.slice(-20);
    }
    try {
      localStorage.setItem(STORAGE_KEY_RECENT_LOVED, JSON.stringify(recentLovedKeys));
    } catch (_) {}
  }

  function pickFromMapWithRecent(sourceMap, recentList) {
    const eligible = Array.from(sourceMap.values()).filter(
      (item) => item && item.imageUrl && !blackballSet.has(item.key)
    );
    if (eligible.length === 0) return null;
    const currentKey = historyIndex >= 0 && displayHistory[historyIndex] ? displayHistory[historyIndex].key : '';

    // When list count > 40, strictly block the last 20 shown covers;
    // when <= 40, block up to half the list (and never repeat back-to-back).
    const blockCount = eligible.length > 40 ? 20 : Math.floor(eligible.length / 2);
    const blockedSet = new Set(blockCount > 0 ? recentList.slice(-blockCount) : []);
    if (currentKey) blockedSet.add(currentKey);

    const fresh = eligible.filter((item) => !blockedSet.has(item.key));
    const pool = fresh.length > 0 ? fresh : eligible.filter((item) => item.key !== currentKey);
    const source = pool.length > 0 ? pool : eligible;
    return source[Math.floor(Math.random() * source.length)];
  }

  function pickFromLikedWhitelist() {
    // Inclusivity: Liked pool ALWAYS includes every cover in superWhitelistMap
    const merged = new Map(whitelistMap);
    superWhitelistMap.forEach((item, key) => merged.set(key, item));
    return pickFromMapWithRecent(merged, recentGreatKeys);
  }

  function pickFromLovedWhitelist() {
    return pickFromMapWithRecent(superWhitelistMap, recentLovedKeys);
  }

  async function loadCover({ random = false, offset = 0 } = {}) {
    if (isLoadingCover) return;

    // Liked (blue !) or Loved (red !) mode: draw from the corresponding whitelist when populated
    if (filterMode === 'liked' || filterMode === 'loved') {
      const fav = filterMode === 'loved' ? pickFromLovedWhitelist() : pickFromLikedWhitelist();
      if (fav) {
        isLoadingCover = true;
        try {
          const shown = await displayCoverWithColorShift(fav.imageUrl, fav.label);
          if (shown) {
            recordRecentKey(fav.key);
            if (filterMode === 'loved') {
              recordRecentLovedKey(fav.key);
            } else {
              recordRecentGreatKey(fav.key);
            }
            if (historyIndex < displayHistory.length - 1) {
              displayHistory = displayHistory.slice(0, historyIndex + 1);
            }
            displayHistory.push({ key: fav.key, label: fav.label, imageUrl: fav.imageUrl });
            if (displayHistory.length > 60) displayHistory = displayHistory.slice(-60);
            historyIndex = displayHistory.length - 1;
            syncNavButtons();
          }
        } finally {
          isLoadingCover = false;
          syncNavButtons();
        }
        return;
      }
      // Selected whitelist empty — pulse the Whiteball gently as a hint, then fall through to ALL
      if (whitelistBtn) {
        whitelistBtn.classList.remove('is-pulsing');
        void whitelistBtn.offsetWidth;
        whitelistBtn.classList.add('is-pulsing');
      }
    }

    if (curatedSeries.length === 0) return;
    isLoadingCover = true;

    try {
      // Try up to 4 curated picks in case an issue lacks a cover scan or is blackballed
      let chosen = null;
      let liveData = null;

      // If Comic Vine is in rate-limit cooldown, pull straight from GoDaddy's cached covers (0 API calls)
      if (isRateLimited && Date.now() < rateLimitCooldownUntil) {
        const cachedPick = await fetchRandomCachedFromProxy();
        if (cachedPick) {
          liveData = cachedPick;
        }
      }

      if (!liveData) {
        for (let attempt = 0; attempt < 4; attempt++) {
          let pick = null;
          if (random || attempt > 0) {
            pick = pickRandomIssue();
          } else {
            const seeded = pickIssueForSeed(curatedSeries, offset, dcIssueWeight, getActiveWhitelistKeySet(), whitelistIssueWeight, magazineIssueWeight, genreWeights);
            if (seeded) {
              const k = makeCoverKey(seeded.series.title, seeded.issueNumber);
              if (!blackballSet.has(k) && !recentKeys.includes(k)) {
                pick = { ...seeded, key: k };
              } else {
                pick = pickRandomIssue();
              }
            }
          }
          if (!pick) break;
          chosen = pick;
          const result = await fetchIssueFromProxy(pick.series, pick.issueNumber, { allowFallback: true });
          if (result) {
            liveData = result;
            break;
          }
        }
      }

      let imageUrl = '';
      let label = '';
      let entryKey = '';

      if (liveData) {
        label = buildCoverDisplayLabel(liveData, chosen?.series);
        imageUrl = liveData.isPlaceholder
          ? getPublisherFillerUrl(liveData.cacheFallback ? liveData.publisher : (chosen?.series?.publisher || liveData.publisher))
          : liveData.imageUrl;
        entryKey = liveData.cacheFallback
          ? makeCoverKey(liveData.title, liveData.issueNumber)
          : (chosen?.key || makeCoverKey(liveData.title, liveData.issueNumber));
        console.log(
          `🦸 MSD Comic Cover: ${label.replace(/\n/g, ' · ')} (${liveData.cacheFallback ? 'CACHE fallback' : liveData.isPlaceholder ? 'custom filler' : liveData.cached ? 'cached' : 'live'})`
        );
      } else if (chosen) {
        imageUrl = getPublisherFillerUrl(chosen.series.publisher);
        label = `${chosen.series.title} #${chosen.issueNumber}`;
        entryKey = chosen.key;
      }

      if (imageUrl) {
        let shown = await displayCoverWithColorShift(imageUrl, label);
        // If custom filler JPG isn't uploaded yet, gracefully fall back to SVG preview
        if (!shown && chosen && (imageUrl === defaultDcImg || imageUrl === defaultMarvelImg)) {
          imageUrl = buildPreviewCoverDataUrl(chosen.series.title, chosen.issueNumber, chosen.series.publisher);
          shown = await displayCoverWithColorShift(imageUrl, label);
        }
        if (shown) {
          recordRecentKey(entryKey);
          // If we had stepped backward and now advance to a brand new cover, trim forward branch
          if (historyIndex < displayHistory.length - 1) {
            displayHistory = displayHistory.slice(0, historyIndex + 1);
          }
          displayHistory.push({
            key: entryKey,
            label,
            imageUrl
          });
          if (displayHistory.length > 60) {
            displayHistory = displayHistory.slice(-60);
          }
          historyIndex = displayHistory.length - 1;
          syncNavButtons();
        }
      }
    } finally {
      isLoadingCover = false;
      syncNavButtons();
    }
  }

  function stepBackward() {
    if (!isHeroVisible || historyIndex <= 0 || isLoadingCover) return;
    nextComicSaveCloud = true;
    showHistoryEntry(historyIndex - 1);
    scheduleAutoAdvance();
  }

  function stepForward() {
    if (!isHeroVisible || isLoadingCover) return;
    nextComicSaveCloud = true;
    if (historyIndex < displayHistory.length - 1) {
      showHistoryEntry(historyIndex + 1);
    } else {
      currentSeedOffset += 1;
      loadCover({ random: true });
    }
    scheduleAutoAdvance();
  }

  async function stepSeriesIssue(delta) {
    if (!isHeroVisible || isLoadingCover || historyIndex < 0) return;
    nextComicSaveCloud = true;
    const current = displayHistory[historyIndex];
    const parsed = current ? parseSeriesAndIssue(current.key) : null;
    if (!parsed) return;

    isLoadingCover = true;
    try {
      let candidateNum = parsed.num + delta;
      let attempts = 0;
      let liveData = null;
      let chosenIssueStr = '';
      let chosenKey = '';

      while (candidateNum >= parsed.start && candidateNum <= parsed.end && attempts < 4) {
        const issueStr = `${parsed.prefix}${candidateNum}`;
        const key = makeCoverKey(parsed.series.title, issueStr);
        if (blackballSet.has(key)) {
          candidateNum += delta;
          continue;
        }
        attempts += 1;
        const result = await fetchIssueFromProxy(parsed.series, issueStr);
        if (result && result.imageUrl) {
          liveData = result;
          chosenIssueStr = issueStr;
          chosenKey = key;
          break;
        }
        candidateNum += delta;
      }

      if (!liveData) return;

      const label = buildCoverDisplayLabel(liveData, parsed.series);
      let stepImageUrl = liveData.isPlaceholder
        ? getPublisherFillerUrl(parsed.series.publisher || liveData.publisher)
        : liveData.imageUrl;
      console.log(`🦸 MSD Series Step (${delta > 0 ? '+1' : '-1'}): ${label.replace(/\n/g, ' · ')} (${liveData.isPlaceholder ? 'custom filler' : liveData.cached ? 'cached' : 'live'})`);

      let shown = await displayCoverWithColorShift(stepImageUrl, label);
      if (!shown && (stepImageUrl === defaultDcImg || stepImageUrl === defaultMarvelImg)) {
        stepImageUrl = buildPreviewCoverDataUrl(parsed.series.title, chosenIssueStr, parsed.series.publisher);
        shown = await displayCoverWithColorShift(stepImageUrl, label);
      }
      if (shown) {
        recordRecentKey(chosenKey);
        if (historyIndex < displayHistory.length - 1) {
          displayHistory = displayHistory.slice(0, historyIndex + 1);
        }
        displayHistory.push({
          key: chosenKey,
          label,
          imageUrl: stepImageUrl
        });
        if (displayHistory.length > 60) {
          displayHistory = displayHistory.slice(-60);
        }
        historyIndex = displayHistory.length - 1;
        syncNavButtons();
      }
    } finally {
      isLoadingCover = false;
      syncNavButtons();
      scheduleAutoAdvance();
    }
  }

  function cycleWhitelistCurrentCover() {
    if (!isHeroVisible || historyIndex < 0 || !displayHistory[historyIndex]) return;
    const current = displayHistory[historyIndex];
    const entry = {
      key: current.key,
      label: current.label,
      imageUrl: current.imageUrl
    };
    const status = getCoverStatus(current.key);

    if (status === 'all') {
      // Stage 0 (Blank) -> Stage 1 (Blue ! — Liked)
      whitelistMap.set(current.key, entry);
      superWhitelistMap.delete(current.key);
      saveWhitelistLocal();
      saveSuperWhitelistLocal();
      pushServerWhitelist('add', entry);
      console.log(`🔵 Liked (blue !): ${current.label}`);
    } else if (status === 'liked') {
      // Stage 1 (Blue !) -> Stage 2 (Red ! — Loved / Super, inclusive of Liked)
      whitelistMap.set(current.key, entry);
      superWhitelistMap.set(current.key, entry);
      saveWhitelistLocal();
      saveSuperWhitelistLocal();
      pushServerSuperWhitelist('add', entry);
      console.log(`🔴 Loved (red ! — Super + Liked): ${current.label}`);
    } else {
      // Stage 2 (Red !) -> Stage 0 (Blank — removed from both lists)
      superWhitelistMap.delete(current.key);
      whitelistMap.delete(current.key);
      saveSuperWhitelistLocal();
      saveWhitelistLocal();
      pushServerSuperWhitelist('remove', current);
      pushServerWhitelist('remove', current);
      console.log(`⚪ Cleared from Liked & Loved lists: ${current.label}`);
    }

    if (whitelistBtn) {
      whitelistBtn.classList.remove('is-pulsing');
      void whitelistBtn.offsetWidth;
      whitelistBtn.classList.add('is-pulsing');
    }
    syncNavButtons();
  }

  let isCopiedActive = false;
  let copiedCoverKey = '';

  function clearCopiedCheckmark() {
    if (!isCopiedActive) return;
    isCopiedActive = false;
    copiedCoverKey = '';
    if (copyBtn) {
      copyBtn.textContent = 'C';
      copyBtn.classList.remove('is-copied');
    }
  }

  function syncCopiedCheckmarkForCurrent() {
    if (!copyBtn) return;
    const current = historyIndex >= 0 ? displayHistory[historyIndex] : null;
    const matches = isCopiedActive && current && current.key === copiedCoverKey;
    copyBtn.textContent = 'C';
    copyBtn.classList.toggle('is-copied', Boolean(matches));
  }

  // Leaving the dashboard window / tab is when the clipboard can no longer be guaranteed
  window.addEventListener('blur', clearCopiedCheckmark);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearCopiedCheckmark();
  });

  let cachedCoverPng = { url: '', blob: null };

  async function fetchRawCoverBlob(imageUrl) {
    if (imageUrl.startsWith('data:')) {
      const r = await fetch(imageUrl);
      return r.blob();
    }
    // 1) Try GoDaddy CORS-safe imageProxy first
    let lastErr = '';
    try {
      const proxyRes = await fetch(`${proxyUrl}?imageProxy=${encodeURIComponent(imageUrl)}`, { mode: 'cors' });
      const ct = (proxyRes.headers.get('content-type') || '').toLowerCase();
      if (proxyRes.ok && !ct.includes('json') && !ct.includes('text/html')) {
        return await proxyRes.blob();
      }
      lastErr = `imageProxy HTTP ${proxyRes.status} (${ct || 'no content-type'})`;
    } catch (e) {
      lastErr = `imageProxy network error: ${e?.message || e}`;
    }

    // 2) Fallback: try direct CORS fetch from CDN
    try {
      const directRes = await fetch(imageUrl, { mode: 'cors' });
      if (directRes.ok) {
        return await directRes.blob();
      }
      lastErr += ` | direct HTTP ${directRes.status}`;
    } catch (e) {
      lastErr += ` | direct CORS blocked`;
    }

    throw new Error(lastErr || 'Unable to fetch cover image');
  }

  async function buildCurrentCoverPngBlob(imageUrl) {
    if (cachedCoverPng.url === imageUrl && cachedCoverPng.blob) {
      return cachedCoverPng.blob;
    }

    const rawBlob = await fetchRawCoverBlob(imageUrl);

    // Decode at full original natural resolution and encode as lossless PNG for clipboard
    const bmpUrl = URL.createObjectURL(rawBlob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = bmpUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 600;
      canvas.height = img.naturalHeight || 900;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encode failed'))), 'image/png');
      });
      cachedCoverPng = { url: imageUrl, blob: pngBlob };
      return pngBlob;
    } finally {
      URL.revokeObjectURL(bmpUrl);
    }
  }

  function warmCoverPngCache(imageUrl) {
    if (!imageUrl || cachedCoverPng.url === imageUrl) return;
    buildCurrentCoverPngBlob(imageUrl).catch(() => {});
  }

  async function copyCurrentCoverToClipboard() {
    if (!isHeroVisible || historyIndex < 0 || !displayHistory[historyIndex]) return;
    const current = displayHistory[historyIndex];
    if (!current.imageUrl) return;

    const markCopied = () => {
      isCopiedActive = true;
      copiedCoverKey = current.key;
      syncCopiedCheckmarkForCurrent();
    };

    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Image clipboard API unavailable in this browser context');
      }

      // If pre-warmed in memory, write synchronously in 0ms; otherwise pass Promise<Blob>
      // synchronously inside the click gesture so Safari & Chrome never expire permissions.
      const itemSource =
        cachedCoverPng.url === current.imageUrl && cachedCoverPng.blob
          ? cachedCoverPng.blob
          : buildCurrentCoverPngBlob(current.imageUrl);

      await navigator.clipboard.write([new ClipboardItem({ 'image/png': itemSource })]);
      console.log(`📋 Copied full-res comic cover image data to clipboard: ${current.label}`);
      markCopied();
    } catch (err) {
      try {
        const pngBlob = await buildCurrentCoverPngBlob(current.imageUrl);
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
        console.log(`📋 Copied full-res comic cover image data to clipboard: ${current.label}`);
        markCopied();
      } catch (err2) {
        const reason = err2?.message || err?.message || 'Unknown error';
        console.warn('📋 Full-res cover image copy failed:', reason, err, err2);
        if (copyBtn) {
          copyBtn.title = `Copy failed: ${reason}`;
        }
      }
    }
  }

  function blackballCurrentCover() {
    if (!isHeroVisible || historyIndex < 0 || !displayHistory[historyIndex]) return;
    const current = displayHistory[historyIndex];
    const status = getCoverStatus(current.key);
    if (status === 'liked' || status === 'loved') {
      console.log(`🛡️ Ignored blacklist click on ${status} comic cover: ${current.label} (${current.key})`);
      return;
    }
    blackballSet.add(current.key);
    whitelistMap.delete(current.key);
    superWhitelistMap.delete(current.key);
    saveBlackballLocal();
    saveWhitelistLocal();
    saveSuperWhitelistLocal();
    pushServerBlackball(current.key);
    pushServerSuperWhitelist('remove', current);
    pushServerWhitelist('remove', current);
    console.log(`🎱 Blackballed comic cover: ${current.label} (${current.key})`);

    if (blackballBtn) {
      blackballBtn.classList.remove('is-pulsing');
      void blackballBtn.offsetWidth;
      blackballBtn.classList.add('is-pulsing');
    }

    // Remove the blackballed cover from browsing history and immediately advance
    displayHistory.splice(historyIndex, 1);
    historyIndex = Math.min(historyIndex - 1, displayHistory.length - 1);
    syncNavButtons();
    loadCover({ random: true });
    scheduleAutoAdvance();
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepBackward();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepForward();
    });
  }

  if (seriesPrevBtn) {
    seriesPrevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepSeriesIssue(-1);
    });
  }

  if (seriesNextBtn) {
    seriesNextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepSeriesIssue(1);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyCurrentCoverToClipboard();
    });
  }

  if (whitelistBtn) {
    whitelistBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleWhitelistCurrentCover();
    });
  }

  if (blackballBtn) {
    blackballBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      blackballCurrentCover();
    });
  }

  // Console helpers for inspecting or managing blackballed & beloved comic covers
  if (typeof window !== 'undefined') {
    window.msdComicBlackball = {
      list: () => Array.from(blackballSet),
      remove: (key) => {
        const k = String(key);
        blackballSet.delete(k);
        saveBlackballLocal();
        pushServerBlackball(k, 'remove');
      },
      clear: () => {
        const all = Array.from(blackballSet);
        blackballSet.clear();
        saveBlackballLocal();
        all.forEach((k) => pushServerBlackball(k, 'remove'));
      }
    };
    window.msdComicWhitelist = {
      list: () => Array.from(whitelistMap.values()),
      remove: (key) => {
        const k = String(key);
        whitelistMap.delete(k);
        superWhitelistMap.delete(k);
        saveWhitelistLocal();
        saveSuperWhitelistLocal();
        pushServerSuperWhitelist('remove', { key: k });
        pushServerWhitelist('remove', { key: k });
        syncNavButtons();
      },
      clear: () => {
        const all = Array.from(whitelistMap.keys());
        whitelistMap.clear();
        superWhitelistMap.clear();
        saveWhitelistLocal();
        saveSuperWhitelistLocal();
        all.forEach((k) => {
          pushServerSuperWhitelist('remove', { key: k });
          pushServerWhitelist('remove', { key: k });
        });
        syncNavButtons();
      }
    };
    window.msdComicSuperWhitelist = {
      list: () => Array.from(superWhitelistMap.values()),
      remove: (key) => {
        const k = String(key);
        superWhitelistMap.delete(k);
        saveSuperWhitelistLocal();
        pushServerSuperWhitelist('remove', { key: k });
        syncNavButtons();
      },
      clear: () => {
        const all = Array.from(superWhitelistMap.keys());
        superWhitelistMap.clear();
        saveSuperWhitelistLocal();
        all.forEach((k) => pushServerSuperWhitelist('remove', { key: k }));
        syncNavButtons();
      }
    };
  }

  function stopTimerDot() {
    comicTimerDot.stop();
  }

  function startTimerDot(durationMs) {
    comicTimerDot.start(durationMs);
  }

  function scheduleAutoAdvance() {
    if (autoAdvanceTimerId) {
      clearInterval(autoAdvanceTimerId);
      autoAdvanceTimerId = null;
    }
    if (!isHeroVisible || !isAutoAdvanceOn || !autoAdvanceMs || autoAdvanceMs <= 0) {
      stopTimerDot();
      return;
    }
    startTimerDot(autoAdvanceMs);
    autoAdvanceTimerId = setInterval(() => {
      if (!isHeroVisible || !isAutoAdvanceOn || document.hidden || isLoadingCover) return;
      startTimerDot(autoAdvanceMs);
      loadCover({ random: true });
    }, autoAdvanceMs);
  }

  // Keep the auto-advance toggle label in sync with the JCV duration (e.g. '1 MINUTE', '2 MINUTES', '45 SECS')
  if (autoToggleLabel && autoAdvanceMs > 0) {
    const secs = Math.max(1, Math.round(autoAdvanceMs / 1000));
    if (secs % 60 === 0) {
      const mins = secs / 60;
      autoToggleLabel.textContent = `${mins} ${mins === 1 ? 'MINUTE' : 'MINUTES'}`;
    } else {
      autoToggleLabel.textContent = `${secs} ${secs === 1 ? 'SEC' : 'SECS'}`;
    }
  }

  function syncToggleUI() {
    if (heroToggleBtn) {
      heroToggleBtn.classList.toggle('is-on', isHeroVisible);
      heroToggleBtn.setAttribute('aria-checked', isHeroVisible ? 'true' : 'false');
    }
    if (autoToggleBtn) {
      autoToggleBtn.classList.toggle('is-on', isAutoAdvanceOn);
      autoToggleBtn.setAttribute('aria-checked', isAutoAdvanceOn ? 'true' : 'false');
    }
    if (greatToggleBtn) {
      greatToggleBtn.classList.remove('is-on', 'mode-all', 'mode-liked', 'mode-loved');
      greatToggleBtn.classList.add(`mode-${filterMode}`);
      greatToggleBtn.setAttribute('data-mode', filterMode);
    }
    if (modeLabelEl) {
      modeLabelEl.querySelectorAll('.msd-mode-opt').forEach((opt) => {
        opt.classList.toggle('is-active', opt.dataset.mode === filterMode);
      });
    }
  }

  function setAutoAdvance(on, { persist = true } = {}) {
    isAutoAdvanceOn = Boolean(on);
    syncToggleUI();
    try {
      localStorage.setItem(STORAGE_KEY_AUTO, isAutoAdvanceOn ? '1' : '0');
    } catch (_) {}
    if (persist && persistLayout) {
      saveLayoutPrefs({ comicAuto: isAutoAdvanceOn });
    }
    scheduleAutoAdvance();
  }

  function setFilterMode(mode, { persist = true } = {}) {
    const next = mode === 'liked' || mode === 'loved' ? mode : 'all';
    if (next === filterMode) return;
    filterMode = next;
    syncToggleUI();
    try {
      localStorage.setItem(STORAGE_KEY_MODE, filterMode);
    } catch (_) {}
    if (persist && persistLayout) {
      nextComicSaveCloud = true;
      saveLayoutPrefs({ comicMode: filterMode });
    }
    if (isHeroVisible) {
      loadCover({ random: true });
      scheduleAutoAdvance();
    }
  }

  function cycleFilterMode() {
    const order = ['all', 'liked', 'loved'];
    const next = order[(order.indexOf(filterMode) + 1) % order.length];
    setFilterMode(next);
  }

  function setHeroVisible(visible, { immediate = false, persist = true } = {}) {
    isHeroVisible = Boolean(visible);
    syncToggleUI();
    try {
      localStorage.setItem(STORAGE_KEY_VISIBLE, isHeroVisible ? '1' : '0');
    } catch (_) {}
    if (persist && persistLayout) {
      saveLayoutPrefs({ comicVisible: isHeroVisible });
    }

    if (hideTimerId) {
      clearTimeout(hideTimerId);
      hideTimerId = null;
    }

    if (isHeroVisible) {
      cellEl.classList.remove('is-hidden');
      cellEl.setAttribute('aria-hidden', 'false');
      if (immediate) {
        cellEl.classList.add('is-visible');
      } else {
        void cellEl.offsetWidth;
        requestAnimationFrame(() => {
          cellEl.classList.add('is-visible');
          syncComicGridRowSpan();
        });
      }
      if (typeof onLayoutChange === 'function') onLayoutChange();
      if (!hasShownInitial && curatedSeries.length > 0) {
        loadCover({ random: false, offset: currentSeedOffset });
      }
      scheduleAutoAdvance();
    } else {
      scheduleAutoAdvance(); // pauses timer while hidden
      cellEl.setAttribute('aria-hidden', 'true');
      cellEl.classList.remove('is-visible');
      if (immediate) {
        cellEl.classList.add('is-hidden');
        if (typeof onLayoutChange === 'function') onLayoutChange();
      } else {
        hideTimerId = setTimeout(() => {
          cellEl.classList.add('is-hidden');
          hideTimerId = null;
          if (typeof onLayoutChange === 'function') onLayoutChange();
        }, 680);
      }
    }
  }

  if (heroToggleBtn) {
    heroToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setHeroVisible(!isHeroVisible);
    });
  }
  if (heroToggleRow) {
    heroToggleRow.addEventListener('click', (e) => {
      if (e.target === heroToggleBtn || heroToggleBtn?.contains(e.target)) return;
      e.stopPropagation();
      setHeroVisible(!isHeroVisible);
    });
  }

  if (autoToggleBtn) {
    autoToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setAutoAdvance(!isAutoAdvanceOn);
    });
  }
  if (autoToggleRow) {
    autoToggleRow.addEventListener('click', (e) => {
      if (e.target === autoToggleBtn || autoToggleBtn?.contains(e.target)) return;
      e.stopPropagation();
      setAutoAdvance(!isAutoAdvanceOn);
    });
  }

  if (greatToggleBtn) {
    greatToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleFilterMode();
    });
  }
  if (modeLabelEl) {
    modeLabelEl.querySelectorAll('.msd-mode-opt').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        if (opt.dataset.mode) setFilterMode(opt.dataset.mode);
      });
    });
  }
  if (greatToggleRow) {
    greatToggleRow.addEventListener('click', (e) => {
      if (e.target === greatToggleBtn || greatToggleBtn?.contains(e.target)) return;
      if (e.target?.closest?.('.msd-mode-opt')) return;
      e.stopPropagation();
      cycleFilterMode();
    });
  }

  async function bootstrap() {
    setHeroVisible(isHeroVisible, { immediate: true, persist: false });
    syncNavButtons();
    await syncServerLists();

    try {
      const fetches = [
        fetch(`${jsonUrl}?_t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
      ];
      if (sfMagEnabled && sfMagJsonUrl) {
        fetches.push(
          fetch(`${sfMagJsonUrl}?_t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
        );
      }
      const [comicRes, sfRes] = await Promise.allSettled(fetches);
      const comicSeries = comicRes.status === 'fulfilled' && Array.isArray(comicRes.value?.series) ? comicRes.value.series : [];
      const rawSfSeries = sfRes?.status === 'fulfilled' && Array.isArray(sfRes.value?.series) ? sfRes.value.series : [];
      const maxOmniYr   = Number(omniMaxYear) || 1995;
      const sfSeries    = rawSfSeries
        .map((s) => {
          if (String(s?.title || '').trim().toLowerCase() === 'omni' && Array.isArray(s.issues)) {
            const trimmed = s.issues.filter((it) => {
              const yr = parseInt(String(it?.date || '').slice(0, 4), 10);
              return Number.isNaN(yr) || yr <= maxOmniYr;
            });
            return { ...s, issues: trimmed, endIssue: trimmed.length };
          }
          return s;
        })
        .filter((s) => !s.isSfMagazine || (Array.isArray(s.issues) && s.issues.length > 0));
      curatedSeries = sortSeriesAlphabetically([...comicSeries, ...sfSeries]);
      console.log(
        `📚 MSD Cover Pool (${comicSeries.length} Comic series + ${sfSeries.length} Sci-Fi Magazine series [1955–1980], alphabetical)`
      );
    } catch (err) {
      console.warn('📚 Could not load cover catalogs:', err);
    }

    if (curatedSeries.length === 0) {
      curatedSeries = [{ title: 'Action Comics', publisher: 'DC', startYear: 1938, startIssue: 250, endIssue: 500 }];
    }

    if (isHeroVisible) {
      let resumedSaved = false;
      if (persistLayout) {
        const savedLast = getLayoutPrefs().comicLast;
        const okForMode =
          savedLast &&
          savedLast.key &&
          !/^m[eé]tal\s+hurlant#/i.test(String(savedLast.key).trim()) &&
          savedLast.imageUrl &&
          !blackballSet.has(savedLast.key) &&
          (filterMode === 'all' ||
            (filterMode === 'liked' && (whitelistMap.has(savedLast.key) || superWhitelistMap.has(savedLast.key))) ||
            (filterMode === 'loved' && superWhitelistMap.has(savedLast.key)));
        if (okForMode) {
          const savedSlug = makeCustomSlugFromKey(savedLast.key);
          const resolvedSavedUrl =
            proxyUrl && savedSlug && customCoverSlugs.has(savedSlug) && !String(savedLast.imageUrl).includes('customImage=')
              ? `${proxyUrl}?customImage=${encodeURIComponent(savedSlug)}`
              : savedLast.imageUrl;
          isLoadingCover = true;
          try {
            const shown = await displayCoverWithColorShift(resolvedSavedUrl, savedLast.label || '');
            if (shown) {
              lastSavedComicKey = savedLast.key;
              lastSavedComicUrl = resolvedSavedUrl;
              displayHistory = [{ key: savedLast.key, label: savedLast.label || '', imageUrl: resolvedSavedUrl }];
              historyIndex = 0;
              resumedSaved = true;
            }
          } finally {
            isLoadingCover = false;
            syncNavButtons();
          }
        }
      }
      if (!resumedSaved) {
        await loadCover({ random: false, offset: currentSeedOffset });
      }
      scheduleAutoAdvance();
    }

    if (persistLayout) {
      onLayoutPrefsSync(async (cloudLayout) => {
        if (!cloudLayout) return;
        const cloudSz = cloudLayout.comicSize === '4x6' ? '4x8' : cloudLayout.comicSize;
        if (['1x2', '2x4', '3x6', '4x8'].includes(cloudSz) && cloudSz !== getCurrentComicSize()) {
          setComicSize(cloudSz, { persist: false });
        }
        if (typeof cloudLayout.comicVisible === 'boolean' && cloudLayout.comicVisible !== isHeroVisible) {
          setHeroVisible(cloudLayout.comicVisible, { persist: false });
        }
        if (typeof cloudLayout.comicAuto === 'boolean' && cloudLayout.comicAuto !== isAutoAdvanceOn) {
          setAutoAdvance(cloudLayout.comicAuto, { persist: false });
        }
        if (['all', 'liked', 'loved'].includes(cloudLayout.comicMode) && cloudLayout.comicMode !== filterMode) {
          filterMode = cloudLayout.comicMode;
          syncToggleUI();
          try { localStorage.setItem(STORAGE_KEY_MODE, filterMode); } catch (_) {}
          scheduleAutoAdvance();
        }
        const cl = cloudLayout.comicLast;
        const curKey = historyIndex >= 0 && displayHistory[historyIndex] ? displayHistory[historyIndex].key : '';
        if (isHeroVisible && !isLoadingCover && cl?.key && cl?.imageUrl && cl.key !== curKey && !blackballSet.has(cl.key)) {
          isLoadingCover = true;
          try {
            const shown = await displayCoverWithColorShift(cl.imageUrl, cl.label || '');
            if (shown) {
              lastSavedComicKey = cl.key;
              displayHistory.push({ key: cl.key, label: cl.label || '', imageUrl: cl.imageUrl });
              if (displayHistory.length > 60) displayHistory = displayHistory.slice(-60);
              historyIndex = displayHistory.length - 1;
            }
          } finally {
            isLoadingCover = false;
            syncNavButtons();
          }
        }
      });
    }
  }

  // ── GoDaddy Custom Cover Remaster Workflow (Download → Photoshop → Drag & Drop) ──
  const splitCurrentTitleAndIssue = () => {
    const current = historyIndex >= 0 ? displayHistory[historyIndex] : null;
    if (!current || !current.key) return null;
    const hashIdx = String(current.key).lastIndexOf('#');
    if (hashIdx <= 0) return null;
    const rawTitle = String(current.key).slice(0, hashIdx).trim();
    const rawIssue = String(current.key).slice(hashIdx + 1).trim();
    if (!rawTitle || !rawIssue) return null;
    const parsed = parseSeriesAndIssue(current.key);
    const niceTitle = parsed?.series?.title || rawTitle;
    const slug = `${niceTitle}_${rawIssue}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return { current, title: niceTitle, issue: rawIssue, slug };
  };

  // Inject subtle remastered dot, hover action pill (↓ / ↑ / ↺), drag-drop overlay & toast
  const remasterDotEl = document.createElement('span');
  remasterDotEl.className = 'msd-comic-remaster-dot';
  remasterDotEl.title = 'GoDaddy Remastered Cover';
  moduleEl.appendChild(remasterDotEl);

  const remasterBarEl = document.createElement('div');
  remasterBarEl.className = 'msd-comic-remaster-bar';
  remasterBarEl.innerHTML = `
    <button type="button" class="msd-comic-rm-btn is-dl" title="Download cover for Photoshop (ideal: 1000×1440 JPG)">&#8595;</button>
    <button type="button" class="msd-comic-rm-btn is-ul" title="Upload remastered JPG / PNG to GoDaddy (or drag & drop onto cover)">&#8593;</button>
    <button type="button" class="msd-comic-rm-btn is-rv" title="Revert to original Comic Vine scan">&#8634;</button>
  `;
  moduleEl.appendChild(remasterBarEl);

  const remasterFileInput = document.createElement('input');
  remasterFileInput.type = 'file';
  remasterFileInput.accept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
  remasterFileInput.style.display = 'none';
  moduleEl.appendChild(remasterFileInput);

  const dropOverlayEl = document.createElement('div');
  dropOverlayEl.className = 'msd-comic-drop-overlay';
  dropOverlayEl.innerHTML = `
    <div class="msd-comic-drop-inner">
      <div class="msd-comic-drop-title">DROP JPG / PNG TO REMASTER</div>
      <div class="msd-comic-drop-sub"></div>
    </div>
  `;
  moduleEl.appendChild(dropOverlayEl);

  const remasterToastEl = document.createElement('div');
  remasterToastEl.className = 'msd-comic-remaster-toast';
  moduleEl.appendChild(remasterToastEl);

  let toastTimerId = null;
  const showRemasterToast = (msg, isError = false) => {
    remasterToastEl.textContent = msg;
    remasterToastEl.classList.toggle('is-error', isError);
    remasterToastEl.classList.add('is-shown');
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      remasterToastEl.classList.remove('is-shown');
      toastTimerId = null;
    }, 2800);
  };

  const downloadCurrentCover = async () => {
    const info = splitCurrentTitleAndIssue();
    if (!info || !info.current.imageUrl) return;
    const srcUrl = info.current.imageUrl;
    const fetchUrl = srcUrl.includes('customImage=')
      ? srcUrl
      : `${proxyUrl}?imageProxy=${encodeURIComponent(srcUrl)}`;
    try {
      showRemasterToast('DOWNLOADING...');
      const res = await fetch(fetchUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `msd-comic-${info.slug}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      showRemasterToast(`SAVED msd-comic-${info.slug}.${ext}`);
    } catch (err) {
      showRemasterToast('DOWNLOAD FAILED', true);
    }
  };

  const uploadRemasteredCover = async (file) => {
    const info = splitCurrentTitleAndIssue();
    if (!info || !file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name || '')) {
      showRemasterToast('PLEASE USE JPG OR PNG', true);
      return;
    }
    try {
      showRemasterToast('UPLOADING TO GODADDY...');
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', info.title);
      fd.append('issue', info.issue);
      const res = await fetch(`${proxyUrl}?customCover=upload`, {
        method: 'POST',
        body: fd
      });
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.imageUrl) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      const newUrl = json.imageUrl;
      if (info.slug) customCoverSlugs.add(info.slug);
      info.current.imageUrl = newUrl;
      if (whitelistMap.has(info.current.key)) {
        whitelistMap.set(info.current.key, { ...whitelistMap.get(info.current.key), imageUrl: newUrl });
        saveWhitelistLocal();
      }
      if (superWhitelistMap.has(info.current.key)) {
        superWhitelistMap.set(info.current.key, { ...superWhitelistMap.get(info.current.key), imageUrl: newUrl });
        saveSuperWhitelistLocal();
      }
      await displayCoverWithColorShift(newUrl, info.current.label);
      nextComicSaveCloud = true;
      syncNavButtons();
      const dims = json.width && json.height ? ` · ${json.width}×${json.height}` : '';
      showRemasterToast(`REMASTERED${dims}`);
    } catch (err) {
      showRemasterToast(err?.message ? String(err.message).toUpperCase().slice(0, 38) : 'UPLOAD FAILED', true);
    }
  };

  const revertRemasteredCover = async () => {
    const info = splitCurrentTitleAndIssue();
    if (!info) return;
    try {
      showRemasterToast('REVERTING...');
      const qs = new URLSearchParams({ customCover: 'delete', title: info.title, issue: info.issue });
      const res = await fetch(`${proxyUrl}?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      if (info.slug) customCoverSlugs.delete(info.slug);

      // Re-fetch original Comic Vine URL from GoDaddy cache (0 API calls)
      const parsed = parseSeriesAndIssue(info.current.key);
      if (parsed?.series) {
        const fresh = await fetchIssueFromProxy(parsed.series, info.issue, { allowFallback: false });
        if (fresh?.imageUrl) {
          info.current.imageUrl = fresh.imageUrl;
          await displayCoverWithColorShift(fresh.imageUrl, info.current.label);
        }
      }
      nextComicSaveCloud = true;
      syncNavButtons();
      showRemasterToast('REVERTED TO ORIGINAL');
    } catch (err) {
      showRemasterToast('REVERT FAILED', true);
    }
  };

  remasterBarEl.addEventListener('click', (e) => e.stopPropagation());
  remasterBarEl.querySelector('.is-dl')?.addEventListener('click', (e) => {
    e.stopPropagation();
    downloadCurrentCover();
  });
  remasterBarEl.querySelector('.is-ul')?.addEventListener('click', (e) => {
    e.stopPropagation();
    remasterFileInput.value = '';
    remasterFileInput.click();
  });
  remasterBarEl.querySelector('.is-rv')?.addEventListener('click', (e) => {
    e.stopPropagation();
    revertRemasteredCover();
  });
  remasterFileInput.addEventListener('change', () => {
    const file = remasterFileInput.files && remasterFileInput.files[0];
    if (file) uploadRemasteredCover(file);
  });

  // Drag-and-drop JPG/PNG directly onto the Comic Cover card
  let dragDepth = 0;
  moduleEl.addEventListener('dragenter', (e) => {
    if (!isHeroVisible) return;
    e.preventDefault();
    dragDepth++;
    const info = splitCurrentTitleAndIssue();
    const subEl = dropOverlayEl.querySelector('.msd-comic-drop-sub');
    if (subEl) subEl.textContent = info ? `${info.title.toUpperCase()} #${info.issue}` : '';
    moduleEl.classList.add('is-drag-over');
  });
  moduleEl.addEventListener('dragover', (e) => {
    if (!isHeroVisible) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  moduleEl.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      moduleEl.classList.remove('is-drag-over');
    }
  });
  moduleEl.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth = 0;
    moduleEl.classList.remove('is-drag-over');
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadRemasteredCover(file);
  });

  // Click cover image to cycle size: Desktop 1x2 -> 2x4 -> 3x6 -> 4x8 -> 1x2; Mobile 1x2 <-> 2x4
  moduleEl.addEventListener('click', (e) => {
    if (!isHeroVisible) return;
    e.stopPropagation();
    cycleComicSize();
  });

  // Click title underneath to step immediately to the next comic cover (matches Paperback & World Cam)
  if (titleEl) {
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isHeroVisible) stepForward();
    });
  }

  syncComicSizeTooltips();

  // Re-sync cloud lists whenever returning to an already-open tab from another device
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncServerLists();
      }
    });
  }

  // Re-sync dense grid row span whenever the image loads or window resizes
  imgEl.addEventListener('load', syncComicGridRowSpan);
  window.addEventListener('resize', syncComicGridRowSpan);

  bootstrap();

  return {
    nextCover: stepForward,
    prevCover: stepBackward,
    blackballCurrentCover,
    setHeroVisible
  };
}
