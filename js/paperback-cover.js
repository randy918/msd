// =============================================================================
// 📚 PAPERBACK-COVER.JS - 1x2 Tall Late-70s Mass-Market Paperback Test Cell
// Standalone category (separate from Comics) starting with verified flat
// 1975–1980 Del Rey SF & Fantasy paperback covers (public/data/delrey-paperbacks.json).
// Features:
//   - True 1x2 tall grid cell (~1:1.62 mass-market paperback proportion)
//   - External Ambient BlowGlow + 360° Hue-Rotate Color-Shift Crossfade
//   - Click cover -> next random Del Rey cover; Click title -> step back in history
//   - Hover 'C' pill -> copy flat cover PNG straight to clipboard
// =============================================================================

const DEFAULT_JSON_URL  = './data/delrey-paperbacks.json';
const DEFAULT_PROXY_URL = 'https://randymillerportfolio.com/api/comic-cover-proxy.php';
const STORAGE_RECENT    = 'msd_paperback_recent_v1';

export function initPaperbackCoverModule({
  enabled = true,
  jsonUrl = DEFAULT_JSON_URL,
  proxyUrl = DEFAULT_PROXY_URL,
  autoAdvanceMs = 60000,
  noDupWindow = 30,
  colorShiftDurationMs = 1500,
  onVisibilityChange = null
} = {}) {
  const cellEl    = document.getElementById('msdCellPaperback');
  const moduleEl  = document.getElementById('msdModulePaperback');
  const imgEl     = document.getElementById('msdPaperbackImg');
  const glowEl    = document.getElementById('msdPaperbackGlow');
  const glowImgEl = document.getElementById('msdPaperbackGlowImg');
  const titleEl   = document.getElementById('msdPaperbackTitle');
  const copyBtnEl = document.getElementById('msdPaperbackCopyBtn');

  if (!cellEl || !moduleEl || !imgEl) return null;

  if (!enabled) {
    cellEl.style.display = 'none';
    if (typeof onVisibilityChange === 'function') onVisibilityChange(false);
    return null;
  }

  let books = [];
  let recentUrls = [];
  let history = [];
  let historyIdx = -1;
  let isTransitioning = false;
  let autoTimerId = null;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_RECENT) || '[]');
    if (Array.isArray(saved)) recentUrls = saved.map(String);
  } catch (_) {}

  const preloadImage = (url) =>
    new Promise((resolve) => {
      const pre = new Image();
      pre.onload = () => resolve(true);
      pre.onerror = () => resolve(false);
      pre.src = url;
    });

  const triggerColorShift = (targetEl) => {
    if (!targetEl || typeof targetEl.animate !== 'function') return;
    targetEl.animate(
      [
        { filter: 'hue-rotate(0deg) saturate(1)' },
        { filter: 'hue-rotate(180deg) saturate(1.45)', offset: 0.5 },
        { filter: 'hue-rotate(360deg) saturate(1)' }
      ],
      { duration: colorShiftDurationMs, easing: 'ease-in-out' }
    );
  };

  const transitionBlowGlow = (newUrl) => {
    if (!glowEl || !glowImgEl || !newUrl) return;
    if (!glowEl.classList.contains('is-loaded') || !glowImgEl.src) {
      glowImgEl.src = newUrl;
      requestAnimationFrame(() => glowEl.classList.add('is-loaded'));
      return;
    }
    const crossGlow = document.createElement('img');
    crossGlow.className = 'msd-comic-glow-img';
    crossGlow.alt = '';
    crossGlow.src = newUrl;
    crossGlow.style.opacity = '0';
    glowEl.appendChild(crossGlow);
    const anim = crossGlow.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: colorShiftDurationMs,
      easing: 'ease-in-out',
      fill: 'forwards'
    });
    anim.finished
      .catch(() => {})
      .then(() => {
        glowImgEl.src = newUrl;
        anim.cancel();
        crossGlow.remove();
      });
  };

  const updateTitle = (book) => {
    if (!titleEl || !book) return;
    const yr = book.year ? String(book.year) : '';
    const line1 = String(book.title || 'DEL REY').toUpperCase();
    const label = yr ? `${line1}\n${yr}` : line1;
    const tipAuthor = book.author ? ` — ${book.author}` : '';
    titleEl.title = `${book.title}${tipAuthor} (${yr || 'Del Rey'}) · Click title for previous cover`;
    moduleEl.title = `${book.title}${tipAuthor} (${yr || 'Del Rey'}) · Click cover for next Del Rey paperback`;
    if (typeof window !== 'undefined' && typeof window.msdFitCellTitle === 'function') {
      window.msdFitCellTitle(titleEl, { maxLines: 2, rawText: label, fullText: label });
    } else {
      titleEl.textContent = label;
    }
  };

  const displayBook = async (book) => {
    if (!book || !book.url) return false;
    const ok = await preloadImage(book.url);
    if (!ok) return false;

    updateTitle(book);

    if (!imgEl.classList.contains('is-loaded') || !imgEl.getAttribute('src')) {
      imgEl.src = book.url;
      imgEl.alt = `${book.title} (${book.year || 'Del Rey'})`;
      transitionBlowGlow(book.url);
      requestAnimationFrame(() => {
        imgEl.classList.add('is-loaded');
        cellEl.classList.add('is-visible');
      });
      return true;
    }

    isTransitioning = true;
    const cross = document.createElement('img');
    cross.className = 'msd-pb-img msd-pb-cross-img';
    cross.alt = `${book.title} (${book.year || 'Del Rey'})`;
    cross.src = book.url;
    cross.style.opacity = '0';
    moduleEl.appendChild(cross);

    triggerColorShift(imgEl);
    triggerColorShift(cross);
    transitionBlowGlow(book.url);

    const anim = cross.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: colorShiftDurationMs,
      easing: 'ease-in-out',
      fill: 'forwards'
    });

    try {
      await anim.finished;
    } catch (_) {}

    imgEl.src = book.url;
    imgEl.alt = `${book.title} (${book.year || 'Del Rey'})`;
    anim.cancel();
    cross.remove();
    isTransitioning = false;
    return true;
  };

  const pickRandomBook = () => {
    if (books.length === 0) return null;
    const win = Math.min(noDupWindow, Math.max(1, books.length - 1));
    const blocked = new Set(recentUrls.slice(-win));
    let pool = books.filter((b) => b?.url && !blocked.has(b.url));
    if (pool.length === 0) pool = books;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen?.url) {
      recentUrls = recentUrls.filter((u) => u !== chosen.url);
      recentUrls.push(chosen.url);
      if (recentUrls.length > 80) recentUrls = recentUrls.slice(-80);
      try { localStorage.setItem(STORAGE_RECENT, JSON.stringify(recentUrls)); } catch (_) {}
    }
    return chosen;
  };

  const scheduleAuto = () => {
    if (autoTimerId) clearTimeout(autoTimerId);
    if (autoAdvanceMs <= 0) return;
    autoTimerId = setTimeout(() => {
      if (document.visibilityState === 'visible') {
        showNextBook();
      } else {
        scheduleAuto();
      }
    }, autoAdvanceMs);
  };

  const showNextBook = async () => {
    if (isTransitioning || books.length === 0) return;
    if (historyIdx < history.length - 1) {
      historyIdx += 1;
      await displayBook(history[historyIdx]);
      scheduleAuto();
      return;
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = pickRandomBook();
      if (!candidate) break;
      const shown = await displayBook(candidate);
      if (shown) {
        history.push(candidate);
        if (history.length > 50) history = history.slice(-50);
        historyIdx = history.length - 1;
        break;
      }
    }
    scheduleAuto();
  };

  const showPrevBook = async () => {
    if (isTransitioning || historyIdx <= 0) return;
    historyIdx -= 1;
    await displayBook(history[historyIdx]);
    scheduleAuto();
  };

  // Optional 1-click 'C' clipboard copy of current paperback cover
  if (copyBtnEl) {
    copyBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = history[historyIdx];
      if (!cur?.url || !navigator.clipboard || typeof ClipboardItem === 'undefined') return;
      const pngPromise = (async () => {
        let blob = null;
        try {
          const r = await fetch(cur.url, { mode: 'cors' });
          if (r.ok) blob = await r.blob();
        } catch (_) {}
        if (!blob && proxyUrl) {
          const r2 = await fetch(`${proxyUrl}?imageProxy=${encodeURIComponent(cur.url)}`, { mode: 'cors' });
          if (r2.ok) blob = await r2.blob();
        }
        if (!blob) throw new Error('Fetch failed');
        const objUrl = URL.createObjectURL(blob);
        try {
          const im = await new Promise((res, rej) => {
            const el = new Image();
            el.onload = () => res(el);
            el.onerror = rej;
            el.src = objUrl;
          });
          const c = document.createElement('canvas');
          c.width = im.naturalWidth || im.width;
          c.height = im.naturalHeight || im.height;
          c.getContext('2d').drawImage(im, 0, 0);
          return await new Promise((res, rej) =>
            c.toBlob((b) => (b ? res(b) : rej(new Error('PNG encode failed'))), 'image/png')
          );
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      })();
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': pngPromise })])
        .then(() => {
          copyBtnEl.classList.add('is-copied');
          setTimeout(() => copyBtnEl.classList.remove('is-copied'), 1600);
        })
        .catch(() => {});
    });
  }

  moduleEl.addEventListener('click', () => {
    showNextBook();
  });

  if (titleEl) {
    titleEl.style.cursor = 'pointer';
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (historyIdx > 0) {
        showPrevBook();
      } else {
        showNextBook();
      }
    });
  }

  (async () => {
    try {
      const res = await fetch(`${jsonUrl}?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.books)) {
          books = json.books.filter((b) => b && b.url && b.title);
        }
      }
    } catch (_) {}
    if (books.length > 0) {
      await showNextBook();
    }
  })();

  return { next: showNextBook, prev: showPrevBook };
}
