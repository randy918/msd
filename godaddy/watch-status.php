<?php
// =============================================================================
// ⌚ WATCH-STATUS.PHP - GoDaddy Live Telemetry Endpoint for Amazfit Active Max
// Version: 1.1
// Last Updated: 2026-11-26 03:32 pm CST
//
// Deployment:
//   Upload to https://randymillerportfolio.com/api/watch-status.php
//   (same /api/ folder as onecall-proxy.php, sharing /api/cache/)
//
// Endpoints:
//   GET  /api/watch-status.php?write=1&token=...&bat=84&free=... -> Save vitals (firewall-safe GET)
//   POST /api/watch-status.php                                   -> Save vitals (JSON body)
//   GET  /api/watch-status.php                                   -> Read latest vitals for MSD
// =============================================================================

declare(strict_types=1);

const ENDPOINT_VERSION = '1.2';
const SHARED_TOKEN     = 'rm_zepp_active_max_v1';
const LOCAL_TIMEZONE   = 'America/Chicago';

date_default_timezone_set(LOCAL_TIMEZONE);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Watch-Token');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir        = __DIR__ . '/cache';
$statusFile      = $cacheDir . '/watch_status.json';
$phoneStatusFile = $cacheDir . '/phone_status.json';

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}

function respondJson(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function pickNumericInt(array $src, array $keys, bool $roundFloat = false): ?int {
    foreach ($keys as $k) {
        if (isset($src[$k]) && $src[$k] !== '' && is_numeric($src[$k])) {
            $val = $roundFloat ? (int)round((float)$src[$k]) : (int)$src[$k];
            if ($val >= 0) {
                return $val;
            }
        }
    }
    return null;
}

function buildAndSaveRecord(array $src, string $statusFile): array {
    $nowSec = time();
    $prev = [];
    if (is_file($statusFile)) {
        $rawPrev = @file_get_contents($statusFile);
        $decoded = is_string($rawPrev) ? json_decode($rawPrev, true) : null;
        if (is_array($decoded)) {
            $prev = $decoded;
        }
    }

    $batPct = pickNumericInt($src, ['batteryPct', 'bat'], true);
    if ($batPct !== null) {
        $batPct = max(0, min(100, $batPct));
    } elseif (isset($prev['batteryPct']) && is_numeric($prev['batteryPct'])) {
        $batPct = (int)$prev['batteryPct'];
    }

    // Preserve last known disk/RAM metrics when Zepp OS background sync_service omits getDiskInfo()
    $pickOrPrev = static function (array $keys, string $prevKey) use ($src, $prev): ?int {
        $fresh = pickNumericInt($src, $keys);
        if ($fresh !== null) {
            return $fresh;
        }
        return (isset($prev[$prevKey]) && is_numeric($prev[$prevKey])) ? (int)$prev[$prevKey] : null;
    };

    $record = [
        'ok'               => true,
        'version'          => ENDPOINT_VERSION,
        'device'           => (string)($src['device'] ?? ($prev['device'] ?? 'Amazfit Active Max')),
        'batteryPct'       => $batPct,
        'storageFreeBytes' => $pickOrPrev(['storageFreeBytes', 'free'], 'storageFreeBytes'),
        'storageTotalBytes'=> $pickOrPrev(['storageTotalBytes', 'total'], 'storageTotalBytes'),
        'watchfaceBytes'   => $pickOrPrev(['watchfaceBytes', 'wf'], 'watchfaceBytes'),
        'appBytes'         => $pickOrPrev(['appBytes', 'app'], 'appBytes'),
        'musicBytes'       => $pickOrPrev(['musicBytes', 'music'], 'musicBytes'),
        'systemBytes'      => $pickOrPrev(['systemBytes', 'sys'], 'systemBytes'),
        'ramFreeBytes'     => $pickOrPrev(['ramFreeBytes', 'ramFree'], 'ramFreeBytes'),
        'ramUsedBytes'     => $pickOrPrev(['ramUsedBytes', 'ramUsed'], 'ramUsedBytes'),
        'ramTotalBytes'    => $pickOrPrev(['ramTotalBytes', 'ramTotal'], 'ramTotalBytes'),
        'watchTsMs'        => pickNumericInt($src, ['watchTsMs', 'ts']) ?? ($nowSec * 1000),
        'receivedAtSec'    => $nowSec,
        'receivedAtHuman'  => date('Y-m-d h:i:s a T', $nowSec)
    ];

    $bytesWritten = @file_put_contents(
        $statusFile,
        json_encode($record, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
        LOCK_EX
    );
    $record['written']    = ($bytesWritten !== false && $bytesWritten > 0);
    $record['hasData']    = true;
    $record['ageSeconds'] = 0;
    return $record;
}

// 0) iPhone Battery endpoints (?phoneWrite=1&token=...&bat=82&charging=1  and  ?phone=1)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && (string)($_GET['phoneWrite'] ?? '') === '1') {
    $queryToken  = (string)($_GET['token'] ?? '');
    $headerToken = (string)($_SERVER['HTTP_X_WATCH_TOKEN'] ?? '');
    if ($queryToken !== SHARED_TOKEN && $headerToken !== SHARED_TOKEN) {
        respondJson(403, ['ok' => false, 'error' => 'Invalid token']);
    }
    $nowSec = time();
    $batPct = pickNumericInt($_GET, ['batteryPct', 'battery', 'bat'], true);
    if ($batPct !== null) {
        $batPct = max(0, min(100, $batPct));
    }
    $chargingRaw = strtolower(trim((string)($_GET['charging'] ?? '')));
    $charging = ($chargingRaw === '1' || $chargingRaw === 'true' || $chargingRaw === 'yes');
    $record = [
        'ok'              => true,
        'version'         => ENDPOINT_VERSION,
        'device'          => (string)($_GET['device'] ?? 'iPhone'),
        'batteryPct'      => $batPct,
        'charging'        => $charging,
        'receivedAtSec'   => $nowSec,
        'receivedAtHuman' => date('Y-m-d h:i:s a T', $nowSec),
    ];
    $written = @file_put_contents(
        $phoneStatusFile,
        json_encode($record, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
        LOCK_EX
    );
    $record['written']    = ($written !== false && $written > 0);
    $record['hasData']    = ($batPct !== null);
    $record['ageSeconds'] = 0;
    respondJson($record['written'] ? 200 : 500, $record);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && (string)($_GET['phone'] ?? '') === '1') {
    if (!file_exists($phoneStatusFile)) {
        respondJson(200, [
            'ok'      => true,
            'version' => ENDPOINT_VERSION,
            'hasData' => false,
            'device'  => 'iPhone',
            'message' => 'Waiting for first sync from iPhone Shortcut'
        ]);
    }
    $rawPhone = @file_get_contents($phoneStatusFile);
    $dataPhone = is_string($rawPhone) ? json_decode($rawPhone, true) : null;
    if (!is_array($dataPhone)) {
        respondJson(200, ['ok' => true, 'version' => ENDPOINT_VERSION, 'hasData' => false, 'device' => 'iPhone']);
    }
    $rx = isset($dataPhone['receivedAtSec']) && is_numeric($dataPhone['receivedAtSec']) ? (int)$dataPhone['receivedAtSec'] : time();
    $dataPhone['hasData']    = isset($dataPhone['batteryPct']) && is_numeric($dataPhone['batteryPct']);
    $dataPhone['ageSeconds'] = max(0, time() - $rx);
    respondJson(200, $dataPhone);
}

// 1) Firewall-safe GET write (?write=1&token=...&bat=...&free=...) — same proven path as onecall-proxy.php
if ($_SERVER['REQUEST_METHOD'] === 'GET' && (string)($_GET['write'] ?? '') === '1') {
    $queryToken  = (string)($_GET['token'] ?? '');
    $headerToken = (string)($_SERVER['HTTP_X_WATCH_TOKEN'] ?? '');
    if ($queryToken !== SHARED_TOKEN && $headerToken !== SHARED_TOKEN) {
        respondJson(403, ['ok' => false, 'error' => 'Invalid watch token']);
    }
    $saved = buildAndSaveRecord($_GET, $statusFile);
    respondJson($saved['written'] ? 200 : 500, $saved);
}

// 2) Standard POST write (JSON body)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        respondJson(400, ['ok' => false, 'error' => 'Empty request body']);
    }

    $body = json_decode($raw, true);
    if (!is_array($body)) {
        respondJson(400, ['ok' => false, 'error' => 'Invalid JSON payload']);
    }

    $headerToken = (string)($_SERVER['HTTP_X_WATCH_TOKEN'] ?? '');
    $bodyToken   = (string)($body['token'] ?? '');
    if ($headerToken !== SHARED_TOKEN && $bodyToken !== SHARED_TOKEN) {
        respondJson(403, ['ok' => false, 'error' => 'Invalid watch token']);
    }

    $saved = buildAndSaveRecord($body, $statusFile);
    respondJson($saved['written'] ? 200 : 500, $saved);
}

// 3) GET read -> Return latest watch telemetry (with live server-calculated ageSeconds)
if (!file_exists($statusFile)) {
    respondJson(200, [
        'ok'      => true,
        'version' => ENDPOINT_VERSION,
        'hasData' => false,
        'device'  => 'Amazfit Active Max',
        'message' => 'Waiting for first sync from eco-sync'
    ]);
}

$raw  = @file_get_contents($statusFile);
$data = $raw !== false ? json_decode($raw, true) : null;
if (!is_array($data)) {
    respondJson(200, [
        'ok'      => true,
        'version' => ENDPOINT_VERSION,
        'hasData' => false,
        'device'  => 'Amazfit Active Max'
    ]);
}

$receivedSec        = isset($data['receivedAtSec']) ? (int)$data['receivedAtSec'] : time();
$data['hasData']    = true;
$data['ageSeconds'] = max(0, time() - $receivedSec);
respondJson(200, $data);
