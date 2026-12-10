<?php
// =============================================================================
// 🔍 VIEW-PREFS.PHP - Persistent Layout, Magnification (mag) & Panning Store
// Version: 1.1
//
// Deployment:
//   Upload to https://randymillerportfolio.com/api/view-prefs.php
//   (same /api/ folder as watch-status.php, storing in /api/cache/msd_view_prefs.json)
//
// Endpoints:
//   GET  /api/view-prefs.php
//        -> Returns full JSON { sun, world, layout, updatedAt }
//   GET  /api/view-prefs.php?write=1&scope=sun&step=2&panX=10.5&panY=-4.2
//   GET  /api/view-prefs.php?write=1&scope=world&key=zMCea32gpmg&step=3&panX=8.0&panY=-2.5
//   GET  /api/view-prefs.php?write=1&scope=layout&data=<urlencoded JSON>
//        -> Firewall-safe save (no CORS preflight, atomic LOCK_EX write)
//   POST /api/view-prefs.php (JSON body: { scope, ... })
//        -> Alternate POST save
// =============================================================================

declare(strict_types=1);

const VIEW_PREFS_VERSION = '1.1';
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

function defaultLayoutState(): array {
    return [
        'comicSize'    => '2x4',
        'comicVisible' => true,
        'comicAuto'    => true,
        'comicMode'    => 'all',
        'comicLast'    => null,
        'pbSize'       => '1x2',
        'pbVisible'    => true,
        'pbAuto'       => true,
        'pbMode'       => 'all',
        'pbLastKey'    => '',
        'worldVisible' => true,
        'worldAuto'    => true,
        'worldCamId'   => '',
        'gmmDismissed' => [],
        'ytProgress'   => [],
        'ytDurations'  => [],
        'cams'         => [
            'msdCellSkycamA' => 1,
            'msdCellSkycamB' => 1,
            'msdCellTcCam'   => 1,
            'msdCellNature'  => 2,
            'msdCellY1'      => 1,
            'msdCellY2'      => 1
        ],
        'updatedAt'    => 0
    ];
}

function sanitizeLayoutPatch(array $existing, array $patch, int $nowMs): array {
    $out = array_merge(defaultLayoutState(), $existing);

    $validComicSizes = ['1x2', '2x4', '3x6', '4x8', '4x6'];
    if (isset($patch['comicSize']) && in_array((string)$patch['comicSize'], $validComicSizes, true)) {
        $cs = (string)$patch['comicSize'];
        $out['comicSize'] = ($cs === '4x6') ? '4x8' : $cs;
    }

    $validPbSizes = ['1x2', '2x4'];
    if (isset($patch['pbSize']) && in_array((string)$patch['pbSize'], $validPbSizes, true)) {
        $out['pbSize'] = (string)$patch['pbSize'];
    }

    foreach (['comicVisible', 'comicAuto', 'pbVisible', 'pbAuto', 'worldVisible', 'worldAuto'] as $boolKey) {
        if (array_key_exists($boolKey, $patch)) {
            $out[$boolKey] = (bool)$patch[$boolKey];
        }
    }

    $validModes = ['all', 'liked', 'loved'];
    foreach (['comicMode', 'pbMode'] as $modeKey) {
        if (isset($patch[$modeKey]) && in_array((string)$patch[$modeKey], $validModes, true)) {
            $out[$modeKey] = (string)$patch[$modeKey];
        }
    }

    if (array_key_exists('comicLast', $patch)) {
        if (is_array($patch['comicLast'])) {
            $ck = substr(trim((string)($patch['comicLast']['key'] ?? '')), 0, 180);
            $cl = substr((string)($patch['comicLast']['label'] ?? ''), 0, 240);
            $ci = substr(trim((string)($patch['comicLast']['imageUrl'] ?? '')), 0, 600);
            if ($ck !== '' && $ci !== '' && preg_match('#^(https?://|\./|/)#i', $ci)) {
                $out['comicLast'] = ['key' => $ck, 'label' => $cl, 'imageUrl' => $ci];
            }
        } elseif ($patch['comicLast'] === null) {
            $out['comicLast'] = null;
        }
    }

    if (array_key_exists('pbLastKey', $patch)) {
        $out['pbLastKey'] = substr(trim((string)$patch['pbLastKey']), 0, 500);
    }

    if (array_key_exists('worldCamId', $patch)) {
        $cleanCam = preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)$patch['worldCamId']));
        $out['worldCamId'] = substr((string)$cleanCam, 0, 64);
    }

    if (isset($patch['gmmDismissed']) && is_array($patch['gmmDismissed'])) {
        $existingIds = isset($out['gmmDismissed']) && is_array($out['gmmDismissed']) ? $out['gmmDismissed'] : [];
        foreach ($patch['gmmDismissed'] as $vid) {
            $vidStr = trim((string)$vid);
            if (preg_match('/^[A-Za-z0-9_-]{11}$/', $vidStr) && !in_array($vidStr, $existingIds, true)) {
                $existingIds[] = $vidStr;
            }
        }
        if (count($existingIds) > 40) {
            $existingIds = array_slice($existingIds, -40);
        }
        $out['gmmDismissed'] = array_values($existingIds);
    }

    if (isset($patch['ytProgress']) && is_array($patch['ytProgress'])) {
        $existingProg = isset($out['ytProgress']) && is_array($out['ytProgress']) ? $out['ytProgress'] : [];
        foreach ($patch['ytProgress'] as $vid => $rawSec) {
            $vidStr = trim((string)$vid);
            if (!preg_match('/^[A-Za-z0-9_-]{11}$/', $vidStr)) continue;
            if ($rawSec === null || (is_numeric($rawSec) && (float)$rawSec <= 0)) {
                unset($existingProg[$vidStr]);
            } elseif (is_numeric($rawSec) && (float)$rawSec < 86400) {
                $existingProg[$vidStr] = (int)round((float)$rawSec);
            }
        }
        if (count($existingProg) > 40) {
            $existingProg = array_slice($existingProg, -40, 40, true);
        }
        $out['ytProgress'] = $existingProg;
    }

    if (isset($patch['ytDurations']) && is_array($patch['ytDurations'])) {
        $existingDur = isset($out['ytDurations']) && is_array($out['ytDurations']) ? $out['ytDurations'] : [];
        foreach ($patch['ytDurations'] as $vid => $rawDur) {
            $vidStr = trim((string)$vid);
            if (!preg_match('/^[A-Za-z0-9_-]{11}$/', $vidStr)) continue;
            if ($rawDur === null || (is_numeric($rawDur) && (float)$rawDur <= 0)) {
                unset($existingDur[$vidStr]);
            } elseif (is_numeric($rawDur) && (float)$rawDur < 86400) {
                $existingDur[$vidStr] = (int)round((float)$rawDur);
            }
        }
        if (count($existingDur) > 60) {
            $existingDur = array_slice($existingDur, -60, 60, true);
        }
        $out['ytDurations'] = $existingDur;
    }

    if (isset($patch['cams']) && is_array($patch['cams'])) {
        $allowedCams = ['msdCellSkycamA', 'msdCellSkycamB', 'msdCellTcCam', 'msdCellNature'];
        if (!isset($out['cams']) || !is_array($out['cams'])) {
            $out['cams'] = defaultLayoutState()['cams'];
        }
        foreach ($patch['cams'] as $cid => $rawVal) {
            $cidStr = (string)$cid;
            $isYChannel = (bool)preg_match('/^msdCellY\d{1,4}$/', $cidStr);
            if ((in_array($cidStr, $allowedCams, true) || $isYChannel) && is_numeric($rawVal)) {
                $out['cams'][$cidStr] = max(1, min(4, (int)$rawVal));
            }
        }
    }

    $out['updatedAt'] = $nowMs;
    return $out;
}

