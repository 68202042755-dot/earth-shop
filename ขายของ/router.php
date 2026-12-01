<?php
declare(strict_types=1);

$requestPath = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

if (str_contains($requestPath, "\0") || preg_match('#(^|/)\.\.(?:/|$)#', $requestPath)) {
    http_response_code(404);
    exit;
}

if (preg_match('#^/data(?:/|$)#', $requestPath)) {
    http_response_code(404);
    exit;
}

if ($requestPath === '/api.php') {
    return false;
}

$requestedFile = realpath(__DIR__ . $requestPath);
$projectRoot = realpath(__DIR__);
if ($requestedFile !== false && $projectRoot !== false && str_starts_with($requestedFile, $projectRoot) && is_file($requestedFile)) {
    return false;
}

if ($requestPath === '/') {
    readfile(__DIR__ . '/index.html');
    exit;
}

http_response_code(404);
echo 'Not found';