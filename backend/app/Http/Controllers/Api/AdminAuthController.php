<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:160'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
        ], [
            'email.required' => 'Email admin wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Kata sandi wajib diisi.',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Email atau kata sandi admin tidak sesuai.',
            ], 401);
        }

        // Purge expired tokens for this admin user
        AdminToken::where('user_id', $user->id)
            ->where('expires_at', '<', now())
            ->delete();

        $rawToken = bin2hex(random_bytes(32));
        $expiresAt = now()->addHours(12);

        AdminToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => $expiresAt,
            'last_used_at' => now(),
        ]);

        return response()->json([
            'token' => $rawToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'admin' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->attributes->get('admin_user');
        /** @var AdminToken $token */
        $token = $request->attributes->get('admin_token');

        return response()->json([
            'admin' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
            'expires_at' => $token->expires_at->toIso8601String(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var AdminToken|null $token */
        $token = $request->attributes->get('admin_token');
        $token?->delete();

        return response()->json([
            'message' => 'Anda telah keluar dari dashboard admin.',
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:160'],
        ], [
            'email.required' => 'Email admin wajib diisi.',
            'email.email' => 'Format email tidak valid.',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        // Neutral response prevents user enumeration in production
        $neutralMessage = 'Jika email terdaftar sebagai admin, kode reset 6 digit telah dikirim dan berlaku 15 menit.';

        if (! $user) {
            return response()->json([
                'message' => $neutralMessage,
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => hash('sha256', $code),
                'created_at' => now(),
            ]
        );

        try {
            Mail::raw(
                "Kode reset password admin Kavia Graduation Anda adalah: {$code}\n\nKode ini berlaku selama 15 menit. Abaikan pesan ini jika Anda tidak meminta reset password.",
                function ($message) use ($email): void {
                    $message->to($email)->subject('Kode Reset Password Admin - Kavia Graduation');
                }
            );
        } catch (\Throwable $e) {
            Log::warning('Admin password reset mail delivery fallback to log', [
                'email' => $email,
                'error' => $e->getMessage(),
            ]);
        }

        $response = [
            'message' => $neutralMessage,
            'expires_in_minutes' => 15,
        ];

        // Expose verification code only in local/testing environments when no external SMTP is configured
        if (app()->environment(['local', 'testing'])) {
            $response['dev_reset_code'] = $code;
        }

        return response()->json($response);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:160'],
            'code' => ['required', 'string', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ], [
            'email.required' => 'Email admin wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'code.required' => 'Kode verifikasi 6 digit wajib diisi.',
            'code.digits' => 'Kode verifikasi harus berupa 6 angka.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak sama.',
        ]);

        $email = strtolower(trim($validated['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record || ! $record->created_at) {
            return response()->json([
                'message' => 'Kode reset tidak ditemukan atau sudah tidak berlaku. Silakan minta kode baru.',
            ], 422);
        }

        if (Carbon::parse($record->created_at)->addMinutes(15)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();

            return response()->json([
                'message' => 'Kode reset sudah kedaluwarsa (lebih dari 15 menit). Silakan minta kode baru.',
            ], 422);
        }

        if (! hash_equals((string) $record->token, hash('sha256', $validated['code']))) {
            return response()->json([
                'message' => 'Kode verifikasi tidak sesuai. Periksa kembali 6 angka kode reset Anda.',
            ], 422);
        }

        $user = User::where('email', $email)->first();
        if (! $user) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();

            return response()->json([
                'message' => 'Akun admin tidak ditemukan.',
            ], 404);
        }

        $user->password = Hash::make($validated['password']);
        $user->save();

        // Single-use token cleanup & revoke all existing admin sessions
        DB::table('password_reset_tokens')->where('email', $email)->delete();
        AdminToken::where('user_id', $user->id)->delete();

        return response()->json([
            'message' => 'Password admin berhasil diperbarui. Silakan masuk menggunakan password baru Anda.',
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string', 'min:8', 'max:128'],
            'new_password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ], [
            'current_password.required' => 'Password lama wajib diisi.',
            'new_password.required' => 'Password baru wajib diisi.',
            'new_password.min' => 'Password baru minimal 8 karakter.',
            'new_password.confirmed' => 'Konfirmasi password baru tidak sama.',
        ]);

        /** @var User $user */
        $user = $request->attributes->get('admin_user');
        /** @var AdminToken|null $currentToken */
        $currentToken = $request->attributes->get('admin_token');

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Password lama yang Anda masukkan tidak sesuai.',
            ], 422);
        }

        $user->password = Hash::make($validated['new_password']);
        $user->save();

        // Revoke other active sessions while keeping current session logged in
        if ($currentToken) {
            AdminToken::where('user_id', $user->id)
                ->where('id', '!=', $currentToken->id)
                ->delete();
        }

        return response()->json([
            'message' => 'Password admin berhasil diganti.',
        ]);
    }
}
