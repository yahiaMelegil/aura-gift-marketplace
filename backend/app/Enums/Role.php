<?php

namespace App\Enums;

/**
 * The two kinds of admin accounts. The value is also the Sanctum ability the token carries.
 */
enum Role: string
{
    case Admin = 'admin';
    case Staff = 'staff';
}
