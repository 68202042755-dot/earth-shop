<?php
declare(strict_types=1);

session_set_cookie_params([
    'httponly' => true,
    'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Strict',
    'path' => '/',
]);
session_start();

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readAdmin(): ?array
{
    $path = __DIR__ . '/data/admin.json';
    if (!is_file($path)) {
        return null;
    }

    $contents = file_get_contents($path);
    $admin = $contents === false ? null : json_decode($contents, true);
    return is_array($admin) ? $admin : null;
}

function requestBody(): array
{
    $body = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($body) ? $body : [];
}

function verifyCsrf(): void
{
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['csrf'] ?? '';
    if (!is_string($provided) || !is_string($expected) || $expected === '' || !hash_equals($expected, $provided)) {
        respond(['error' => 'เซสชันหมดอายุ กรุณาลองใหม่'], 403);
    }
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && $action === 'status') {
    if (!isset($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    respond([
        'setupRequired' => readAdmin() === null,
        'authenticated' => isset($_SESSION['admin']),
        'username' => $_SESSION['admin'] ?? null,
        'csrfToken' => $_SESSION['csrf'],
    ]);
}

if ($method !== 'POST') {
    respond(['error' => 'ไม่รองรับคำขอนี้'], 405);
}

verifyCsrf();
$body = requestBody();

if ($action === 'setup') {
    $remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!in_array($remoteAddress, ['127.0.0.1', '::1'], true)) {
        respond(['error' => 'ตั้งค่าผู้ดูแลได้จากเครื่องนี้เท่านั้น'], 403);
    }
    if (readAdmin() !== null) {
        respond(['error' => 'มีบัญชีผู้ดูแลแล้ว กรุณาเข้าสู่ระบบ'], 409);
    }

    $username = trim((string) ($body['username'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    if (strlen($username) < 3 || strlen($username) > 40 || strlen($password) < 10) {
        respond(['error' => 'ชื่อผู้ใช้ต้องมี 3-40 ตัวอักษร และรหัสผ่านอย่างน้อย 10 ตัวอักษร'], 422);
    }

    $dataDirectory = __DIR__ . '/data';
    if (!is_dir($dataDirectory) && !mkdir($dataDirectory, 0700, true) && !is_dir($dataDirectory)) {
        respond(['error' => 'สร้างพื้นที่จัดเก็บผู้ดูแลไม่สำเร็จ'], 500);
    }
    $admin = ['username' => $username, 'passwordHash' => password_hash($password, PASSWORD_DEFAULT)];
    $saved = file_put_contents($dataDirectory . '/admin.json', json_encode($admin, JSON_UNESCAPED_UNICODE), LOCK_EX);
    if ($saved === false) {
        respond(['error' => 'บันทึกบัญชีผู้ดูแลไม่สำเร็จ'], 500);
    }

    session_regenerate_id(true);
    $_SESSION['admin'] = $username;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(['authenticated' => true, 'username' => $username, 'csrfToken' => $_SESSION['csrf']]);
}

if ($action === 'login') {
    $admin = readAdmin();
    $username = trim((string) ($body['username'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    if ($admin === null || !hash_equals((string) $admin['username'], $username) || !password_verify($password, (string) $admin['passwordHash'])) {
        respond(['error' => 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['admin'] = $username;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(['authenticated' => true, 'username' => $username, 'csrfToken' => $_SESSION['csrf']]);
}

if ($action === 'logout') {
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(['authenticated' => false, 'csrfToken' => $_SESSION['csrf']]);
}

respond(['error' => 'ไม่พบคำสั่งนี้'], 404);