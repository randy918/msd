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

const ENDPOINT_VERSION = '1.1';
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

$cacheDir   = __DIR__ . '/cache';
$statusFile = $cacheDir . '/watch_status.json';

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
    $batPct = pickNumericInt($src, ['batteryPct', 'bat'], true);
    if ($batPct !== null) {
        $batPct = max(0, min(100, $batPct));
    }

    $record = [
        'ok'               => true,
        'version'          => ENDPOINT_VERSION,
        'device'           => (string)($src['device'] ?? 'Amazfit Active Max'),
        'batteryPct'       => $batPct,
        'storageFreeBytes' => pickNumericInt($src, ['storageFreeBytes', 'free']),
        'storageTotalBytes'=> pickNumericInt($src, ['storageTotalBytes', 'total']),
        'watchfaceBytes'   => pickNumericInt($src, ['watchfaceBytes', 'wf']),
        'appBytes'         => pickNumericInt($src, ['appBytes', 'app']),
        'musicBytes'       => pickNumericInt($src, ['musicBytes', 'music']),
        'systemBytes'      => pickNumericInt($src, ['systemBytes', 'sys']),
        'ramFreeBytes'     => pickNumericInt($src, ['ramFreeBytes', 'ramFree']),
        'ramUsedBytes'     => pickNumericInt($src, ['ramUsedBytes', 'ramUsed']),
        'ramTotalBytes'    => pickNumericInt($src, ['ramTotalBytes', 'ramTotal']),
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
