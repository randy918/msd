<?php
// =============================================================================
// 🐓 GMM-PROXY.PHP - Good Mythical Morning 5am Weekday RSS + Dismiss Sync Proxy
//
// Deployment:
//   Upload to https://randymillerportfolio.com/api/gmm-proxy.php
//   (same /api/ folder as onecall-proxy.php & view-prefs.php; caches in /api/cache/)
//
// Endpoints:
//   GET /api/gmm-proxy.php
//       -> Returns { ok: true, episode: { videoId, title, published, publishedMs, thumbnailUrl }, dismissedIds: [...] }
//   GET /api/gmm-proxy.php?dismiss=add&id=FKgr7HDuHlI
//   GET /api/gmm-proxy.php?dismiss=remove&id=FKgr7HDuHlI
//       -> Firewall-safe cross-device dismiss sync (no API keys, atomic LOCK_EX)
// =============================================================================

declare(strict_types=1);

const GMM_CHANNEL_ID        = 'UC4PooiX37Pld1T8J5SYT-SQ'; // Default: @goodmythicalmorning
const GMM_DEFAULT_CACHE_SEC = 180;                        // Default 3-minute upstream RSS cache (overridable via ?ttl=45..600)
const GMM_MAX_DISMISSED     = 80;

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir      = __DIR__ . '/cache';
$rssCacheFile  = $cacheDir . '/msd_gmm_rss.xml';
$dismissedFile = $cacheDir . '/msd_gmm_dismissed.json';

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}

function respondGmmJson(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function loadDismissedIds(string $file): array {
    if (!is_file($file)) return [];
    $raw = @file_get_contents($file);
    $arr = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($arr)) return [];
    $clean = [];
    foreach ($arr as $id) {
        $s = preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)$id));
        if (strlen($s) === 11 && !in_array($s, $clean, true)) {
            $clean[] = $s;
        }
    }
    return array_slice($clean, -GMM_MAX_DISMISSED);
}

function saveDismissedIds(string $file, array $ids): void {
    $trimmed = array_values(array_slice(array_unique($ids), -GMM_MAX_DISMISSED));
    @file_put_contents($file, json_encode($trimmed, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), LOCK_EX);
}

$dismissedIds = loadDismissedIds($dismissedFile);

if (isset($_GET['dismiss'])) {
    $action = strtolower(trim((string)$_GET['dismiss']));
    $vid    = preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)($_GET['id'] ?? '')));
    if (strlen($vid) !== 11) {
        respondGmmJson(400, ['ok' => false, 'error' => 'Invalid 11-char YouTube videoId']);
    }
    if ($action === 'add') {
        $dismissedIds = array_values(array_filter($dismissedIds, fn($x) => $x !== $vid));
        $dismissedIds[] = $vid;
        saveDismissedIds($dismissedFile, $dismissedIds);
    } elseif ($action === 'remove') {
        $dismissedIds = array_values(array_filter($dismissedIds, fn($x) => $x !== $vid));
        saveDismissedIds($dismissedFile, $dismissedIds);
    }
    respondGmmJson(200, ['ok' => true, 'dismissedIds' => $dismissedIds]);
}

$channelId = isset($_GET['channel_id'])
    ? preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)$_GET['channel_id']))
    : GMM_CHANNEL_ID;
if ($channelId === '' || strlen($channelId) > 40) {
    $channelId = GMM_CHANNEL_ID;
}

$cacheTtlSec = isset($_GET['ttl']) && is_numeric($_GET['ttl'])
    ? max(45, min(600, (int)$_GET['ttl']))
    : GMM_DEFAULT_CACHE_SEC;

$channelCacheFile = ($channelId === GMM_CHANNEL_ID)
    ? $rssCacheFile
    : ($cacheDir . '/msd_yt_rss_' . $channelId . '.xml');

$xml = '';
$useCache = is_file($channelCacheFile)
    && (time() - (int)@filemtime($channelCacheFile) < $cacheTtlSec);

if ($useCache) {
    $xml = (string)@file_get_contents($channelCacheFile);
}

