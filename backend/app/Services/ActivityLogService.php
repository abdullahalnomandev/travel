<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class ActivityLogService
{
    public function log(
        ?User $actor,
        string $module,
        string $action,
        string $description,
        ?Request $request = null,
        ?array $metadata = null,
        ?string $subjectType = null,
        ?int $subjectId = null,
    ): ActivityLog {
        [$actorName, $actorRole] = $this->resolveActor($actor);

        return ActivityLog::query()->create([
            'user_id' => $actor?->id,
            'actor_name' => $actorName,
            'actor_role' => $actorRole,
            'module' => $module,
            'action' => $action,
            'description' => $description,
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'metadata' => $metadata,
        ]);
    }

    public function logSystem(
        string $module,
        string $action,
        string $description,
        ?array $metadata = null,
        ?string $subjectType = null,
        ?int $subjectId = null,
    ): ActivityLog {
        return $this->log(null, $module, $action, $description, null, $metadata, $subjectType, $subjectId);
    }

    public function paginate(array $filters = [], int $perPage = 15): LengthAwarePaginator
    {
        $query = ActivityLog::query()->orderByDesc('created_at');

        if (! empty($filters['search'])) {
            $like = '%'.$filters['search'].'%';
            $query->where(function (Builder $builder) use ($like) {
                $builder->where('description', 'like', $like)
                    ->orWhere('module', 'like', $like)
                    ->orWhere('actor_name', 'like', $like);
            });
        }

        if (! empty($filters['actor']) && $filters['actor'] !== 'All Actors') {
            $query->where('actor_name', $filters['actor']);
        }

        if (! empty($filters['action']) && $filters['action'] !== 'All Actions') {
            $query->where('action', $filters['action']);
        }

        if (! empty($filters['module']) && $filters['module'] !== 'All Modules') {
            $query->where('module', $filters['module']);
        }

        if (! empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        return $query->paginate($perPage);
    }

    public function actorOptions(): array
    {
        return ActivityLog::query()
            ->select('actor_name')
            ->distinct()
            ->orderBy('actor_name')
            ->pluck('actor_name')
            ->all();
    }

    public function format(ActivityLog $log): array
    {
        return [
            'id' => $log->id,
            'admin' => $log->actor_name,
            'actorRole' => $log->actor_role,
            'module' => $log->module,
            'action' => $log->action,
            'description' => $log->description,
            'ip' => $log->ip_address ?? '—',
            'time' => $log->created_at?->toIso8601String(),
            'metadata' => $log->metadata,
        ];
    }

    private function resolveActor(?User $actor): array
    {
        if (! $actor) {
            return ['System', 'system'];
        }

        return [$actor->name, $actor->role ?? 'user'];
    }
}
