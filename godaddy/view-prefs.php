<?php
// =============================================================================
// 🔍 VIEW-PREFS.PHP - Persistent Magnification (mag) & Panning Store for MSD
// Version: 1.0
//
// Deployment:
//   Upload to https://randymillerportfolio.com/api/view-prefs.php
//   (same /api/ folder as watch-status.php, storing in /api/cache/msd_view_prefs.json)
//
// Endpoints:
//   GET  /api/view-prefs.php
//        -> Returns full JSON { sun: { step, panX, panY }, world: { "<id>": { step, panX, panY } } }
//   GET  /api/view-prefs.php?write=1&scope=sun&step=2&panX=10.5&panY=-4.2
//   GET  /api/view-prefs.php?write=1&scope=world&key=zMCea32gpmg&step=3&panX=8.0&panY=-2.5
//        -> Firewall-safe save (no CORS preflight, atomic LOCK_EX write)
//   POST /api/view-prefs.php (JSON body: { scope, key?, step, panX, panY })
//        -> Alternate POST save
// =============================================================================

declare(strict_types=1);

const VIEW_PREFS_VERSION = '1.0';
const MAX_MAG_STEP       = 12;
const MAX_PAN_PCT        = 200.0;

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$cacheDir  = __DIR__ . '/cache';
$prefsFile = $cacheDir . '/msd_view_prefs.json';

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}

function respondJson(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function loadPrefs(string $prefsFile): array {
    $base = [
        'version'   => VIEW_PREFS_VERSION,
        'sun'       => ['step' => 0, 'panX' => 0.0, 'panY' => 0.0],
        'world'     => [],
        'updatedAt' => 0
    ];
    if (!is_file($prefsFile)) {
        return $base;
    }
    $raw = @file_get_contents($prefsFile);
    $decoded = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($decoded)) {
        return $base;
    }
    if (isset($decoded['sun']) && is_array($decoded['sun'])) {
        $base['sun'] = $decoded['sun'];
    }
    if (isset($decoded['world']) && is_array($decoded['world'])) {
        $base['world'] = $decoded['world'];
    }
    if (isset($decoded['updatedAt']) && is_numeric($decoded['updatedAt'])) {
        $base['updatedAt'] = (int)$decoded['updatedAt'];
    }
    return $base;
}

function clampFloat($val, float $min, float $max): float {
    if (!is_numeric($val)) return 0.0;
    $f = (float)$val;
    if ($f < $min) return $min;
    if ($f > $max) return $max;
    return round($f, 3);
}

$isWrite = ($_SERVER['REQUEST_METHOD'] === 'POST') || (isset($_GET['write']) && $_GET['write'] === '1');

if (!$isWrite) {
    $prefs = loadPrefs($prefsFile);
    // Ensure empty world serializes as {} instead of []
    if (empty($prefs['world'])) {
        $prefs['world'] = new stdClass();
    }
    respondJson(200, $prefs);
}

$src = $_GET;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = @file_get_contents('php://input');
    $json = is_string($body) ? json_decode($body, true) : null;
    if (is_array($json)) {
        $src = array_merge($src, $json);
    }
}

$scope = isset($src['scope']) ? strtolower(trim((string)$src['scope'])) : '';
if ($scope !== 'sun' && $scope !== 'world') {
    respondJson(400, ['ok' => false, 'error' => 'Invalid scope (expected sun or world)']);
}

$step = isset($src['step']) && is_numeric($src['step'])
    ? max(0, min(MAX_MAG_STEP, (int)round((float)$src['step'])))
    : 0;
$panX = $step > 0 ? clampFloat($src['panX'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;
$panY = $step > 0 ? clampFloat($src['panY'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;

$prefs = loadPrefs($prefsFile);
$nowMs = (int)round(microtime(true) * 1000);

if ($scope === 'sun') {
    $prefs['sun'] = [
        'step'      => $step,
        'panX'      => $panX,
        'panY'      => $panY,
        'updatedAt' => $nowMs
    ];
} else {
    $rawKey = isset($src['key']) ? trim((string)$src['key']) : '';
    // Allow YouTube IDs & WetMet UIDs (alphanumeric, -, _)
    $key = preg_replace('/[^A-Za-z0-9_-]/', '', $rawKey);
    if ($key === '' || strlen($key) > 64) {
        respondJson(400, ['ok' => false, 'error' => 'Invalid world channel key']);
    }
    if ($step === 0 && $panX === 0.0 && $panY === 0.0) {
        unset($prefs['world'][$key]);
    } else {
        $prefs['world'][$key] = [
            'step'      => $step,
            'panX'      => $panX,
            'panY'      => $panY,
            'updatedAt' => $nowMs
        ];
    }
}

$prefs['updatedAt'] = $nowMs;
$savePayload = $prefs;
if (empty($savePayload['world'])) {
    $savePayload['world'] = new stdClass();
}

$encoded = json_encode($savePayload, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
if ($encoded === false || @file_put_contents($prefsFile, $encoded, LOCK_EX) === false) {
    respondJson(500, ['ok' => false, 'error' => 'Failed to write view prefs file']);
}

respondJson(200, ['ok' => true, 'prefs' => $savePayload]);