if ($xml === '') {
    // Prefer YouTube's real-time UU uploads playlist feed (updates immediately without channel_id edge lag)
    $feedUrls = [];
    if (strpos($channelId, 'UC') === 0 && strlen($channelId) === 24) {
        $uploadsId = 'UU' . substr($channelId, 2);
        $feedUrls[] = 'https://www.youtube.com/feeds/videos.xml?playlist_id=' . rawurlencode($uploadsId) . '&_t=' . time();
    }
    $feedUrls[] = 'https://www.youtube.com/feeds/videos.xml?channel_id=' . rawurlencode($channelId) . '&_t=' . time();

    foreach ($feedUrls as $feedUrl) {
        if (function_exists('curl_init')) {
            $ch = curl_init($feedUrl);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_TIMEOUT        => 8,
                CURLOPT_CONNECTTIMEOUT => 5,
                CURLOPT_USERAGENT      => 'Mozilla/5.0 (compatible; MSD-GMM-Proxy/1.1)'
            ]);
            $fetched = curl_exec($ch);
            $code    = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if (is_string($fetched) && $code >= 200 && $code < 300 && strpos($fetched, '<feed') !== false) {
                $xml = $fetched;
                break;
            }
        } else {
            $ctx = stream_context_create([
                'http' => [
                    'timeout' => 8,
                    'header'  => "User-Agent: Mozilla/5.0 (compatible; MSD-GMM-Proxy/1.1)\r\n"
                ]
            ]);
            $fetched = @file_get_contents($feedUrl, false, $ctx);
            if (is_string($fetched) && strpos($fetched, '<feed') !== false) {
                $xml = $fetched;
                break;
            }
        }
    }

    if ($xml !== '') {
        @file_put_contents($channelCacheFile, $xml, LOCK_EX);
    } elseif ($xml === '' && is_file($channelCacheFile)) {
        // Stale cache fallback if YouTube momentarily hiccups
        $xml = (string)@file_get_contents($channelCacheFile);
    }
}

if ($xml === '') {
    respondGmmJson(502, ['ok' => false, 'error' => 'Unable to fetch YouTube RSS feed', 'dismissedIds' => $dismissedIds]);
}

$episodes = [];
if (preg_match_all('/<entry>([\s\S]*?)<\/entry>/i', $xml, $matches)) {
    foreach ($matches[1] as $entryXml) {
        $vid   = preg_match('/<yt:videoId>([^<]+)<\/yt:videoId>/i', $entryXml, $m1) ? trim($m1[1]) : '';
        $title = preg_match('/<title>([^<]+)<\/title>/i', $entryXml, $m2) ? html_entity_decode(trim($m2[1]), ENT_QUOTES | ENT_XML1, 'UTF-8') : '';
        $pub   = preg_match('/<published>([^<]+)<\/published>/i', $entryXml, $m3) ? trim($m3[1]) : '';
        $link  = preg_match('/<link[^>]+href="([^"]+)"/i', $entryXml, $m4) ? trim($m4[1]) : '';

        if (strlen($vid) !== 11 || $pub === '') continue;
        // Skip YouTube Shorts (/shorts/<id>) — only include full episodes (/watch?v=<id>)
        if (stripos($link, '/shorts/') !== false) continue;

        $ts = strtotime($pub);
        if ($ts === false) continue;

        $episodes[] = [
            'videoId'      => $vid,
            'title'        => $title,
            'published'    => gmdate('c', $ts),
            'publishedMs'  => $ts * 1000,
            'link'         => $link !== '' ? $link : ('https://www.youtube.com/watch?v=' . $vid),
            'thumbnailUrl' => 'https://i.ytimg.com/vi/' . $vid . '/maxresdefault.jpg'
        ];
    }
}

respondGmmJson(200, [
    'ok'           => true,
    'channelId'    => $channelId,
    'episode'      => $episodes[0] ?? null,
    'episodes'     => array_slice($episodes, 0, 5),
    'dismissedIds' => $dismissedIds
]);