function loadPrefs(string $prefsFile): array {
    $base = [
        'version'   => VIEW_PREFS_VERSION,
        'sun'       => ['step' => 0, 'panX' => 0.0, 'panY' => 0.0],
        'world'     => [],
        'layout'    => defaultLayoutState(),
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
    if (isset($decoded['layout']) && is_array($decoded['layout'])) {
        $prevUpdated = isset($decoded['layout']['updatedAt']) && is_numeric($decoded['layout']['updatedAt'])
            ? (int)$decoded['layout']['updatedAt']
            : 0;
        $base['layout'] = sanitizeLayoutPatch($base['layout'], $decoded['layout'], $prevUpdated);
    }
    if (isset($decoded['updatedAt']) && is_numeric($decoded['updatedAt'])) {
        $base['updatedAt'] = (int)$decoded['updatedAt'];
    }
    $base['version'] = VIEW_PREFS_VERSION;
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
if (!in_array($scope, ['sun', 'world', 'layout', 'layout_reset'], true)) {
    respondJson(400, ['ok' => false, 'error' => 'Invalid scope (expected sun, world, layout, or layout_reset)']);
}

$prefs = loadPrefs($prefsFile);
$nowMs = (int)round(microtime(true) * 1000);

if ($scope === 'sun') {
    $step = isset($src['step']) && is_numeric($src['step'])
        ? max(0, min(MAX_MAG_STEP, (int)round((float)$src['step'])))
        : 0;
    $panX = $step > 0 ? clampFloat($src['panX'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;
    $panY = $step > 0 ? clampFloat($src['panY'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;

    $prefs['sun'] = [
        'step'      => $step,
        'panX'      => $panX,
        'panY'      => $panY,
        'updatedAt' => $nowMs
    ];
} elseif ($scope === 'world') {
    $step = isset($src['step']) && is_numeric($src['step'])
        ? max(0, min(MAX_MAG_STEP, (int)round((float)$src['step'])))
        : 0;
    $panX = $step > 0 ? clampFloat($src['panX'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;
    $panY = $step > 0 ? clampFloat($src['panY'] ?? 0, -MAX_PAN_PCT, MAX_PAN_PCT) : 0.0;

    $rawKey = isset($src['key']) ? trim((string)$src['key']) : '';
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
} elseif ($scope === 'layout') {
    $patch = null;
    if (isset($src['layout']) && is_array($src['layout'])) {
        $patch = $src['layout'];
    } elseif (isset($src['data']) && is_string($src['data'])) {
        $decoded = json_decode($src['data'], true);
        if (is_array($decoded)) {
            $patch = $decoded;
        }
    }
    if (!is_array($patch)) {
        respondJson(400, ['ok' => false, 'error' => 'Missing valid layout JSON payload']);
    }
    $prefs['layout'] = sanitizeLayoutPatch($prefs['layout'] ?? defaultLayoutState(), $patch, $nowMs);
} elseif ($scope === 'layout_reset') {
    $defaults = defaultLayoutState();
    $prefs['layout'] = sanitizeLayoutPatch($prefs['layout'] ?? $defaults, [
        'comicSize' => $defaults['comicSize'],
        'pbSize'    => $defaults['pbSize'],
        'cams'      => $defaults['cams']
    ], $nowMs);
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
