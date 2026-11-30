## Bókun synchronisation

Vendor Bókun syncs run on the queue so the HTTP request that starts one returns
immediately and normal API traffic is never blocked behind a long sync.

This requires `QUEUE_CONNECTION=database` (already set in `.env`) **and a running
queue worker**:

```bash
php artisan queue:work --queue=default --tries=1 --timeout=1800
```

Without a worker, a sync stays `queued`; after 10 minutes it is closed as failed
with a message telling the vendor the worker is not running.

Each run is recorded in `bokun_sync_runs` (with a progress log in
`bokun_sync_events`), which is the source of truth the vendor dashboard polls for
live progress. A run can be stopped from the UI: the job notices the stop flag
between items, finishes the item it is on, and keeps everything already synced.
The next sync resumes by skipping the Bókun ids the stopped run already handled.


<!-- Security scan triggered at 2026-10-07 11:48:50 -->