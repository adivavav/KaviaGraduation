<?php

namespace App\Http\Middleware;

use App\Models\AdminToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateAdminToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $rawToken = $request->bearerToken();
        if (! is_string($rawToken) || strlen($rawToken) < 32) {
            return response()->json([
                'message' => 'Sesi admin tidak ditemukan. Silakan login terlebih dahulu.',
            ], 401);
        }

        $tokenHash = hash('sha256', $rawToken);
        $tokenRecord = AdminToken::with('user')
            ->where('token_hash', $tokenHash)
            ->first();

        if (! $tokenRecord || ! $tokenRecord->user || $tokenRecord->expires_at->isPast()) {
            if ($tokenRecord && $tokenRecord->expires_at->isPast()) {
                $tokenRecord->delete();
            }

            return response()->json([
                'message' => 'Sesi admin telah kedaluwarsa atau tidak valid. Silakan login kembali.',
            ], 401);
        }

        $tokenRecord->forceFill(['last_used_at' => now()])->save();

        $request->attributes->set('admin_user', $tokenRecord->user);
        $request->attributes->set('admin_token', $tokenRecord);

        return $next($request);
    }
}
