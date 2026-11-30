<?php

namespace App\Services\Bokun;

use App\Models\BokunSyncRun;

/**
 * Keeps one progress reporter per run so counters are not double-buffered.
 */
class BokunSyncProgressFactory
{
    /** @var array<int, BokunSyncProgress> */
    private array $reporters = [];

    public function for(BokunSyncRun $run): BokunSyncProgress
    {
        return $this->reporters[$run->id] ??= new BokunSyncProgress($run);
    }
}
