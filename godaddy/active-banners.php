<?php
// =============================================================================
// 🚨 ACTIVE-BANNERS.PHP - Single-Source Weather Banner Broadcaster for MSD
// Version: 1.0
// Last Updated: 2026-12-12
//
// Deployment:
//   Upload to https://randymillerportfolio.com/api/active-banners.php
//   (same /api/ folder as onecall-proxy.php, sharing /api/cache/)
//
// Endpoints:
//   POST /api/active-banners.php -> Weather app broadcasts its live alerts[]
//   GET  /api/active-banners.php -> MSD reads the latest broadcast snapshot
// =============================================================================

declare(strict_types=1);

const ENDPOINT_VERSION = '1.0';
const LOCAL_TIMEZONE   = 'America/Chicago';
const MAX_BANNERS      = 30;
const MAX_TEXT_LEN     = 4000;

date_default_timezone_set(LOCAL_TIMEZONE);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir   = __DIR__ . '/cache';
$bannerFile = $cacheDir . '/active_banners.json';

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}

function respondJson(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function cleanStr($value, int $maxLen = 200): string {
    if (!is_string($value) && !is_numeric($value)) {
        return '';
    }
    $s = trim((string)$value);
    if (strlen($s) > $maxLen) {
        $s = substr($s, 0, $maxLen);
    }
    return $s;
}

function sanitizeAlert(array $raw): ?array {
    $event = cleanStr($raw['event'] ?? '', 180);
    if ($event === '') {
        return null;
    }

    $subtitleLines = [];
    if (isset($raw['subtitleLines']) && is_array($raw['subtitleLines'])) {
        foreach (array_slice($raw['subtitleLines'], 0, 3) as $line) {
            $cleaned = cleanStr($line, 80);
            if ($cleaned !== '') {
                $subtitleLines[] = $cleaned;
            }
        }
    }

    $start = (isset($raw['start']) && is_numeric($raw['start']) && (int)$raw['start'] > 0)
        ? (int)$raw['start']
        : null;
    $end = (isset($raw['end']) && is_numeric($raw['end']) && (int)$raw['end'] > 0)
        ? (int)$raw['end']
        : null;

    $out = [
        'event'       => $event,
        'sender_name' => cleanStr($raw['sender_name'] ?? '', 160),
        'description' => cleanStr($raw['description'] ?? '', MAX_TEXT_LEN),
        'start'       => $start,
        'end'         => $end
    ];

    if ($subtitleLines !== []) {
        $out['subtitleLines'] = $subtitleLines;
    }
    $countdown = cleanStr($raw['countdown'] ?? '', 80);
    if ($countdown !== '') {
        $out['countdown'] = $countdown;
    }
    $modalSubtitle = cleanStr($raw['modalSubtitle'] ?? '', 160);
    if ($modalSubtitle !== '') {
        $out['modalSubtitle'] = $modalSubtitle;
    }
    $color = cleanStr($raw['color'] ?? '', 80);
    if ($color !== '') {
        $out['color'] = $color;
    }
    $icon = cleanStr($raw['icon'] ?? '', 200);
    if ($icon !== '') {
        $out['icon'] = $icon;
    }
    if (!empty($raw['isSpaceWeather'])) {
        $out['isSpaceWeather'] = true;
    }
    $spaceClass = cleanStr($raw['spaceClass'] ?? '', 16);
    if ($spaceClass !== '') {
        $out['spaceClass'] = $spaceClass;
    }
    $modalHtml = cleanStr($raw['modalHtml'] ?? '', MAX_TEXT_LEN);
    if ($modalHtml !== '') {
        $out['modalHtml'] = $modalHtml;
    }

    return $out;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $rawBody = file_get_contents('php://input');
    $decoded = is_string($rawBody) ? json_decode($rawBody, true) : null;

    if (!is_array($decoded) || !isset($decoded['alerts']) || !is_array($decoded['alerts'])) {
        respondJson(400, [
            'ok'    => false,
            'error' => 'Expected JSON body with an alerts array.'
        ]);
    }

    $nowSec = time();
    $cleanAlerts = [];
    $seen = [];

    foreach (array_slice($decoded['alerts'], 0, MAX_BANNERS) as $item) {
        if (!is_array($item)) {
            continue;
        }
        $alert = sanitizeAlert($item);
        if ($alert === null) {
            continue;
        }
        if ($alert['end'] !== null && $alert['end'] <= $nowSec) {
            continue;
        }
        $key = strtoupper($alert['event']);
        if (isset($seen[$key])) {
            continue;
        }
        $seen[$key] = true;
        $cleanAlerts[] = $alert;
    }

    $record = [
        'ok'             => true,
        'version'        => ENDPOINT_VERSION,
        'source'         => cleanStr($decoded['source'] ?? 'weather', 64),
        'weatherVersion' => cleanStr($decoded['weatherVersion'] ?? '', 32),
        'updatedAtSec'   => $nowSec,
        'updatedAtHuman' => date('Y-m-d h:i:s a T', $nowSec),
        'alerts'         => $cleanAlerts
    ];

    $tmpFile = $bannerFile . '.tmp';
    $json = json_encode($record, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    $written = ($json !== false) ? @file_put_contents($tmpFile, $json, LOCK_EX) : false;
    if ($written === false || !@rename($tmpFile, $bannerFile)) {
        @unlink($tmpFile);
        respondJson(500, [
            'ok'    => false,
            'error' => 'Failed to write cache/active_banners.json'
        ]);
    }

    respondJson(200, $record);
}

// GET: return latest broadcast snapshot (filtering out any newly expired alerts)
if (!is_file($bannerFile)) {
    respondJson(200, [
        'ok'      => true,
        'version' => ENDPOINT_VERSION,
        'hasData' => false,
        'alerts'  => []
    ]);
}

$raw = @file_get_contents($bannerFile);
$data = is_string($raw) ? json_decode($raw, true) : null;
if (!is_array($data)) {
    respondJson(200, [
        'ok'      => true,
        'version' => ENDPOINT_VERSION,
        'hasData' => false,
        'alerts'  => []
    ]);
}

$nowSec = time();
$updatedAtSec = isset($data['updatedAtSec']) && is_numeric($data['updatedAtSec'])
    ? (int)$data['updatedAtSec']
    : 0;
$activeAlerts = [];
foreach (($data['alerts'] ?? []) as $alert) {
    if (!is_array($alert)) {
        continue;
    }
    if (isset($alert['end']) && is_numeric($alert['end']) && (int)$alert['end'] > 0 && (int)$alert['end'] <= $nowSec) {
        continue;
    }
    $activeAlerts[] = $alert;
}

respondJson(200, [
    'ok'             => true,
    'version'        => ENDPOINT_VERSION,
    'hasData'        => $updatedAtSec > 0,
    'source'         => $data['source'] ?? 'weather',
    'weatherVersion' => $data['weatherVersion'] ?? '',
    'updatedAtSec'   => $updatedAtSec,
    'updatedAtHuman' => $data['updatedAtHuman'] ?? '',
    'ageSec'         => $updatedAtSec > 0 ? max(0, $nowSec - $updatedAtSec) : null,
    'alerts'         => $activeAlerts
]);
