<?php
// =============================================================================
// ☁️ ONECALL-PROXY.PHP - Shared GoDaddy Sub-API Cache for MSD & Weather Apps
// Version: 1.0
// Last Updated: 2026-11-22 02:23 pm CST
//
// Purpose:
//   Acts as a single shared 5-minute cache buffer in front of OpenWeather
//   OneCall 3.0 so multiple apps (MSD + Weather) across multiple devices share
//   one cached JSON payload per location (e.g. Tulsa: 36.10_-95.93) and track
//   exact global daily API call usage.
//
// Usage:
//   GET /api/onecall-proxy.php                       -> Default Tulsa, OK
//   GET /api/onecall-proxy.php?lat=36.103&lon=-95.927 -> Specific coordinates
//   GET /api/onecall-proxy.php?status=1              -> View daily usage (0 API calls)
// =============================================================================

declare(strict_types=1);

const PROXY_VERSION       = '1.0';
const OPENWEATHER_API_KEY = 'd1a7fcdb2d6f38c6b216b37322444de9';
const DEFAULT_LAT         = 36.10336;   // Tulsa, OK
const DEFAULT_LON         = -95.92734;  // Tulsa, OK
const CACHE_TTL_SECONDS   = 300;        // 5 minutes shared buffer
const DAILY_CALL_LIMIT    = 1000;       // OpenWeather free tier daily allowance
const LOCAL_TIMEZONE      = 'America/Chicago';

date_default_timezone_set(LOCAL_TIMEZONE);

// CORS & JSON headers (works seamlessly from GoDaddy, localhost, Mac, and iPhone)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir  = __DIR__ . '/cache';
$usageFile = $cacheDir . '/api_usage.json';

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}

function nowHuman(): string {
    return date('Y-m-d h:i:s a T');
}

function todayDateStr(): string {
    return date('Y-m-d');
}

function readUsage(string $usageFile): array {
    $today = todayDateStr();
    $default = [
        'proxy_version'   => PROXY_VERSION,
        'date'            => $today,
        'calls_today'     => 0,
        'daily_limit'     => DAILY_CALL_LIMIT,
        'calls_remaining' => DAILY_CALL_LIMIT,
        'last_call_at'    => null
    ];

    if (!file_exists($usageFile)) {
        return $default;
    }

    $raw = @file_get_contents($usageFile);
    if ($raw === false) {
        return $default;
    }

    $data = json_decode($raw, true);
    if (!is_array($data) || ($data['date'] ?? '') !== $today) {
        return $default;
    }

    $calls = (int)($data['calls_today'] ?? 0);
    return [
        'proxy_version'   => PROXY_VERSION,
        'date'            => $today,
        'calls_today'     => $calls,
        'daily_limit'     => DAILY_CALL_LIMIT,
        'calls_remaining' => max(0, DAILY_CALL_LIMIT - $calls),
        'last_call_at'    => $data['last_call_at'] ?? null
    ];
}

function incrementUsage(string $usageFile): array {
    $today = todayDateStr();
    $fp = @fopen($usageFile, 'c+');
    if (!$fp) {
        $usage = readUsage($usageFile);
        $usage['calls_today']++;
        $usage['calls_remaining'] = max(0, DAILY_CALL_LIMIT - $usage['calls_today']);
        $usage['last_call_at'] = nowHuman();
        return $usage;
    }

    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $data = $raw ? json_decode($raw, true) : null;

    if (!is_array($data) || ($data['date'] ?? '') !== $today) {
        $calls = 0;
    } else {
        $calls = (int)($data['calls_today'] ?? 0);
    }

    $calls++;
    $updated = [
        'proxy_version'   => PROXY_VERSION,
        'date'            => $today,
        'calls_today'     => $calls,
        'daily_limit'     => DAILY_CALL_LIMIT,
        'calls_remaining' => max(0, DAILY_CALL_LIMIT - $calls),
        'last_call_at'    => nowHuman()
    ];

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($updated, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return $updated;
}

function fetchRemoteJson(string $url): ?string {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 12,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_SSL_VERIFYPEER => true
        ]);
        $body = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($body !== false && $code >= 200 && $code < 300) {
            return $body;
        }
        return null;
    }

    $ctx = stream_context_create(['http' => ['timeout' => 12]]);
    $body = @file_get_contents($url, false, $ctx);
    return $body !== false ? $body : null;
}

