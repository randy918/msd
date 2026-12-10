// =============================================================================
// ⚙️ VITE.CONFIG.JS - MSD (Misc Services Dashboard) Build & Passive Versioning
// Version: 1a
// Last Updated: 2026-11-21 01:50 pm
// =============================================================================

import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';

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
function incrementVersionNumber(context = 'build') {
  const msdJsPath = resolve(__dirname, 'js/msd.js');
  const htmlPath = resolve(__dirname, 'index.html');

  if (!fs.existsSync(msdJsPath)) return;

  // 1. Read and update js/msd.js
  let msdContent = fs.readFileSync(msdJsPath, 'utf8');
  const versionRegex = /(const\s+VERSION_NUMBER\s*=\s*['"])(\d+[-.]?[a-z]?)(['"]\s*;)/i;
  const dateRegex = /(const\s+VERSION_DATE\s*=\s*['"])([^'"]*)(['"]\s*;)/;
  const match = msdContent.match(versionRegex);

  if (match) {
    const currentVersion = match[2];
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
        const forbidden = ['cache', 'api', 'whitelist.json', 'super-whitelist.json', 'blackball.json', '.DS_Store'];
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

export default defineConfig({
  base: './',
  plugins: [passiveVersioningPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    }
  }
});
