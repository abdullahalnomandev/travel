<?php

namespace App\Http\Controllers\Concerns;

use App\Services\ActivityLogService;

trait LogsActivity
{
    protected function activityLog(): ActivityLogService
    {
        return app(ActivityLogService::class);
    }
}
