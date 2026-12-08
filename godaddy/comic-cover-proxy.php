<?php
// =============================================================================
// 🦸 COMIC-COVER-PROXY.PHP - GoDaddy Cached Comic & SF Magazine Cover Proxy
// Version: 1.6
// Last Updated: 2026-12-04 05:25 pm CST
//
// Purpose:
//   Resolves Silver Age DC & Marvel comic covers from the Comic Vine API with
//   permanent per-volume and per-issue JSON caching so MSD burns at most
//   1 API call per brand-new issue and 0 calls on repeats/reloads.
//
// Setup:
//   1. Get a free API key at https://comicvine.gamespot.com/api/
//   2. Paste it into COMICVINE_API_KEY below
//   3. Upload to https://randymillerportfolio.com/api/comic-cover-proxy.php
//
// Usage:
//   GET /api/comic-cover-proxy.php?title=Action+Comics&issue=312&startYear=1938
//   GET /api/comic-cover-proxy.php?status=1
// =============================================================================

declare(strict_types=1);

const PROXY_VERSION      = '1.7';
const COMICVINE_API_KEY  = '1c6a9aa256310b85860d0c46f8897e4811983908';
const COMICVINE_BASE_URL = 'https://comicvine.gamespot.com/api';
const USER_AGENT         = 'MSD-ComicCoverOfTheDay/1.0 (+https://randymillerportfolio.com)';
const LOCAL_TIMEZONE     = 'America/Chicago';

date_default_timezone_set(LOCAL_TIMEZONE);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir           = __DIR__ . '/cache/comics';
$customDir          = $cacheDir . '/custom';
$volumesFile        = $cacheDir . '/volumes.json';
$blackballFile      = $cacheDir . '/blackball.json';
$whitelistFile      = $cacheDir . '/whitelist.json';
$superWhitelistFile = $cacheDir . '/super-whitelist.json';
$pbCacheDir          = __DIR__ . '/cache/paperbacks';
$pbBlackballFile     = $pbCacheDir . '/pb-blackball.json';
$pbWhitelistFile     = $pbCacheDir . '/pb-whitelist.json';
$pbSuperWhitelistFile = $pbCacheDir . '/pb-super-whitelist.json';
if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}
if (!is_dir($customDir)) {
    @mkdir($customDir, 0755, true);
}
if (!is_dir($pbCacheDir)) {
    @mkdir($pbCacheDir, 0755, true);
}

