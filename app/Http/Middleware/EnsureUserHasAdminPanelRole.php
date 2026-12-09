<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasAdminPanelRole
{
    public function handle(Request $request, Closure $next, string ...$allowedRoles): Response
    {
        $user = $request->user();

        // Tanpa parameter, pertahankan akses panel lama. Route operasional
        // menggunakan panel:admin,owner agar role lain ditolak di backend.
        $allowed = $allowedRoles === []
            ? $user?->hasAdminPanelRole()
            : in_array($user?->role, $allowedRoles, true);

        abort_unless($allowed, 403);

        return $next($request);
    }
}
