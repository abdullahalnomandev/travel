<?php

namespace App\Support;

use Illuminate\Http\Request;

class Pagination
{
    public const PER_PAGE = 20;

    /**
     * Upper bound for a client-supplied page size. The dashboards let a user pick
     * their rows per page, so the value has to be clamped before it reaches a query.
     */
    public const MAX_PER_PAGE = 100;

    /** Page size requested as "show everything". */
    public const ALL = 'all';

    /**
     * Hard ceiling for an "All" request, so one table view can never ask the
     * database for an unbounded result set.
     */
    public const MAX_ALL_PER_PAGE = 1000;

    public static function perPage(Request $request, int $default = self::PER_PAGE): int
    {
        $raw = $request->input('per_page');

        if (is_string($raw) && strtolower($raw) === self::ALL) {
            return self::MAX_ALL_PER_PAGE;
        }

        $value = $request->integer('per_page', $default);

        return max(1, min($value, self::MAX_PER_PAGE));
    }
}