// One-time seamless promotion of any 'pb::' namespaced paperback entries into /cache/paperbacks/
function migrateNamespacedPaperbacksIfNeeded(
    string $whitelistFile,
    string $superWhitelistFile,
    string $blackballFile,
    string $pbWhitelistFile,
    string $pbSuperWhitelistFile,
    string $pbBlackballFile
): void {
    $markerFile = dirname($pbWhitelistFile) . '/.pb_migrated_v1';
    if (is_file($markerFile)) {
        return;
    }

    $stripPrefix = static fn(string $k): string => preg_replace('/^pb::/', '', $k) ?? $k;

    // 1. Whitelist
    if (is_file($whitelistFile)) {
        $wl = json_decode((string)file_get_contents($whitelistFile), true) ?: [];
        if (is_array($wl)) {
            $pbItems = [];
            $comicItems = [];
            foreach ($wl as $item) {
                $k = (string)($item['key'] ?? '');
                if (strpos($k, 'pb::') === 0) {
                    $item['key'] = $stripPrefix($k);
                    $pbItems[] = $item;
                } else {
                    $comicItems[] = $item;
                }
            }
            if (!empty($pbItems)) {
                $existingPb = is_file($pbWhitelistFile) ? (json_decode((string)file_get_contents($pbWhitelistFile), true) ?: []) : [];
                if (!is_array($existingPb)) $existingPb = [];
                $byKey = [];
                foreach (array_merge($existingPb, $pbItems) as $entry) {
                    if (!empty($entry['key'])) $byKey[(string)$entry['key']] = $entry;
                }
                @file_put_contents($pbWhitelistFile, json_encode(array_values($byKey), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
                @file_put_contents($whitelistFile, json_encode(array_values($comicItems), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            }
        }
    }

    // 2. Super-Whitelist
    if (is_file($superWhitelistFile)) {
        $sw = json_decode((string)file_get_contents($superWhitelistFile), true) ?: [];
        if (is_array($sw)) {
            $pbItems = [];
            $comicItems = [];
            foreach ($sw as $item) {
                $k = (string)($item['key'] ?? '');
                if (strpos($k, 'pb::') === 0) {
                    $item['key'] = $stripPrefix($k);
                    $pbItems[] = $item;
                } else {
                    $comicItems[] = $item;
                }
            }
            if (!empty($pbItems)) {
                $existingPb = is_file($pbSuperWhitelistFile) ? (json_decode((string)file_get_contents($pbSuperWhitelistFile), true) ?: []) : [];
                if (!is_array($existingPb)) $existingPb = [];
                $byKey = [];
                foreach (array_merge($existingPb, $pbItems) as $entry) {
                    if (!empty($entry['key'])) $byKey[(string)$entry['key']] = $entry;
                }
                @file_put_contents($pbSuperWhitelistFile, json_encode(array_values($byKey), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
                @file_put_contents($superWhitelistFile, json_encode(array_values($comicItems), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            }
        }
    }

    // 3. Blackball
    if (is_file($blackballFile)) {
        $bb = json_decode((string)file_get_contents($blackballFile), true) ?: [];
        if (is_array($bb)) {
            $pbKeys = [];
            $comicKeys = [];
            foreach ($bb as $k) {
                $ks = (string)$k;
                if (strpos($ks, 'pb::') === 0) {
                    $pbKeys[] = $stripPrefix($ks);
                } else {
                    $comicKeys[] = $ks;
                }
            }
            if (!empty($pbKeys)) {
                $existingPb = is_file($pbBlackballFile) ? (json_decode((string)file_get_contents($pbBlackballFile), true) ?: []) : [];
                if (!is_array($existingPb)) $existingPb = [];
                $merged = array_values(array_unique(array_merge($existingPb, $pbKeys)));
                sort($merged, SORT_NATURAL | SORT_FLAG_CASE);
                @file_put_contents($pbBlackballFile, json_encode($merged, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
                @file_put_contents($blackballFile, json_encode(array_values($comicKeys), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            }
        }
    }

    @file_put_contents($markerFile, date('c'));
}

function makeCustomSlug(string $title, string $issue): string {
    $raw = strtolower(trim($title) . '_' . trim($issue));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $raw);
    return trim((string)$slug, '-');
}

function findCustomCoverInfo(string $customDir, string $title, string $issue): ?array {
    $slug = makeCustomSlug($title, $issue);
    if ($slug === '') return null;
    foreach (['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'] as $ext => $mime) {
        $path = $customDir . '/' . $slug . '.' . $ext;
        if (is_file($path) && filesize($path) > 100) {
            $mtime = (int)@filemtime($path);
            $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'https';
            $host = $_SERVER['HTTP_HOST'] ?? 'randymillerportfolio.com';
            $script = $_SERVER['SCRIPT_NAME'] ?? '/api/comic-cover-proxy.php';
            return [
                'slug'     => $slug,
                'ext'      => $ext,
                'mime'     => $mime,
                'path'     => $path,
                'mtime'    => $mtime,
                'imageUrl' => $scheme . '://' . $host . $script . '?customImage=' . rawurlencode($slug) . '&v=' . $mtime,
            ];
        }
    }
    return null;
}

function applyCustomOverride(array $payload, string $customDir, string $requestedTitle = ''): array {
    $t = (string)($payload['title'] ?? '');
    $i = (string)($payload['issueNumber'] ?? '');
    if ($i !== '') {
        $candidates = array_filter(array_unique([$t, $requestedTitle]));
        foreach ($candidates as $candTitle) {
            $custom = findCustomCoverInfo($customDir, (string)$candTitle, $i);
            if ($custom !== null) {
                $payload['originalImageUrl'] = $payload['imageUrl'] ?? '';
                $payload['imageUrl']         = $custom['imageUrl'];
                $payload['thumbUrl']         = $custom['imageUrl'];
                $payload['remastered']       = true;
                $payload['customSlug']       = $custom['slug'];
                return $payload;
            }
        }
    }
    $payload['remastered'] = false;
    return $payload;
}

function hydrateWhitelistWithCustom(array $list, string $customDir): array {
    foreach ($list as &$item) {
        $k = (string)($item['key'] ?? '');
        if ($k !== '' && strpos($k, '#') !== false) {
            [$t, $i] = explode('#', $k, 2);
            $custom = findCustomCoverInfo($customDir, $t, $i);
            if ($custom !== null) {
                $item['imageUrl']   = $custom['imageUrl'];
                $item['remastered'] = true;
            }
        }
    }
    unset($item);
    return $list;
}

// Serve a custom remastered cover image directly from GoDaddy /cache/comics/custom/
if (isset($_GET['customImage'])) {
    $slug = preg_replace('/[^a-z0-9-]+/', '', strtolower(trim((string)$_GET['customImage'])));
    if ($slug === '') {
        http_response_code(400);
        exit('Invalid customImage slug');
    }
    foreach (['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'] as $ext => $mime) {
        $path = $customDir . '/' . $slug . '.' . $ext;
        if (is_file($path) && filesize($path) > 100) {
            header('Content-Type: ' . $mime);
            header('Cross-Origin-Resource-Policy: cross-origin');
            header('Cache-Control: public, max-age=31536000, immutable');
            readfile($path);
            exit;
        }
    }
    http_response_code(404);
    exit('Custom cover not found');
}

// CORS-safe Image Proxy for copying Comic Vine covers & live YouTube World frames straight to clipboard
if (isset($_GET['imageProxy'])) {
    $imgUrl = trim((string)$_GET['imageProxy']);
    if (!preg_match('#^https://([a-z0-9-]+\.)*(gamespot\.com|comicvine\.com|cbsistatic\.com|nocookie\.net|ytimg\.com|archive\.org|wikimedia\.org|openlibrary\.org|docsavage\.org)/#i', $imgUrl)) {
        http_response_code(400);
        exit('Invalid image host');
    }

    $isLiveSnap = (stripos($imgUrl, 'ytimg.com') !== false);

    // Serve from local GoDaddy cache if already fetched once (skip cache for live YouTube frames!)
    $imgHash  = md5($imgUrl);
    $imgCache = $cacheDir . '/img_' . $imgHash . '.bin';
    $imgMeta  = $cacheDir . '/img_' . $imgHash . '.mime';
    if (!$isLiveSnap && is_file($imgCache) && filesize($imgCache) > 0) {
        $cachedMime = is_file($imgMeta) ? trim((string)file_get_contents($imgMeta)) : 'image/jpeg';
        header('Content-Type: ' . ($cachedMime ?: 'image/jpeg'));
        header('Cross-Origin-Resource-Policy: cross-origin');
        header('Cache-Control: public, max-age=86400');
        readfile($imgCache);
        exit;
    }

    $bin  = false;
    $mime = 'image/jpeg';
    $code = 0;

    // Attempt 1: cURL with browser UA + Referer
    $attempts = [
        [
            'ua'      => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'headers' => ['Referer: https://comicvine.gamespot.com/', 'Accept: image/*,*/*;q=0.8'],
        ],
        [
            'ua'      => USER_AGENT,
            'headers' => ['Accept: image/*,*/*;q=0.8'],
        ],
    ];

    foreach ($attempts as $att) {
        $ch = curl_init($imgUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_USERAGENT      => $att['ua'],
            CURLOPT_HTTPHEADER     => $att['headers'],
        ]);
        $body = curl_exec($ch);
        $ct   = curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'image/jpeg';
        $st   = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $code = $st;
        if ($body !== false && $st >= 200 && $st < 300 && strlen($body) > 100) {
            $bin  = $body;
            $rawMime = strtolower(trim(explode(';', $ct)[0]));
            if (strpos($rawMime, 'image/') === 0) {
                $mime = $rawMime;
            } elseif (preg_match('/\.png(\?|$)/i', $imgUrl)) {
                $mime = 'image/png';
            } elseif (preg_match('/\.webp(\?|$)/i', $imgUrl)) {
                $mime = 'image/webp';
            } else {
                $mime = 'image/jpeg';
            }
            break;
        }
    }

    if ($bin === false) {
        http_response_code(502);
        exit('Image fetch failed (' . $code . ')');
    }

    if (!$isLiveSnap) {
        @file_put_contents($imgCache, $bin);
        @file_put_contents($imgMeta, $mime);
        header('Cache-Control: public, max-age=86400');
    } else {
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    }
    header('Content-Type: ' . $mime);
    header('Cross-Origin-Resource-Policy: cross-origin');
    echo $bin;
    exit;
}

function jsonOut(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function pickRandomCachedIssue(string $cacheDir, array $excludeKeys = []): ?array {
    $files = glob($cacheDir . '/issue_*.json');
    if (!$files || count($files) === 0) return null;
    shuffle($files);

    $excludeMap = [];
    foreach ($excludeKeys as $k) {
        $norm = strtolower(trim((string)$k));
        if ($norm !== '') $excludeMap[$norm] = true;
    }

    $fallbackCandidate = null;
    $checked = 0;
    foreach ($files as $f) {
        if (++$checked > 80) break;
        $raw = @file_get_contents($f);
        if (!$raw) continue;
        $item = json_decode($raw, true);
        if (!is_array($item) || empty($item['imageUrl']) || empty($item['title'])) continue;
        $imgLower = strtolower((string)$item['imageUrl']);
        if (strpos($imgLower, 'question_mark') !== false || strpos($imgLower, 'image_not_available') !== false) {
            continue;
        }
        $key = strtolower(trim((string)$item['title'])) . '#' . trim((string)($item['issueNumber'] ?? ''));
        if ($fallbackCandidate === null) {
            $fallbackCandidate = $item;
        }
        if (!isset($excludeMap[$key])) {
            $item['cached'] = true;
            $item['cacheFallback'] = true;
            return $item;
        }
    }

    if ($fallbackCandidate !== null) {
        $fallbackCandidate['cached'] = true;
        $fallbackCandidate['cacheFallback'] = true;
    }
    return $fallbackCandidate;
}

// Direct random cached cover endpoint (0 Comic Vine API calls — used during rate-limit cooldown)
if (isset($_GET['randomCached'])) {
    $excludeRaw = trim((string)($_GET['exclude'] ?? ''));
    $excludeKeys = $excludeRaw !== '' ? explode('|', $excludeRaw) : [];
    $picked = pickRandomCachedIssue($cacheDir, $excludeKeys);
    if ($picked !== null) {
        $picked['rateLimited'] = true;
        jsonOut(applyCustomOverride($picked, $customDir));
    }
    jsonOut(['ok' => false, 'rateLimited' => true, 'error' => 'No cached comic covers available yet'], 404);
}

// Custom Remastered Cover management endpoints (upload / delete / list) — 0 Comic Vine API calls
if (isset($_GET['customCover'])) {
    $action = strtolower(trim((string)$_GET['customCover']));

    if ($action === 'list') {
        $items = [];
        $files = glob($customDir . '/*.{jpg,png,webp}', GLOB_BRACE) ?: [];
        sort($files);
        foreach ($files as $f) {
            $base = basename($f);
            $slug = pathinfo($base, PATHINFO_FILENAME);
            $info = @getimagesize($f);
            $items[] = [
                'slug'      => $slug,
                'file'      => $base,
                'bytes'     => (int)@filesize($f),
                'width'     => is_array($info) ? (int)$info[0] : 0,
                'height'    => is_array($info) ? (int)$info[1] : 0,
                'updatedAt' => date('Y-m-d h:i a T', (int)@filemtime($f)),
            ];
        }
        jsonOut(['ok' => true, 'count' => count($items), 'customCovers' => $items]);
    }

    $cTitle = trim((string)($_POST['title'] ?? $_GET['title'] ?? ''));
    $cIssue = trim((string)($_POST['issue'] ?? $_GET['issue'] ?? ''));
    $slug   = makeCustomSlug($cTitle, $cIssue);
    if ($slug === '') {
        jsonOut(['ok' => false, 'error' => 'Missing title or issue'], 400);
    }

    if ($action === 'delete') {
        $removed = false;
        foreach (['jpg', 'png', 'webp'] as $ext) {
            $p = $customDir . '/' . $slug . '.' . $ext;
            if (is_file($p)) {
                @unlink($p);
                $removed = true;
            }
        }
        jsonOut(['ok' => true, 'slug' => $slug, 'removed' => $removed]);
    }

    if ($action === 'upload') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_FILES['file']['tmp_name'])) {
            jsonOut(['ok' => false, 'error' => 'Expected POST multipart image file'], 400);
        }
        $tmpPath = $_FILES['file']['tmp_name'];
        $size    = (int)($_FILES['file']['size'] ?? 0);
        if ($size <= 100 || $size > 15 * 1024 * 1024) {
            jsonOut(['ok' => false, 'error' => 'Image must be between 100 bytes and 15 MB'], 400);
        }
        $imgInfo = @getimagesize($tmpPath);
        if (!is_array($imgInfo) || empty($imgInfo['mime'])) {
            jsonOut(['ok' => false, 'error' => 'Uploaded file is not a valid JPG, PNG, or WebP image'], 400);
        }
        $mimeMap = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        $mime = strtolower((string)$imgInfo['mime']);
        if (!isset($mimeMap[$mime])) {
            jsonOut(['ok' => false, 'error' => 'Unsupported format (' . $mime . ') — please upload JPG, PNG, or WebP'], 400);
        }
        $ext = $mimeMap[$mime];

        // Clear any older extension for this slug so only one canonical file exists
        foreach (['jpg', 'png', 'webp'] as $oldExt) {
            $oldPath = $customDir . '/' . $slug . '.' . $oldExt;
            if (is_file($oldPath)) @unlink($oldPath);
        }

        $destPath = $customDir . '/' . $slug . '.' . $ext;
        if (!@move_uploaded_file($tmpPath, $destPath)) {
            if (!@copy($tmpPath, $destPath)) {
                jsonOut(['ok' => false, 'error' => 'Failed to save custom cover on GoDaddy'], 500);
            }
        }

        $saved = findCustomCoverInfo($customDir, $cTitle, $cIssue);
        jsonOut([
            'ok'         => true,
            'slug'       => $slug,
            'remastered' => true,
            'imageUrl'   => $saved ? $saved['imageUrl'] : '',
            'width'      => (int)$imgInfo[0],
            'height'     => (int)$imgInfo[1],
            'bytes'      => (int)@filesize($destPath),
        ]);
    }

    jsonOut(['ok' => false, 'error' => 'Unknown customCover action'], 400);
}

// Persistent Liked Covers Whitelist endpoints (list / add / remove) — 0 API calls
if (isset($_GET['whitelist'])) {
    $action = strtolower(trim((string)$_GET['whitelist']));
    $list = is_file($whitelistFile) ? (json_decode((string)file_get_contents($whitelistFile), true) ?: []) : [];
    if (!is_array($list)) $list = [];

    if ($action === 'add') {
        $key      = trim((string)($_GET['key'] ?? ''));
        $label    = trim((string)($_GET['label'] ?? ''));
        $imageUrl = trim((string)($_GET['imageUrl'] ?? ''));
        if ($key !== '' && $imageUrl !== '') {
            $list = array_values(array_filter($list, static fn($item) => ($item['key'] ?? '') !== $key));
            $list[] = ['key' => $key, 'label' => $label, 'imageUrl' => $imageUrl];
            @file_put_contents($whitelistFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = trim((string)($_GET['key'] ?? ''));
        $list = array_values(array_filter($list, static fn($item) => ($item['key'] ?? '') !== $key));
        @file_put_contents($whitelistFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);

        // Inclusivity: removing from Liked also removes from Super/Loved whitelist
        if ($key !== '' && is_file($superWhitelistFile)) {
            $superList = json_decode((string)file_get_contents($superWhitelistFile), true) ?: [];
            if (is_array($superList)) {
                $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
                @file_put_contents($superWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            }
        }
    }

    jsonOut([
        'ok'        => true,
        'count'     => count($list),
        'whitelist' => hydrateWhitelistWithCustom($list, $customDir),
    ]);
}

// Persistent Super/Loved Covers Whitelist endpoints (list / add / remove) — 0 API calls
// Membership in Super/Loved is ALWAYS inclusive of membership in Liked whitelist.
if (isset($_GET['superWhitelist'])) {
    $action = strtolower(trim((string)$_GET['superWhitelist']));
    $superList = is_file($superWhitelistFile) ? (json_decode((string)file_get_contents($superWhitelistFile), true) ?: []) : [];
    if (!is_array($superList)) $superList = [];

    if ($action === 'add') {
        $key      = trim((string)($_GET['key'] ?? ''));
        $label    = trim((string)($_GET['label'] ?? ''));
        $imageUrl = trim((string)($_GET['imageUrl'] ?? ''));
        if ($key !== '' && $imageUrl !== '') {
            $entry = ['key' => $key, 'label' => $label, 'imageUrl' => $imageUrl];
            $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
            $superList[] = $entry;
            @file_put_contents($superWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);

            // Inclusivity: also guarantee membership in Liked whitelist
            $likedList = is_file($whitelistFile) ? (json_decode((string)file_get_contents($whitelistFile), true) ?: []) : [];
            if (!is_array($likedList)) $likedList = [];
            $likedList = array_values(array_filter($likedList, static fn($item) => ($item['key'] ?? '') !== $key));
            $likedList[] = $entry;
            @file_put_contents($whitelistFile, json_encode($likedList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = trim((string)($_GET['key'] ?? ''));
        $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
        @file_put_contents($superWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    jsonOut([
        'ok'             => true,
        'count'          => count($superList),
        'superWhitelist' => hydrateWhitelistWithCustom($superList, $customDir),
    ]);
}

// Persistent Blackball endpoints (list / add / remove) — 0 Comic Vine API calls
if (isset($_GET['blackball'])) {
    $action = strtolower(trim((string)$_GET['blackball']));
    $list = is_file($blackballFile) ? (json_decode((string)file_get_contents($blackballFile), true) ?: []) : [];
    if (!is_array($list)) $list = [];

    if ($action === 'add') {
        $key = trim((string)($_GET['key'] ?? ''));
        if ($key !== '' && !in_array($key, $list, true)) {
            $list[] = $key;
            sort($list, SORT_NATURAL | SORT_FLAG_CASE);
            @file_put_contents($blackballFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = trim((string)($_GET['key'] ?? ''));
        $list = array_values(array_filter($list, static fn($item) => $item !== $key));
        @file_put_contents($blackballFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    jsonOut([
        'ok'        => true,
        'count'     => count($list),
        'blackball' => $list,
    ]);
}

// =============================================================================
// 📚 PARALLEL PAPERBACK CLOUD ENDPOINTS (pbWhitelist / pbSuperWhitelist / pbBlackball)
// =============================================================================
if (isset($_GET['pbWhitelist']) || isset($_GET['pbSuperWhitelist']) || isset($_GET['pbBlackball'])) {
    migrateNamespacedPaperbacksIfNeeded(
        $whitelistFile,
        $superWhitelistFile,
        $blackballFile,
        $pbWhitelistFile,
        $pbSuperWhitelistFile,
        $pbBlackballFile
    );
}

if (isset($_GET['pbWhitelist'])) {
    $action = strtolower(trim((string)$_GET['pbWhitelist']));
    $list = is_file($pbWhitelistFile) ? (json_decode((string)file_get_contents($pbWhitelistFile), true) ?: []) : [];
    if (!is_array($list)) $list = [];

    if ($action === 'add') {
        $key      = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        $label    = trim((string)($_GET['label'] ?? ''));
        $imageUrl = trim((string)($_GET['imageUrl'] ?? ''));
        if ($key !== '' && $imageUrl !== '') {
            $list = array_values(array_filter($list, static fn($item) => ($item['key'] ?? '') !== $key));
            $list[] = ['key' => $key, 'label' => $label, 'imageUrl' => $imageUrl];
            @file_put_contents($pbWhitelistFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        $list = array_values(array_filter($list, static fn($item) => ($item['key'] ?? '') !== $key));
        @file_put_contents($pbWhitelistFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);

        if ($key !== '' && is_file($pbSuperWhitelistFile)) {
            $superList = json_decode((string)file_get_contents($pbSuperWhitelistFile), true) ?: [];
            if (is_array($superList)) {
                $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
                @file_put_contents($pbSuperWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            }
        }
    }

    jsonOut([
        'ok'          => true,
        'count'       => count($list),
        'pbWhitelist' => $list,
    ]);
}

if (isset($_GET['pbSuperWhitelist'])) {
    $action = strtolower(trim((string)$_GET['pbSuperWhitelist']));
    $superList = is_file($pbSuperWhitelistFile) ? (json_decode((string)file_get_contents($pbSuperWhitelistFile), true) ?: []) : [];
    if (!is_array($superList)) $superList = [];

    if ($action === 'add') {
        $key      = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        $label    = trim((string)($_GET['label'] ?? ''));
        $imageUrl = trim((string)($_GET['imageUrl'] ?? ''));
        if ($key !== '' && $imageUrl !== '') {
            $entry = ['key' => $key, 'label' => $label, 'imageUrl' => $imageUrl];
            $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
            $superList[] = $entry;
            @file_put_contents($pbSuperWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);

            $likedList = is_file($pbWhitelistFile) ? (json_decode((string)file_get_contents($pbWhitelistFile), true) ?: []) : [];
            if (!is_array($likedList)) $likedList = [];
            $likedList = array_values(array_filter($likedList, static fn($item) => ($item['key'] ?? '') !== $key));
            $likedList[] = $entry;
            @file_put_contents($pbWhitelistFile, json_encode($likedList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        $superList = array_values(array_filter($superList, static fn($item) => ($item['key'] ?? '') !== $key));
        @file_put_contents($pbSuperWhitelistFile, json_encode($superList, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    jsonOut([
        'ok'               => true,
        'count'            => count($superList),
        'pbSuperWhitelist' => $superList,
    ]);
}

if (isset($_GET['pbBlackball'])) {
    $action = strtolower(trim((string)$_GET['pbBlackball']));
    $list = is_file($pbBlackballFile) ? (json_decode((string)file_get_contents($pbBlackballFile), true) ?: []) : [];
    if (!is_array($list)) $list = [];

    if ($action === 'add') {
        $key = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        if ($key !== '' && !in_array($key, $list, true)) {
            $list[] = $key;
            sort($list, SORT_NATURAL | SORT_FLAG_CASE);
            @file_put_contents($pbBlackballFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        }
    } elseif ($action === 'remove') {
        $key = preg_replace('/^pb::/', '', trim((string)($_GET['key'] ?? ''))) ?? '';
        $list = array_values(array_filter($list, static fn($item) => $item !== $key));
        @file_put_contents($pbBlackballFile, json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    jsonOut([
        'ok'          => true,
        'count'       => count($list),
        'pbBlackball' => $list,
    ]);
}

if (isset($_GET['status'])) {
    $configured = COMICVINE_API_KEY !== '' && COMICVINE_API_KEY !== 'PASTE_YOUR_COMICVINE_API_KEY_HERE';
    jsonOut([
        'ok'         => true,
        'version'    => PROXY_VERSION,
        'configured' => $configured,
        'timestamp'  => date('Y-m-d h:i a T'),
    ]);
}

if (COMICVINE_API_KEY === '' || COMICVINE_API_KEY === 'PASTE_YOUR_COMICVINE_API_KEY_HERE') {
    jsonOut([
        'ok'    => false,
        'error' => 'COMICVINE_API_KEY not configured yet in comic-cover-proxy.php',
    ], 503);
}

$title         = trim((string)($_GET['title'] ?? ''));
$issue         = trim((string)($_GET['issue'] ?? ''));
$startYear     = (int)($_GET['startYear'] ?? 0);
$allowFallback = isset($_GET['allowFallback']) && $_GET['allowFallback'] === '1';
$excludeRaw    = trim((string)($_GET['exclude'] ?? ''));
$excludeKeys   = $excludeRaw !== '' ? explode('|', $excludeRaw) : [];

if ($title === '' || $issue === '') {
    jsonOut(['ok' => false, 'error' => 'Missing required query params: title and issue'], 400);
}

function comicVineGet(string $endpoint, array $params, string $cacheDir, bool $allowFallback, array $excludeKeys): array {
    $params['api_key'] = COMICVINE_API_KEY;
    $params['format']  = 'json';
    $url = COMICVINE_BASE_URL . $endpoint . '?' . http_build_query($params);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_USERAGENT      => USER_AGENT,
        CURLOPT_HTTPHEADER     => ['Accept: application/json'],
    ]);
    $body = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err  = curl_error($ch);
    curl_close($ch);

    if ($code === 420 || $code === 429) {
        if ($allowFallback) {
            $cachedPick = pickRandomCachedIssue($cacheDir, $excludeKeys);
            if ($cachedPick !== null) {
                $cachedPick['rateLimited'] = true;
                jsonOut($cachedPick);
            }
        }
        jsonOut([
            'ok'          => false,
            'rateLimited' => true,
            'error'       => 'Comic Vine hourly rate limit reached',
            'status'      => $code,
        ], 200);
    }

    if ($body === false || $code < 200 || $code >= 300) {
        jsonOut([
            'ok'     => false,
            'error'  => 'Comic Vine upstream request failed',
            'status' => $code,
            'detail' => $err,
        ], 502);
    }

    $decoded = json_decode($body, true);
    if (!is_array($decoded) || ($decoded['status_code'] ?? 0) !== 1) {
        jsonOut([
            'ok'     => false,
            'error'  => $decoded['error'] ?? 'Comic Vine returned non-OK status',
            'status' => $decoded['status_code'] ?? 0,
        ], 502);
    }

    return $decoded;
}

// 1. Check permanent per-issue cache first (0 API calls!)
$safeSlug      = preg_replace('/[^a-z0-9]+/i', '_', strtolower($title . '_' . $startYear . '_' . $issue));
$issueCacheFile = $cacheDir . '/issue_' . $safeSlug . '.json';
if (is_file($issueCacheFile)) {
    $cached = json_decode((string)file_get_contents($issueCacheFile), true);
    if (is_array($cached) && !empty($cached['imageUrl'])) {
        $cached['cached'] = true;
        jsonOut(applyCustomOverride($cached, $customDir, $title));
    }
}

// 2. Resolve & cache Comic Vine volumeId by title + startYear
$volumes = is_file($volumesFile) ? (json_decode((string)file_get_contents($volumesFile), true) ?: []) : [];
$volKey  = strtolower($title) . '|' . $startYear;
$volumeId = $volumes[$volKey]['id'] ?? null;

if (!$volumeId) {
    $volResp = comicVineGet('/volumes/', [
        'filter'     => 'name:' . $title,
        'field_list' => 'id,name,start_year,publisher,count_of_issues',
        'limit'      => 100,
    ], $cacheDir, $allowFallback, $excludeKeys);

    $normVol = static fn(string $s): string => trim((string)preg_replace('/[^a-z0-9]+/', ' ', (string)preg_replace('/^the\s+/i', '', strtolower(trim($s)))));
    $wantNorm = $normVol($title);
    $best = null;
    foreach (($volResp['results'] ?? []) as $v) {
        $vName = strtolower(trim((string)($v['name'] ?? '')));
        $vNorm = $normVol($vName);
        $vYear = (int)($v['start_year'] ?? 0);
        $vCount = (int)($v['count_of_issues'] ?? 0);

        if ($startYear > 0 && abs($vYear - $startYear) <= 1 && ($vName === strtolower($title) || $vNorm === $wantNorm)) {
            $best = $v;
            break;
        }
        if ($best === null || (($vName === strtolower($title) || $vNorm === $wantNorm) && $vCount > (int)($best['count_of_issues'] ?? 0))) {
            $best = $v;
        }
    }

    if (!$best || empty($best['id'])) {
        jsonOut(['ok' => false, 'error' => "Volume not found on Comic Vine for '{$title}'"], 404);
    }

    $volumeId = (int)$best['id'];
    $volumes[$volKey] = [
        'id'        => $volumeId,
        'name'      => $best['name'] ?? $title,
        'startYear' => $best['start_year'] ?? $startYear,
        'publisher' => $best['publisher']['name'] ?? '',
    ];
    @file_put_contents($volumesFile, json_encode($volumes, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

    // Respect Comic Vine's 1-second velocity rule before the follow-up issue call
    sleep(1);
}

// 3. Fetch the specific issue cover from Comic Vine
$issueResp = comicVineGet('/issues/', [
    'filter'     => "volume:{$volumeId},issue_number:{$issue}",
    'field_list' => 'id,name,issue_number,cover_date,image,site_detail_url,volume',
    'limit'      => 5,
], $cacheDir, $allowFallback, $excludeKeys);

$picked = null;
foreach (($issueResp['results'] ?? []) as $item) {
    if (trim((string)($item['issue_number'] ?? '')) === $issue && !empty($item['image'])) {
        $picked = $item;
        break;
    }
}
if (!$picked && !empty($issueResp['results'][0])) {
    $picked = $issueResp['results'][0];
}

if (!$picked || empty($picked['image'])) {
    jsonOut(['ok' => false, 'error' => "Cover not found for {$title} #{$issue}"], 404);
}

$img = $picked['image'];
$imageUrl = $img['original_url'] ?? $img['super_url'] ?? $img['medium_url'] ?? '';
if ($imageUrl === '') {
    jsonOut(['ok' => false, 'error' => "No usable cover URL for {$title} #{$issue}"], 404);
}

$payload = [
    'ok'          => true,
    'cached'      => false,
    'title'       => $picked['volume']['name'] ?? $title,
    'issueNumber' => (string)($picked['issue_number'] ?? $issue),
    'issueName'   => (string)($picked['name'] ?? ''),
    'coverDate'   => (string)($picked['cover_date'] ?? ''),
    'publisher'   => (string)($volumes[$volKey]['publisher'] ?? ''),
    'imageUrl'    => $imageUrl,
    'thumbUrl'    => (string)($img['small_url'] ?? $imageUrl),
    'siteUrl'     => (string)($picked['site_detail_url'] ?? ''),
    'fetchedAt'   => date('Y-m-d h:i a T'),
];

@file_put_contents($issueCacheFile, json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
jsonOut(applyCustomOverride($payload, $customDir, $title));
