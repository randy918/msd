// =============================================================================
// ⚙️ VITE.CONFIG.JS - MSD (Misc Services Dashboard) Build & Passive Versioning
// Version: 1a
// Last Updated: 2026-11-21 01:50 pm
// =============================================================================

import { defineConfig } from 'vite';
import { resolve, relative } from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Stamp file storing the normalized SHA-256 fingerprint of project sources at the last version bump.
// Stored inside node_modules/.cache/ so both sandboxed verification builds and local `npm run build`
// share the exact same stamp without cluttering the workspace root or dist/.
function getVersionSourceHashPath() {
  const cacheDir = resolve(__dirname, 'node_modules', '.cache');
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    return resolve(cacheDir, 'msd-version-source-hash');
  } catch (_) {
    return resolve(__dirname, '.version-source-hash');
  }
}

// Compute a deterministic SHA-256 hash of MSD source inputs while normalizing self-mutating version fields
// so repeated builds or localhost startups without actual code/data/asset edits keep the same version number.
function computeProjectSourceHash() {
  const hash = crypto.createHash('sha256');

  const normalizeContent = (relPath, rawText) => {
    if (relPath === 'js/msd.js') {
      return rawText
        .replace(/(const\s+VERSION_NUMBER\s*=\s*['"])([^'"]*)(['"]\s*;)/i, '$1__MSD_VER__$3')
        .replace(/(const\s+VERSION_DATE\s*=\s*['"])([^'"]*)(['"]\s*;)/, '$1__MSD_DATE__$3');
    }
    if (relPath === 'index.html') {
      return rawText
        .replace(/(<span id="msdVersionValue" class="msd-version-value"[^>]*>)([^<]*)(<\/span>)/i, '$1__MSD_VER__$3')
        .replace(/<title>[^<]*MSD[^<]*<\/title>/i, '<title>__MSD_VER__ MSD</title>');
    }
    return rawText;
  };

  const hashSingleTextFile = (absPath) => {
    if (!fs.existsSync(absPath)) return;
    const relPath = relative(__dirname, absPath).replace(/\\/g, '/');
    const content = normalizeContent(relPath, fs.readFileSync(absPath, 'utf8'));
    hash.update(`FILE:${relPath}\n`);
    hash.update(content);
    hash.update('\n');
  };

  const walkDir = (dirAbs, mode = 'content') => {
    if (!fs.existsSync(dirAbs)) return;
    const entries = fs.readdirSync(dirAbs, { withFileTypes: true })
      .filter((e) => e.name !== '.DS_Store')
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = resolve(dirAbs, entry.name);
      if (entry.isDirectory()) {
        walkDir(fullPath, mode);
      } else if (entry.isFile()) {
        const relPath = relative(__dirname, fullPath).replace(/\\/g, '/');
        if (mode === 'stat') {
          const st = fs.statSync(fullPath);
          hash.update(`ASSET:${relPath}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
        } else {
          const text = normalizeContent(relPath, fs.readFileSync(fullPath, 'utf8'));
          hash.update(`FILE:${relPath}\n`);
          hash.update(text);
          hash.update('\n');
        }
      }
    }
  };

  for (const topFile of ['index.html', 'vite.config.js', 'package.json']) {
    hashSingleTextFile(resolve(__dirname, topFile));
  }
  for (const codeDir of ['js', 'css', 'public', 'godaddy']) {
    walkDir(resolve(__dirname, codeDir), 'content');
  }
  for (const assetDir of ['img', 'fonts']) {
    walkDir(resolve(__dirname, assetDir), 'stat');
  }

  return hash.digest('hex');
}

// Helper function to create Version_<number>.txt in dist/
function updateDistVersionFile(version) {
  const distDir = resolve(__dirname, 'dist');
  if (!fs.existsSync(distDir)) return;

  try {
    const files = fs.readdirSync(distDir);
    for (const file of files) {
      if (/^Version_.*\.txt$/i.test(file)) {
        fs.unlinkSync(resolve(distDir, file));
      }
    }
    const versionFilePath = resolve(distDir, `Version_${version}.txt`);
    fs.writeFileSync(versionFilePath, `Version: ${version}\n`, 'utf8');
    console.log(`[Passive Versioning] Updated dist version file: Version_${version}.txt\n`);
  } catch (err) {
    console.warn('[Passive Versioning] Could not write dist version file:', err.message);
  }
}

// Helper to get local calendar date as YYYY-MM-DD
function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Helper to step version:
// - Same calendar day: 1a -> 1b -> ... -> 1z -> 2-a -> 2-b ... (hyphen denotes same-day rollover past z, avoiding multiple periods in filenames)
// - New calendar day (regardless of how many days passed): 1k -> 2a, or 2-c -> 3a
function getNextAlphanumericVersion(verStr, isNewDay = false) {
  const match = String(verStr).match(/^(\d+)([-]?|\.)([a-z])$/i);
  if (!match) return '1a';
  const num = parseInt(match[1], 10);
  const sep = match[2] ? '-' : ''; // '-' if already in a same-day rollover group, '' otherwise
  const letter = match[3].toLowerCase();
  if (isNewDay) {
    return `${num + 1}a`;
  }
  if (letter === 'z') {
    return `${num + 1}-a`;
  }
  const nextLetter = String.fromCharCode(letter.charCodeAt(0) + 1);
  return `${num}${sep}${nextLetter}`;
}

// Helper function to increment version number in js/msd.js and index.html
// Only increments when actual project source files have changed since the last bump.
function incrementVersionNumber(context = 'build') {
  const msdJsPath = resolve(__dirname, 'js/msd.js');
  const htmlPath = resolve(__dirname, 'index.html');

  if (!fs.existsSync(msdJsPath)) return;

  // 1. Read js/msd.js and check normalized source fingerprint against last bump
  let msdContent = fs.readFileSync(msdJsPath, 'utf8');
  const versionRegex = /(const\s+VERSION_NUMBER\s*=\s*['"])(\d+[-.]?[a-z]?)(['"]\s*;)/i;
  const dateRegex = /(const\s+VERSION_DATE\s*=\s*['"])([^'"]*)(['"]\s*;)/;
  const match = msdContent.match(versionRegex);

  if (match) {
    const currentVersion = match[2];
    const hashFilePath = getVersionSourceHashPath();
    const currentSourceHash = computeProjectSourceHash();
    let lastSourceHash = '';
    try {
      if (fs.existsSync(hashFilePath)) {
        lastSourceHash = fs.readFileSync(hashFilePath, 'utf8').trim();
      }
    } catch (_) {
      lastSourceHash = '';
    }

    if (lastSourceHash && lastSourceHash === currentSourceHash) {
      // Ensure index.html static version text and <title> stay aligned with currentVersion
      if (fs.existsSync(htmlPath)) {
        const htmlOrig = fs.readFileSync(htmlPath, 'utf8');
        const htmlSynced = htmlOrig
          .replace(
            /(<span id="msdVersionValue" class="msd-version-value"[^>]*>)([^<]*)(<\/span>)/i,
            `$1${currentVersion}$3`
          )
          .replace(
            /<title>[^<]*MSD[^<]*<\/title>/i,
            `<title>${currentVersion} MSD</title>`
          );
        if (htmlSynced !== htmlOrig) {
          fs.writeFileSync(htmlPath, htmlSynced, 'utf8');
        }
      }
      console.log(`\n[Passive Versioning - ${context}] Source unchanged since ${currentVersion} — keeping version ${currentVersion}\n`);
      return currentVersion;
    }

    const todayStr = getLocalTodayString();
    const dateMatch = msdContent.match(dateRegex);
    const lastDateStr = dateMatch ? dateMatch[2] : todayStr;
    const isNewDay = lastDateStr !== todayStr;

    const nextVersion = getNextAlphanumericVersion(currentVersion, isNewDay);

    msdContent = msdContent.replace(versionRegex, `$1${nextVersion}$3`);
    if (dateMatch) {
      msdContent = msdContent.replace(dateRegex, `$1${todayStr}$3`);
    }
    fs.writeFileSync(msdJsPath, msdContent, 'utf8');
    console.log(`\n[Passive Versioning - ${context}] Incremented version to ${nextVersion} (${isNewDay ? 'new coding day' : 'same day'}) in js/msd.js`);

    // 2. Read and update index.html static version text and <title>
    if (fs.existsSync(htmlPath)) {
      let htmlContent = fs.readFileSync(htmlPath, 'utf8');
      htmlContent = htmlContent.replace(
        /(<span id="msdVersionValue" class="msd-version-value"[^>]*>)([^<]*)(<\/span>)/i,
        `$1${nextVersion}$3`
      );
      htmlContent = htmlContent.replace(
        /<title>[^<]*MSD[^<]*<\/title>/i,
        `<title>${nextVersion} MSD</title>`
      );
      fs.writeFileSync(htmlPath, htmlContent, 'utf8');
    }

    // 3. Persist post-write normalized source fingerprint so consecutive builds keep nextVersion
    try {
      fs.writeFileSync(hashFilePath, `${computeProjectSourceHash()}\n`, 'utf8');
    } catch (err) {
      console.warn('[Passive Versioning] Could not save source hash:', err.message);
    }

    console.log(`[Passive Versioning - ${context}] Updated index.html static version module and title to ${nextVersion}\n`);
    return nextVersion;
  }
}

// Custom plugin to increment the version number passively on build and on localhost session start
const passiveVersioningPlugin = () => {
  let isBuild = false;

  return {
    name: 'passive-versioning',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    configureServer(server) {
      incrementVersionNumber('localhost session');
      const ytDurationMemCache = new Map();

      server.middlewares.use('/__msd_yt_dur', async (req, res) => {
        try {
          const parsed = new URL(req.url || '', 'http://localhost');
          const vid = String(parsed.searchParams.get('v') || '')
            .replace(/[^A-Za-z0-9_-]/g, '')
            .slice(0, 11);
          if (vid.length !== 11) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'Invalid videoId' }));
            return;
          }
          if (ytDurationMemCache.has(vid)) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify({ ok: true, videoId: vid, durationSec: ytDurationMemCache.get(vid) }));
            return;
          }
          const r = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&hl=en`, {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
            }
          });
          let durSec = 0;
          if (r.ok) {
            const html = await r.text();
            const m1 = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
            const m2 = html.match(/"approxDurationMs"\s*:\s*"(\d+)"/);
            const m3 = html.match(/itemprop="duration"\s+content="PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/i);
            if (m1 && Number(m1[1]) > 0) {
              durSec = parseInt(m1[1], 10);
            } else if (m2 && Number(m2[1]) >= 1000) {
              durSec = Math.round(parseInt(m2[1], 10) / 1000);
            } else if (m3) {
              const h = parseInt(m3[1] || '0', 10);
              const min = parseInt(m3[2] || '0', 10);
              const sec = parseInt(m3[3] || '0', 10);
              durSec = h * 3600 + min * 60 + sec;
            }
          }
          if (durSec > 0) ytDurationMemCache.set(vid, durSec);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: durSec > 0, videoId: vid, durationSec: durSec }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
        }
      });

      server.middlewares.use('/__msd_yt_rss', async (req, res) => {
        try {
          const parsed = new URL(req.url || '', 'http://localhost');
          const cid = String(parsed.searchParams.get('channel_id') || '')
            .replace(/[^A-Za-z0-9_-]/g, '')
            .slice(0, 40);
          if (!cid) {
            res.statusCode = 400;
            res.end('Missing channel_id');
            return;
          }
          const urls = [];
          if (/^UC[A-Za-z0-9_-]{22}$/.test(cid)) {
            urls.push(`https://www.youtube.com/feeds/videos.xml?playlist_id=UU${cid.slice(2)}&_t=${Date.now()}`);
          }
          urls.push(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}&_t=${Date.now()}`);
          let xml = '';
          for (const u of urls) {
            const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (MSD-Local-Dev)' } });
            if (r.ok) {
              const t = await r.text();
              if (t.includes('<feed')) {
                xml = t;
                break;
              }
            }
          }
          if (!xml) {
            res.statusCode = 502;
            res.end('Upstream RSS fetch failed');
            return;
          }
          res.setHeader('Content-Type', 'application/atom+xml; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.statusCode = 200;
          res.end(xml);
        } catch (err) {
          res.statusCode = 500;
          res.end(String(err?.message || err));
        }
      });
    },
    buildStart() {
      if (isBuild) {
        incrementVersionNumber('dist build');
      }
    },
    transformIndexHtml(html) {
      const msdJsPath = resolve(__dirname, 'js/msd.js');
      if (fs.existsSync(msdJsPath)) {
        const content = fs.readFileSync(msdJsPath, 'utf8');
        const match = content.match(/const\s+VERSION_NUMBER\s*=\s*['"]([^'"]+)['"]/);
        if (match) {
          return html
            .replace(/<title>[^<]*MSD[^<]*<\/title>/i, `<title>${match[1]} MSD</title>`)
            .replace(/(<span id="msdVersionValue" class="msd-version-value"[^>]*>)([^<]*)(<\/span>)/i, `$1${match[1]}$3`);
        }
      }
      return html;
    },
    closeBundle() {
      if (isBuild) {
        const distDir = resolve(__dirname, 'dist');
        // Safety guard: never allow live server data (cache, PHP proxies, whitelists, blackball) or .DS_Store in dist/
        const forbidden = ['cache', 'api', 'whitelist.json', 'super-whitelist.json', 'blackball.json', '.DS_Store', '.version-source-hash'];
        for (const name of forbidden) {
          const target = resolve(distDir, name);
          if (fs.existsSync(target)) {
            fs.rmSync(target, { recursive: true, force: true });
          }
        }
        if (fs.existsSync(distDir)) {
          for (const file of fs.readdirSync(distDir)) {
            if (/\.php$/i.test(file)) {
              fs.rmSync(resolve(distDir, file), { force: true });
            }
          }
        }

        const msdJsPath = resolve(__dirname, 'js/msd.js');
        if (fs.existsSync(msdJsPath)) {
          const content = fs.readFileSync(msdJsPath, 'utf8');
          const match = content.match(/const\s+VERSION_NUMBER\s*=\s*['"]([^'"]+)['"]/);
          if (match) {
            updateDistVersionFile(match[1]);
          }
        }
      }
    }
  };
};

// Automatically sync public/data/<name>.json from img/<name>/ on every build, dev start,
// and dev-server request/fs change so dropping/removing images in img/panels/ or img/pictures/
// passively updates the PANELS and PICTURES cells.
const GALLERY_CATALOGS = [
  { dirName: 'panels', jsonKey: 'panels', label: 'Panels' },
  { dirName: 'pictures', jsonKey: 'pictures', label: 'Pictures' }
];

function syncGalleryCatalog({ dirName, jsonKey, label }) {
  const galleryDir = resolve(__dirname, 'img', dirName);
  const outPath = resolve(__dirname, 'public', 'data', `${dirName}.json`);
  if (!fs.existsSync(galleryDir)) return;
  const files = fs
    .readdirSync(galleryDir)
    .filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f) && !f.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  const nextJson = JSON.stringify({ [jsonKey]: files.map((f) => `./img/${dirName}/${f}`) }, null, 2);
  const prevJson = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (prevJson.trim() !== nextJson.trim()) {
    fs.mkdirSync(resolve(__dirname, 'public', 'data'), { recursive: true });
    fs.writeFileSync(outPath, nextJson + '\n', 'utf8');
    console.log(`[${label} Catalog] Synced ${files.length} image(s) -> public/data/${dirName}.json`);
  }
}

function syncAllGalleryCatalogs() {
  for (const cfg of GALLERY_CATALOGS) {
    syncGalleryCatalog(cfg);
  }
}

const syncPanelsCatalogPlugin = () => ({
  name: 'msd-sync-panels-catalog',
  buildStart() {
    syncAllGalleryCatalogs();
  },
  configureServer(server) {
    syncAllGalleryCatalogs();
    for (const cfg of GALLERY_CATALOGS) {
      const galleryDir = resolve(__dirname, 'img', cfg.dirName);
      if (fs.existsSync(galleryDir)) {
        let debounceTimer = null;
        try {
          fs.watch(galleryDir, () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => syncGalleryCatalog(cfg), 150);
          });
        } catch (_) {}
      }
    }
    server.middlewares.use((req, _res, next) => {
      const reqUrl = (req.url || '').split('?')[0];
      for (const cfg of GALLERY_CATALOGS) {
        if (reqUrl.endsWith(`/data/${cfg.dirName}.json`)) {
          syncGalleryCatalog(cfg);
          break;
        }
      }
      next();
    });
  }
});

export default defineConfig({
  base: './',
  plugins: [syncPanelsCatalogPlugin(), passiveVersioningPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    }
  }
});