// Status-only inspection endpoint (?status=1) — 0 OpenWeather calls
if (isset($_GET['status']) && $_GET['status'] !== '0') {
    $usage = readUsage($usageFile);
    echo json_encode([
        '_proxy' => array_merge($usage, [
            'cache_ttl_seconds' => CACHE_TTL_SECONDS,
            'checked_at'        => nowHuman()
        ])
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

// Parse & sanitize coordinates (defaults to Tulsa, OK)
$lat = isset($_GET['lat']) && is_numeric($_GET['lat']) ? (float)$_GET['lat'] : DEFAULT_LAT;
$lon = isset($_GET['lon']) && is_numeric($_GET['lon']) ? (float)$_GET['lon'] : DEFAULT_LON;
$units = (isset($_GET['units']) && in_array($_GET['units'], ['imperial', 'metric', 'standard'], true))
    ? $_GET['units']
    : 'imperial';

// Round to 2 decimal places (~1.1 km) so MSD and Weather share the exact same Tulsa cache file
$latKey = number_format($lat, 2, '.', '');
$lonKey = number_format($lon, 2, '.', '');
$locationKey = "{$latKey}_{$lonKey}_{$units}";
$cacheFile   = $cacheDir . "/onecall_{$locationKey}.json";

$nowTs = time();
$cachedData = null;
$cacheAge   = null;

if (file_exists($cacheFile)) {
    $rawCached = @file_get_contents($cacheFile);
    if ($rawCached !== false) {
        $decoded = json_decode($rawCached, true);
        if (is_array($decoded) && isset($decoded['_cached_ts'])) {
            $cachedData = $decoded;
            $cacheAge   = max(0, $nowTs - (int)$decoded['_cached_ts']);
        }
    }
}

// 1. CACHE HIT: Serve shared duplicate with 0 OpenWeather API calls
if ($cachedData !== null && $cacheAge !== null && $cacheAge < CACHE_TTL_SECONDS) {
    $usage = readUsage($usageFile);
    $payload = $cachedData['data'];
    $payload['_proxy'] = [
        'proxy_version'     => PROXY_VERSION,
        'cache_status'      => 'HIT',
        'cache_age_seconds' => $cacheAge,
        'cache_ttl_seconds' => CACHE_TTL_SECONDS,
        'fetched_at'        => $cachedData['fetched_at'] ?? nowHuman(),
        'location_key'      => $locationKey,
        'calls_today'       => $usage['calls_today'],
        'daily_limit'       => $usage['daily_limit'],
        'calls_remaining'   => $usage['calls_remaining'],
        'usage_date'        => $usage['date']
    ];
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

// 2. CACHE MISS: Fetch fresh full OneCall 3.0 payload once for all devices/apps
$owUrl = sprintf(
    'https://api.openweathermap.org/data/3.0/onecall?lat=%s&lon=%s&appid=%s&units=%s',
    rawurlencode((string)$lat),
    rawurlencode((string)$lon),
    rawurlencode(OPENWEATHER_API_KEY),
    rawurlencode($units)
);

$freshRaw = fetchRemoteJson($owUrl);
$freshData = $freshRaw !== null ? json_decode($freshRaw, true) : null;

if (is_array($freshData) && isset($freshData['current'])) {
    $usage = incrementUsage($usageFile);
    $fetchedAt = nowHuman();

    $cacheRecord = [
        'proxy_version' => PROXY_VERSION,
        'location_key'  => $locationKey,
        'fetched_at'    => $fetchedAt,
        '_cached_ts'    => $nowTs,
        'data'          => $freshData
    ];
    @file_put_contents(
        $cacheFile,
        json_encode($cacheRecord, JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );

    $freshData['_proxy'] = [
        'proxy_version'     => PROXY_VERSION,
        'cache_status'      => 'MISS',
        'cache_age_seconds' => 0,
        'cache_ttl_seconds' => CACHE_TTL_SECONDS,
        'fetched_at'        => $fetchedAt,
        'location_key'      => $locationKey,
        'calls_today'       => $usage['calls_today'],
        'daily_limit'       => $usage['daily_limit'],
        'calls_remaining'   => $usage['calls_remaining'],
        'usage_date'        => $usage['date']
    ];
    echo json_encode($freshData, JSON_UNESCAPED_SLASHES);
    exit;
}

// 3. STALE FALLBACK: If OpenWeather hiccups, serve last known cached data cleanly
if ($cachedData !== null && isset($cachedData['data'])) {
    $usage = readUsage($usageFile);
    $payload = $cachedData['data'];
    $payload['_proxy'] = [
        'proxy_version'     => PROXY_VERSION,
        'cache_status'      => 'STALE_FALLBACK',
        'cache_age_seconds' => $cacheAge,
        'cache_ttl_seconds' => CACHE_TTL_SECONDS,
        'fetched_at'        => $cachedData['fetched_at'] ?? null,
        'location_key'      => $locationKey,
        'calls_today'       => $usage['calls_today'],
        'daily_limit'       => $usage['daily_limit'],
        'calls_remaining'   => $usage['calls_remaining'],
        'usage_date'        => $usage['date']
    ];
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

http_response_code(502);
echo json_encode([
    'error'  => 'Unable to reach OpenWeather OneCall 3.0 and no cached data available.',
    '_proxy' => readUsage($usageFile)
]);
