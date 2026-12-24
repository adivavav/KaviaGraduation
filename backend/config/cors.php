<?php

$allowedOrigins = array_filter(array_map(
    'trim',
    explode(',', (string) env('FRONTEND_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000'))
));

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => $allowedOrigins,
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Content-Type', 'Accept', 'Authorization', 'X-Requested-With'],
    'exposed_headers' => [],
    'max_age' => 600,
    'supports_credentials' => false,
];
