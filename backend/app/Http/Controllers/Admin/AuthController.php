<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\InvalidCredentials;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ChangePasswordRequest;
use App\Http\Requests\Admin\LoginRequest;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use App\Services\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Signs in and returns a Bearer token that carries one ability: the role.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        /** @var User|null $user */
        $user = User::where('email', $request->string('email')->lower()->value())->first();

        // Hash even when there is no such account, so the answer takes the same time.
        $passwordOk = Hash::check($request->string('password')->value(), $user->password ?? Hash::make('x'));

        if (! $user || ! $passwordOk || ! $user->is_active) {
            Audit::record('auth.login_failed', null, ['email' => $request->string('email')->lower()->value()]);

            throw InvalidCredentials::make();
        }

        $minutes = (int) config('sanctum.expiration');
        $token = $user->createToken(config('admin.token_name'), [$user->role->value], now()->addMinutes($minutes));

        $user->forceFill(['last_login_at' => now()])->saveQuietly();
        Audit::record('auth.login', $user, [], $user);

        return response()->json(['data' => [
            'token' => $token->plainTextToken,
            'expires_at' => $token->accessToken->expires_at?->toIso8601String(),
            'user' => new AdminUserResource($user),
        ]]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => new AdminUserResource($request->user())]);
    }

    /**
     * Revokes the token that made the request, nothing else.
     */
    public function logout(Request $request): Response
    {
        $user = $request->user();
        Audit::record('auth.logout', $user, [], $user);
        $user->currentAccessToken()->delete();

        return response()->noContent();
    }

    /**
     * Changes the caller's own password. Their other sessions end; this one stays.
     */
    public function password(ChangePasswordRequest $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($request->string('current_password')->value(), $user->password)) {
            throw ValidationException::withMessages(['current_password' => [__('admin.current_password_wrong')]]);
        }

        $user->preserveTokenId = $user->currentAccessToken()->getKey();
        $user->update([
            'password' => $request->string('password')->value(),
            'password_changed_at' => now(),
        ]);

        return response()->noContent();
    }
}
