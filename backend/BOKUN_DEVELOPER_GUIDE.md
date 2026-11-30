# Nordova — Bókun Integration Developer Guide

এই গাইডটি ব্যাকএন্ডের (Laravel) Bókun integration বোঝার ও নিয়ে কাজ করার জন্য। কোড পড়ে লেখা হয়েছে, আসল Bókun-এ live call করে যাচাই করা হয়নি। যেখানে অনুমান আছে সেখানে স্পষ্ট লেখা আছে।

---

## ১. সংক্ষিপ্ত পরিচিতি

Nordova একটি tour ও ticket marketplace।

- **Tour/Activity ডেটা** আসে Bókun থেকে (sync করে নিজেদের DB-তে রাখা হয়)।
- **Payment** হয় Stripe Checkout দিয়ে।
- **Booking** Bókun-এ আগে _reserve_ হয়, Stripe-এ payment সফল হলে _confirm_ হয়।
- **Queue** ব্যবহার হয় ভারী কাজের জন্য (sync, confirm, abort)।

| বিষয়     | মান                                                           |
| --------- | ------------------------------------------------------------- |
| Framework | Laravel 12, PHP ^8.2                                          |
| Auth      | Laravel Sanctum                                               |
| Queue     | database driver (`QUEUE_CONNECTION=database`)                 |
| Payment   | Stripe Checkout (`stripe/stripe-php`)                         |
| Realtime  | Laravel Reverb                                                |
| PDF       | `barryvdh/laravel-dompdf`                                     |
| Bókun API | **REST v1** (`https://api.bokun.io`, `.json` path, HMAC-SHA1) |

Repo-র কাঠামো: `backend/` (Laravel API) আর `frontend/` (Next.js)। দুটো আলাদা git repo।

---

## ২. লোকাল সেটআপ

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve            # API: http://127.0.0.1:8000
```

**অবশ্যই আলাদা টার্মিনালে queue worker চালাতে হবে** (sync ও booking confirm এটির ওপর নির্ভর করে):

```bash
php artisan queue:work --queue=default --tries=1 --timeout=1800
```

Worker না চললে sync `queued` অবস্থায় আটকে থাকে। ১০ মিনিট পর সেটি স্বয়ংক্রিয়ভাবে `failed` হয়ে যায়।

### প্রয়োজনীয় `.env`

```
QUEUE_CONNECTION=database

BOKUN_BASE_URL=https://api.bokun.io
BOKUN_CURRENCY=USD
BOKUN_LANG=EN
BOKUN_SKIP_BOOKING=false     # লোকালে true দিলে Bókun-এ কোনো reserve/confirm/abort হয় না

STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
FRONTEND_URL=http://localhost:4000
```

- Bókun-এর `access_key` / `secret_key` `.env`-এ থাকে না। অ্যাডমিন প্যানেল থেকে দিতে হয়, DB-তে encrypted থাকে (§৪)।
- Stripe webhook লোকালে চালাতে: `stripe listen --forward-to localhost:8000/api/stripe/webhook` (বিস্তারিত `STRIPE_SETUP.md`)।

> **নিরাপত্তা:** লোকালে যতক্ষণ না দরকার, `BOKUN_SKIP_BOOKING=true` রাখুন। নইলে টেস্ট order আসল Bókun-এ reserve হবে।

---

## ৩. আর্কিটেকচার এক নজরে

```
                 ┌────────────── Admin UI ──────────────┐
                 │  /admin/bokun/*  (accounts, sync)    │
                 └───────────────┬──────────────────────┘
                                 ▼
 AdminBokunController → BokunSyncManager ──► bokun_sync_runs / bokun_sync_events
                                 │
                                 ▼ dispatch
                        SyncBokunToursJob (queue)
                                 │
                                 ▼
                      BokunTourSyncService ──► BokunClient ──► Bókun REST v1
                                 │
                                 ▼
                    tours, tour_options, tour_images, categories

 Customer → POST /api/orders (OrderController)
                 └► BokunBookingService::reserve ──► Bókun (RESERVE_FOR_EXTERNAL_PAYMENT)
 Stripe webhook → OrderPaidCheckoutService
                 ├► ConfirmBokunBookingJob ──► Bókun confirm-reserved
                 └► FulfillOrderJob       ──► Ticket PDF + email
 Stripe expired/failed → AbortBokunReservationJob ──► Bókun abort-reserved
```

### প্রধান ফাইলগুলো

| কাজ                               | ফাইল                                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| HTTP client + signature           | `app/Services/Bokun/BokunClient.php`                                                                  |
| Sync lifecycle (start/stop/stale) | `app/Services/Bokun/BokunSyncManager.php`                                                             |
| Tour ডেটা map করা                 | `app/Services/Bokun/BokunTourSyncService.php` (~২০০০ লাইন)                                            |
| Progress ও stop flag              | `app/Services/Bokun/BokunSyncProgress.php`                                                            |
| Availability + দাম                | `app/Services/Bokun/BokunAvailabilityService.php`                                                     |
| Reserve / confirm / abort         | `app/Services/Bokun/BokunBookingService.php`                                                          |
| টাকার হিসাব                       | `BokunMoney.php`, `BokunBookingAmount.php`                                                            |
| Jobs                              | `app/Jobs/{SyncBokunToursJob, ConfirmBokunBookingJob, AbortBokunReservationJob, FulfillOrderJob}.php` |
| Admin API                         | `app/Http/Controllers/Admin/{AdminBokunController, AdminBokunAccountController}.php`                  |
| Stripe webhook                    | `app/Http/Controllers/StripeWebhookController.php`                                                    |
| Paid-order pipeline               | `app/Services/OrderPaidCheckoutService.php`                                                           |

---

## ৪. Credentials ও Account

- `bokun_accounts` **টেবিল:** এক বা একাধিক Bókun অ্যাকাউন্ট (`name`, `access_key`, `secret_key` (encrypted cast), `currency`, `is_active`)। archive/restore করা যায়।
- `bokun_settings` **(singleton):** enable flag, শেষ sync-এর অবস্থা (`last_synced_at`, `last_sync_status`, `last_sync_created/updated`)। পুরনো credentials fallback হিসেবে এখানেও থাকতে পারে।
- `BokunSetting::apiClient()` সবসময় `BokunAccount::primary()`-এর credentials নেয়। না থাকলে singleton-এর।
- Credentials যাচাই: `POST /api/admin/bokun/test` (ভেতরে `ping()` = `searchActivities(1, 1)`)।

> ⚠️ **Known issue:** `tours.bokun_account_id` sync-এর সময় সেভ হয়, কিন্তু availability/reserve/confirm/abort সবসময় primary account-এর client নেয়। একাধিক account থাকলে দ্বিতীয় account-এর tour-এর booking ভুল key-তে যাবে। §১৩ দেখুন।

---

## ৫. Bókun API client (`BokunClient`)

**Auth (REST v1):** প্রতিটি request-এ তিনটি header।

```
X-Bokun-Date:      gmdate('Y-m-d H:i:s')
X-Bokun-AccessKey: <access_key>
X-Bokun-Signature: base64( HMAC_SHA1( date + accessKey + METHOD + pathWithQuery, secretKey ) )
```

`pathWithQuery`-তে সবসময় `lang` ও `currency` query যায়।

**ব্যবহৃত endpoint:**

| মেথড                | Bókun endpoint                                | কোথায় ব্যবহার                           |
| ------------------- | --------------------------------------------- | ---------------------------------------- |
| `searchActivities`  | `POST /activity.json/search`                  | sync-এ activity ID সংগ্রহ (page size ৫০) |
| `getActivity`       | `GET /activity.json/{id}`                     | tour-এর পূর্ণ ডেটা                       |
| `getAvailabilities` | `GET /activity.json/{id}/availabilities`      | slot ও দাম                               |
| `getPriceList`      | `GET /activity.json/{id}/price-list`          | দাম                                      |
| `getPickupPlaces`   | `GET /activity.json/{id}/pickup-places`       | pickup/dropoff                           |
| `checkoutOptions`   | `POST /checkout.json/options/booking-request` | checkout প্রশ্ন                          |
| `submitCheckout`    | `POST /checkout.json/submit`                  | reserve                                  |
| `confirmReserved`   | `POST /checkout.json/confirm-reserved/{code}` | payment-এর পর confirm                    |
| `abortReserved`     | `POST /booking.json/{code}/abort-reserved`    | reservation বাতিল                        |
| `getBooking`        | `GET /booking.json/booking/{code}`            | বুকিং পড়া                               |

**আচরণ:** timeout ৪৫ সেকেন্ড, 429-এ `BokunException`, error body থেকে বার্তা ও field error বের করে, null মান বাদ দিয়ে JSON পাঠায়। সব call `Log::info('[bokun-sync] ...')` দিয়ে লগ হয়।

**Bókun-এর স্পেক** (`https://api-docs.bokun.dev/rest-v1.yaml`) থেকে যাচাই করা তথ্য:

- `activityType` enum: `DAY_TOUR_OR_ACTIVITY`, `MULTI_DAY_TOUR`, `ATTRACTION`, `EVENT`। `TRANSPORT` **নেই।**
- `productCategory` enum: `ACTIVITIES`, `TRANSPORT`, `ACCOMMODATION`, `CAR_RENTALS`।
- Transport route আলাদা API: `/route.json/list`, `/route.json/{id}`, `/route.json/check-availability`।
- আমরা ব্যবহার করি না কিন্তু আছে: `/activity.json/active-ids`, `/activity.json/list-updated`।
- `ActivityQuery`-তে `activityType`/`productCategory` ফিল্টার নেই (আছে `facetFilters`, `textFilter`, `vendorId` ইত্যাদি)।

---

## ৬. Tour Sync

### ৬.১ লাইফসাইকেল

Run-এর status: `queued → running → (stopping) → completed | stopped | failed`।

1. অ্যাডমিন `POST /api/admin/bokun/sync` (ঐচ্ছিক: নির্দিষ্ট `account_ids`)।
2. `BokunSyncManager::start()`:

- Bókun enabled ও credentials আছে কি না দেখে।
- ইতিমধ্যে active run থাকলে সেটাই ফেরত দেয় (`started: false`)।
- `bokun_sync_runs` row তৈরি করে। `active_sync_lock` unique কলাম থাকায় একসাথে একটাই run চলতে পারে (race হলে MySQL error 1062 ধরে মেটানো হয়)।
- আগের `stopped`/`failed` run-এর processed ID থেকে **resume checkpoint** বানায়।
- `SyncBokunToursJob::dispatch($run->id)`।

3. Job (`timeout 1800s`, `tries 1`, `ShouldBeUnique`) `BokunTourSyncService::syncPlatform()` চালায়।
4. শেষে `markCompleted` / `markStopped` / `markFailed`।

### ৬.২ Sync-এর ভেতরে

- `collectActivityIds()` — search endpoint পাতা ধরে ধরে সব ID সংগ্রহ।
- ৫টি করে chunk। প্রতিটি activity-র আগে ১২০ms বিরতি (rate limit এড়াতে)।
- প্রতিটির জন্য `getActivity` → `upsertActivity` (এবং `withLivePrices` হলে availability + price-list)।
- একটি activity fail করলে বাকিগুলো চলতে থাকে (`failed++`, event log)।
- **নতুন tour** `is_active = false` **(draft) হিসেবে তৈরি হয়।** বিদ্যমান tour-এর `is_active` অপরিবর্তিত থাকে।
- **Reconcile:** পুরো pass সফল হলে (stop/failure ছাড়া, ID তালিকা খালি নয়) যে `from_bokun` tour আর Bókun-এ নেই সেগুলো draft হয়ে যায় এবং timeline-এ রেকর্ড হয়।

### ৬.৩ Stop, stale, resume

- **Stop:** `POST /admin/bokun/sync/stop` → `stopping`। Job প্রতি item-এর মাঝে flag দেখে, চলমান item শেষ করে থামে। যা sync হয়েছে তা থাকে।
- **Stale:** ১০ মিনিট heartbeat না পেলে (`STALE_MINUTES = 10`) `activeRun()` run-টি `failed` করে। কখনো worker না ধরলে বার্তা: "queue worker চালু আছে কি না দেখুন"।
- **Resume:** পরের sync আগের run-এর processed ID `resume_skip_ids` হিসেবে skip করে।

### ৬.৪ Progress পড়া

- `GET /admin/bokun/sync/status` — বর্তমান run (stage, current item, গণনা)।
- `GET /admin/bokun/sync/history` — আগের run।
- Stage: `waiting, connecting, fetching, processing, saving, finishing`।
- বিস্তারিত লগ: `bokun_sync_events` টেবিল ও `storage/logs/laravel.log` (`[bokun-sync]` prefix)।

### ৬.৫ একক tour resync

- `POST /admin/tours/{tour}/bokun/preview` — Bókun-এর সঙ্গে পার্থক্য দেখায়।
- `POST /admin/tours/{tour}/bokun/resync` — নির্বাচিত ফিল্ড প্রয়োগ করে।

---

## ৭. Booking flow (Checkout → Payment → Confirm)

```
১. GET  /api/tours/{id}/availability            ← slot ও দাম (cache ৯০s)
২. POST /api/tours/{id}/checkout-questions      ← Bókun checkout প্রশ্ন (passenger, contact ...)
৩. POST /api/orders                            ← OrderController::store
      ├ Bókun tour হলে: BokunBookingService::reserve()
      │     checkoutOptions → submitCheckout (RESERVE_FOR_EXTERNAL_PAYMENT)
      │     ফেরত: confirmationCode, bokun_total_cents, slot, rate ...
      ├ coupon প্রয়োগ, Order (status: draft) ও Payment (pending) তৈরি
      └ Stripe Checkout session → ব্যবহারকারী redirect
৪. Stripe webhook: checkout.session.completed
      OrderPaidCheckoutService:
        Payment=paid, Order=active
        WalletService::settlePaidOrder
        ConfirmBokunBookingJob  → confirmReserved (bokun_status=confirmed)
        FulfillOrderJob         → Ticket PDF + OrderConfirmedMail (fulfilled_at)
৫. Stripe webhook: checkout.session.expired / payment_intent.payment_failed
      Order cancelled/failed, Payment failed
      AbortBokunReservationJob → abortReserved (bokun_status=aborted)
৬. charge.refunded → refund handling
```

### Status

| Entity               | মান                                                                              |
| -------------------- | -------------------------------------------------------------------------------- |
| `Order.status`       | `draft`, `active` (paid), `complete`, `canceled`, `refund_requested`, `refunded` |
| `Payment.status`     | `pending`, `paid`, `failed`, `refunded`                                          |
| `Order.bokun_status` | `reserved`, `confirmed`, `aborted`, `failed`                                     |

### Retry আচরণ

- `ConfirmBokunBookingJob`: ৫ বার, ৩০s বিরতি। সব ব্যর্থ হলে `bokun_status = failed` (এবং error log)। এটি **ম্যানুয়ালি দেখতে হবে**, কারণ গ্রাহক টাকা দিয়েছে কিন্তু Bókun-এ confirmed নয়।
- `AbortBokunReservationJob`: ৩ বার, ২০s বিরতি।
- `confirm()`/`abort()` idempotent: `bokun_status` আগেই `confirmed`/`aborted` হলে কিছু করে না।
- `FulfillOrderJob`: row lock নেয়, `fulfilled_at` থাকলে আবার চলে না। ইমেইল fail করলেও fulfillment আটকায় না।

> `OrderPaidCheckoutService` এখন confirm ও fulfill-কে আগে `dispatchSync` (webhook request-এর ভেতরেই) করে, ব্যর্থ হলে queue-তে পাঠায়। §১৩ দেখুন।

---

## ৮. ডেটা মডেল (Bókun-সংক্রান্ত)

`tours`**:** `from_bokun`, `bokun_id`, `bokun_account_id`, `experience_id`, `bokun_booking_type`, `bokun_pricing_categories`, `category`, `category_id`, `currency`, `is_active`, ... `Tour::isFromBokun()` = `from_bokun && bokun_id`।

`tour_options`**:** প্রতিটি Bókun rate-এর জন্য একটি (`bokun_rate_id`, guest সীমা)।

`orders`**:** `bokun_confirmation_code`, `bokun_booking_id`, `bokun_status`, `bokun_start_time_id`, `bokun_rate_id`, `bokun_reserved_at`, `bokun_confirmed_at`, `bokun_total_amount`, `bokun_pickup_place_id`, `bokun_dropoff_place_id`, passengers, Bókun answers।

`categories`**:** `name`, `slug`, `bokun_key` (`Category::findOrCreateByName`)।

`bokun_sync_runs` **/** `bokun_sync_events`**:** sync-এর অবস্থা, checkpoint, ইভেন্ট লগ।

`bokun_accounts`**,** `bokun_settings`**:** §৪।

---

## ৯. API রুট (Bókun-সংশ্লিষ্ট)

### Public

| মেথড | পাথ                                                                  | কাজ                              |
| ---- | -------------------------------------------------------------------- | -------------------------------- |
| GET  | `/api/tours`, `/tours/facets`, `/tours/featured`, `/tours/top-rated` | তালিকা ও ফিল্টার                 |
| GET  | `/api/tours/{id}`                                                    | বিস্তারিত                        |
| GET  | `/api/tours/{id}/availability`                                       | Bókun availability               |
| POST | `/api/tours/{id}/checkout-questions`                                 | Bókun checkout প্রশ্ন            |
| POST | `/api/orders`                                                        | order + reserve + Stripe session |
| POST | `/api/orders/confirm-checkout`                                       | checkout শেষ নিশ্চিত             |
| POST | `/api/stripe/webhook`                                                | Stripe event                     |

### Admin (`auth:sanctum` + permission middleware)

| মেথড         | পাথ                                                   | কাজ                                   |
| ------------ | ----------------------------------------------------- | ------------------------------------- |
| GET          | `/api/admin/bokun`                                    | অবস্থা ও account তালিকা               |
| POST         | `/api/admin/bokun/test`                               | credentials যাচাই                     |
| GET/POST/PUT | `/api/admin/bokun/accounts[...]`                      | account CRUD; `PUT .../accounts/sync` |
| PATCH        | `/api/admin/bokun/accounts/{id}/archive` ও `/restore` | archive/restore                       |
| POST         | `/api/admin/bokun/sync`                               | sync শুরু                             |
| GET          | `/api/admin/bokun/sync/status` / `/history`           | progress                              |
| POST         | `/api/admin/bokun/sync/stop`                          | থামানো                                |
| POST         | `/api/admin/tours/{tour}/bokun/preview` / `/resync`   | একক tour                              |

---

## ১০. Artisan কমান্ড ও শিডিউল

| কমান্ড                                                              | অবস্থা                                               |
| ------------------------------------------------------------------- | ---------------------------------------------------- |
| `bokun:sync {vendor}`                                               | ❌ **ভাঙা** — `App\Jobs\SyncVendorBokunToursJob` নেই |
| `bokun:refresh-prices`                                              | ❌ **ভাঙা** — `App\Models\VendorBokunSetting` নেই    |
| `SyncPendingStripePaymentsCommand` (pending Stripe payment sync)    | আছে                                                  |
| `ReleasePendingWalletEarnings`, `SettleMissingWalletLedgers`        | আছে                                                  |
| `SendReviewFollowUpEmails`                                          | আছে                                                  |
| `ClearOrdersCommand`, `SendAllTestEmails`, `TestEmailNotifications` | ডেভ সহায়ক                                           |

`routes/console.php`**-এ কোনো schedule নেই।** অর্থাৎ কোনো command স্বয়ংক্রিয় চলে না। cron/`schedule:run` সেট করতে হলে `routes/console.php`-এ `Schedule::command(...)` যোগ করতে হবে এবং সার্ভারে `* * * * * php artisan schedule:run` দিতে হবে। (কমান্ডের সঠিক signature `php artisan list` দিয়ে দেখে নিন।)

---

## ১১. Deploy

`deploy.sh` (সার্ভারে `/var/www/nordova/backend`):

```bash
git fetch origin && git reset --hard origin/main
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan optimize
sudo supervisorctl restart nordova-worker:*
```

- Production-এ queue worker **supervisor** দিয়ে চলে (`nordova-worker`)। কোড বদলালে worker restart জরুরি, নইলে পুরনো কোড চলবে।
- `.env`-এ `QUEUE_CONNECTION=database`, ও Stripe/Mail/Reverb key থাকতে হবে।

---

## ১২. টেস্ট ও ডিবাগ

```bash
php artisan test
php artisan test --filter=BokunSyncRunTest
php artisan test --filter=BokunBookingAmountTest
```

বিদ্যমান: `tests/Feature/BokunSyncRunTest.php`, `tests/Unit/BokunBookingAmountTest.php`। ছোট প্রকল্পের জন্য sync-এর map-করার লজিক (`BokunTourSyncService`) টেস্ট-কভারেজহীন।

### সমস্যা-সমাধান

| লক্ষণ                               | সম্ভাব্য কারণ                                      | করণীয়                                                                  |
| ----------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------- |
| Sync `queued` থেকে যায়             | queue worker বন্ধ                                  | `queue:work` চালু করুন; ১০ মিনিট পর `failed` হবে                        |
| Sync `failed`: "stopped responding" | job crash/timeout                                  | `laravel.log`-এ `[bokun-sync]` দেখুন; আবার চালান (resume হবে)           |
| 429                                 | Bókun rate limit                                   | কিছুক্ষণ পরে আবার; ১২০ms বিরতি বাড়ান                                   |
| "Bókun is not connected"            | credentials নেই/বন্ধ                               | অ্যাডমিনে account দিন, enable করুন, `test` চালান                        |
| Order `bokun_status=failed`         | confirm ৫ বার ব্যর্থ                               | `bokun_confirmation_code` দিয়ে Bókun-এ দেখুন, ম্যানুয়ালি confirm করুন |
| Tour হঠাৎ draft                     | Bókun-এ আর নেই (reconcile)                         | tour-এর timeline দেখুন (`TYPE_BOKUN_REMOVED`)                           |
| লোকালে order-এ Bókun কোড নেই        | `BOKUN_SKIP_BOOKING=true`                          | স্বাভাবিক                                                               |
| Checkout 422/502                    | `reserve()` ব্যর্থ (প্রশ্ন বাকি, slot নেই ইত্যাদি) | `publicBokunMessage` ও log দেখুন                                        |

---

## ১৩. পরিচিত সমস্যা (Backlog)

১. `bokun:sync` **ভাঙা** — `SyncVendorBokunToursJob` নেই। হয় মুছুন, নয় `SyncBokunToursJob` ব্যবহার করে লিখুন।
২. `bokun:refresh-prices` **ভাঙা** — `VendorBokunSetting` model নেই।
৩. **Multi-account:** `BokunBookingService::settingsForTour($tour)` `$tour` উপেক্ষা করে singleton/primary নেয় (`BokunBookingService.php:~924`)। `tour->bokun_account_id` অনুযায়ী client নিতে হবে (reserve, confirm, abort, availability সবখানে)।
৪. **Webhook-এর ভেতরে sync কাজ:** confirm ও fulfill `dispatchSync` হয়। Bókun ধীর হলে Stripe webhook ধীর/timeout হতে পারে (Stripe retry করবে)। queue-তে ঠেলে দেওয়া ভালো, তবে confirm ব্যর্থ হলে পর্যবেক্ষণ/alert রাখতে হবে।
৫. **Scheduler নেই** (§১০)।
৬. **Resume checkpoint:** আগের failed/stopped run-এর processed ID পরের run skip করে। ইচ্ছাকৃত, কিন্তু পুরো নতুন sync চাইলে ভুলে অনেক item skip হতে পারে। UI-তে "নতুন করে শুরু" অপশন বিবেচনা করুন।
৭. **Sync শুধু** `/activity.json`**:** Bókun-এর Transport route (`/route.json`) আনা হয় না।
৮. `activityType` শুধু category না পেলে fallback, তাই "Day Tour vs Transport" ধরন DB-তে ধরা থাকে না। সমাধানের স্পেক §১৪-তে (কোড এখনো লেখা হয়নি)।

---

## ১৪. স্পেসিফিকেশন: Tour ধরন ভাগ, Transport আলাদা ও Home page ফিল্টার

> **অবস্থা: শুধু পরিকল্পনা। এই অংশের কোনো কোড এখনো লেখা হয়নি।** এটি বাস্তবায়নের আগে অনুমোদনের জন্য স্পেসিফিকেশন।

### ১৪.১ লক্ষ্য ও গৃহীত সিদ্ধান্ত

- সব tour এখন একসঙ্গে মিশে আছে। এগুলোকে **Tour/Activity** আর **Transport** এ ভাগ করতে হবে।
- Home page-এ Tour ট্যাব ও Transfer ট্যাব আলাদাভাবে আসল ডেটা থেকে ফিল্টার চালাবে।
- **বিদ্যমান ডেমো transfer UI বাদ যাবে।** অর্থাৎ `/transfer` পেজের স্ট্যাটিক গাড়ির তালিকা, ডেমো দাম, hard-code তারিখ, ডেমো payment ধাপ আসল ডেটা-ভিত্তিক তালিকা দিয়ে প্রতিস্থাপিত হবে।
- Transport-এর booking আলাদা নতুন flow হবে না। Transport-ও একটি tour-এর মতো (Bókun activity) এবং বর্তমান checkout (§৭) ব্যবহার করবে।

### ১৪.২ বর্তমান অবস্থা (সংক্ষেপে)

- `tours.category` আসে `activityCategories`/`categories` থেকে। `activityType` শুধু fallback। ধরন রাখার আলাদা কলাম নেই।
- Transport চেনা এখন শুধু `OrderProductKind`-এ category-র লেখায় `transfer`/`transport` খুঁজে (order ফিল্টারের জন্য, অনির্ভরযোগ্য)।
- `/tours` ফিল্টার (`TourSearchSupport`): `search, location, category, travel_type, min/max_price, ratings, durations, guests, featured`। `kind`, `from`, `to` নেই।
- `/tours/facets` `locations` ও `categories` দেয় সব tour মিলিয়ে।
- Home page `HeroBookingBar`-এর Transfer ট্যাব শুধু `/transfer?from&to&pickup&return&passengers&mode&duration` URL বানায়, ব্যাকএন্ডে কিছু চায় না।

### ১৪.৩ ধরন (product kind) নির্ধারণের নিয়ম

Bókun-এর `activityType`-এর মান: `DAY_TOUR_OR_ACTIVITY`, `MULTI_DAY_TOUR`, `ATTRACTION`, `EVENT`। `TRANSPORT` **নেই।** তাই Transport চিনতে অন্য সংকেত লাগবে।

দুটি ধরন (`product_kind`):

| মান         | অর্থ                                                               |
| ----------- | ------------------------------------------------------------------ |
| `tour`      | Day tour, activity, multi-day, attraction, event, বাকি সব (ডিফল্ট) |
| `transport` | Transfer / ground transport                                        |

Sync-এর সময় একটি activity `transport` ধরা হবে যদি নিচের যেকোনো একটি সত্য হয় (অগ্রাধিকার ক্রমে):

1. `productCategory == TRANSPORT`।
2. `activityCategories` বা `categories`-এর কোনো এন্ট্রির id/code/name-এ `TRANSPORT` বা `TRANSFER` থাকে (যেমন `TRANSFERS_AND_GROUND_TRANSPORT`)।
3. (শুধু পুরনো সারির backfill-এ, যেখানে Bókun ডেটা নেই) সংরক্ষিত `category` লেখায় `transfer`/`transport` আছে।

বাকি সব `tour`।

**ম্যানুয়াল override:** অ্যাডমিন কোনো tour-এর ধরন নিজে বদলালে `product_kind_manual = true` হবে, এবং পরের sync ওই tour-এর ধরন আর বদলাবে না।

> ⚠️ উপরের নিয়মগুলো স্পেক থেকে নেওয়া, আপনার আসল ডেটায় যাচাই হয়নি। বাস্তবায়নের প্রথম ধাপ হলো একটি transfer ও একটি day tour-এর `GET /activity.json/{id}` JSON দেখে এই নিয়ম নিশ্চিত করা।

### ১৪.৪ ডেটা মডেল পরিবর্তন (`tours` টেবিল)

| কলাম                  | ধরন                     | ডিফল্ট | কাজ                         |
| --------------------- | ----------------------- | ------ | --------------------------- |
| `product_kind`        | string(20), index       | `tour` | `tour` / `transport`        |
| `activity_type`       | string(40), nullable    | null   | Bókun `activityType` অবিকৃত |
| `product_kind_manual` | boolean                 | false  | অ্যাডমিন override-এর চিহ্ন  |
| `transfer_from`       | string, nullable, index | null   | Transport-এর শুরুর স্থান    |
| `transfer_to`         | string, nullable, index | null   | Transport-এর গন্তব্য        |

বিদ্যমান সব সারি migrate-এর পর `product_kind = tour` থাকবে, তারপর backfill (§১৪.৯) সঠিক মান বসাবে।

### ১৪.৫ From / To (route) নির্ধারণ

Bókun-এ "কোথা থেকে কোথায়" কাঠামোবদ্ধ ফিল্ডে নেই। তাই:

1. **Sync-এর সময় title থেকে অনুমান:** "A to B", "A - B", "A → B", "Transfer from A to B" ধরনের প্যাটার্ন ভেঙে `transfer_from`/`transfer_to` বসানো। প্যাটার্ন না মিললে খালি।
2. **Sync শুধু খালি ঘর ভরবে।** অ্যাডমিন সংশোধন করলে পরের sync সেটি মুছবে না।
3. **অ্যাডমিন সংশোধন:** tour সম্পাদনায় `product_kind`, `transfer_from`, `transfer_to` ফিল্ড (§১৪.৬)।
4. **খালি route-ওয়ালা transport:** From/To ফিল্টারে আসবে না, তবে "সব Transport"-এ দেখা যাবে। অ্যাডমিন ড্যাশবোর্ডে "route অনুপস্থিত" ফিল্টার দেওয়া ভালো, যাতে দ্রুত ঠিক করা যায়।
5. **স্থানের নাম একরূপ করা:** "Fiumicino Airport" আর "FCO Airport" আলাদা মান হবে। প্রথম ধাপে নিয়ন্ত্রিত তালিকা (alias) নেই। অ্যাডমিন নাম মেলাবে। পরে দরকার হলে `transfer_locations` টেবিল।

### ১৪.৬ ব্যাকএন্ড API চুক্তি

`GET /api/tours`

| প্যারামিটার  | আচরণ                                                                          |
| ------------ | ----------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------- |
| `kind`       | `tour` (ডিফল্ট)                                                               | `transport` | `all`। ডিফল্ট `tour` হওয়ায় বিদ্যমান ক্লায়েন্টে Transport ঢুকবে না। |
| `from`, `to` | `transfer_from` / `transfer_to`-তে LIKE মিল (শুধু `kind=transport`-এ অর্থবহ)। |
| `guests`     | বিদ্যমান: `max_guests IS NULL OR >= guests`।                                  |
| `durations`  | বিদ্যমান বাকেট ফিল্টার। (Hourly-র জন্য §১৪.৮ দেখুন।)                          |
| বাকি         | বিদ্যমান (`search`, `location`, `category`, দাম, rating, `sort`, পেজিনেশন)।   |

`GET /api/tours/facets`

- `locations` ও `categories` শুধু `kind=tour` সারি থেকে।
- নতুন: `transfer_locations: { from: [...], to: [...] }` (প্রকাশিত transport থেকে distinct) যা From/To autocomplete চালাবে। এতে ব্যবহারকারী এমন স্থান খুঁজবে না যার জন্য আমাদের কিছু নেই।
- নতুন: `kind_counts: { tour: n, transport: n }`।

`featured`**,** `top-rated`**:** ডিফল্টে শুধু `tour`।

`TourResource` **/** `AdminTourResource`**:** `product_kind`, `activity_type`, `transfer_from`, `transfer_to` যোগ।

**Admin tour আপডেট:** `product_kind` (`tour|transport`), `transfer_from`, `transfer_to` গ্রহণ। `product_kind` পাঠালে `product_kind_manual = true`। (Bókun tour-এ বর্তমানে `location`, `category` সম্পাদনা অবরুদ্ধ, এই তিনটি ফিল্ড সেই তালিকার বাইরে রাখতে হবে।) Admin tour তালিকায় `kind` ফিল্টারও।

`OrderProductKind`**:** category-র লেখার বদলে `tours.product_kind` ব্যবহার (pickup/dropoff ID শর্ত বহাল)।

### ১৪.৭ Home page ফিল্টারের আচরণ

**Tour ট্যাব** (বিদ্যমান: Location, Category, Date): `kind=tour` সহ `/tours` সার্চ। Location/Category তালিকা শুধু tour ধরন থেকে আসবে।

**Transfer ট্যাব** (ফর্ম: From, To, Pickup date, Return date, Passengers, One way / Hourly):

| ফিল্ড                | আচরণ                                                                                                                                                                   | অবস্থা                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| From                 | `transfer_locations.from` autocomplete; `from` ফিল্টার                                                                                                                 | ✅                                                   |
| To                   | `transfer_locations.to` autocomplete; `to` ফিল্টার                                                                                                                     | ✅ (route ভরা থাকলে)                                 |
| Pickup date (ও সময়) | ফলাফলে প্রতিটি transport-এর ওই তারিখের availability দেখানো (বিদ্যমান `/tours/{id}/availability`); তারিখে slot না থাকলে "উপলব্ধ নয়"                                    | ✅ দ্বিতীয় ধাপে (ফলাফল তালিকা আসার পর প্রতি কার্ডে) |
| Passengers           | `guests` ফিল্টার                                                                                                                                                       | ✅                                                   |
| One way              | ডিফল্ট; কোনো বাড়তি ফিল্টার নেই                                                                                                                                        | ✅                                                   |
| Return date          | প্রথম সংস্করণে শুধু URL-এ বহন করা এবং tour detail/checkout-এ পূর্বপূরণ। ফেরত যাত্রা আলাদা booking (Bókun-এ activity-র round trip নেই)                                  | ⚠️ আংশিক                                             |
| Hourly               | `durations` ফিল্টার দিয়ে সম্ভব, কিন্তু কেবল যদি Bókun-এ ঘণ্টাভিত্তিক activity/rate থাকে। `tours.duration` এখন টেক্সট, নির্ভরযোগ্য ফিল্টারের জন্য সংখ্যা (ঘণ্টা) লাগবে | ❓ ডেটার ওপর নির্ভর                                  |

**ফলাফল পেজ (**`/transfer`**):** URL প্যারামিটার (`from`, `to`, `pickup`, `return`, `passengers`, `mode`, `duration`) থেকে `GET /api/tours?kind=transport&...` কল করে কার্ড তালিকা দেখায়। কার্ড থেকে tour detail → বিদ্যমান checkout। ফলাফল না থাকলে খালি অবস্থা ও "সব Transport দেখুন"।

### ১৪.৮ Frontend কাজের তালিকা

> `frontend/AGENTS.md` অনুযায়ী এটি **Next.js 16**, যার নিয়ম আপনার জানা সংস্করণ থেকে আলাদা হতে পারে। কোড লেখার আগে `node_modules/next/dist/docs/` পড়তে হবে।

- `HeroBookingBar.tsx`: Transfer ট্যাবের From/To `LocationSearchField`-কে `transfer_locations` facet-এ সংযোগ। Tour ট্যাবে `kind=tour`।
- `useGetTourFacetsQuery` ও টাইপ (`src/types/api.ts`): `transfer_locations`, `kind_counts`, tour-এ নতুন ফিল্ড।
- `/transfer` পেজ (`src/components/transfer/`): ডেমো গাড়ি তালিকা (`TransferVehicleList`), ডেমো payment ধাপ (`TransferPaymentStep`), ডেমো তারিখ (`demoTransferPickupDate`) বাদ। প্রতিস্থাপন: আসল ফলাফল তালিকা + সার্চ সারাংশ + সম্পাদনা মডাল (বিদ্যমান `TransferEditModal`, `transfer-search.ts` পুনর্ব্যবহারযোগ্য হতে পারে)।
- অ্যাডমিন tour ফর্ম ও তালিকা: ধরন ও route ফিল্ড, `kind` ফিল্টার।
- Dictionary-র অনুবাদ কী (সব ভাষায়)।

### ১৪.৯ Rollout ও backfill (পরিকল্পিত ক্রম)

1. Bókun থেকে নমুনা JSON যাচাই (§১৪.৩-এর সতর্কতা)।
2. Migration চালানো (`product_kind` ডিফল্ট `tour`)।
3. **Backfill কমান্ড** (নতুন, পরিকল্পিত নাম `bokun:classify-tours`): দুই মোড:

- ডিফল্ট: API ছাড়া, সংরক্ষিত `category` লেখা ও title থেকে ধরন ও route অনুমান।
- `--refetch`: প্রতিটি Bókun tour-এর জন্য `getActivity` একবার করে (বিরতিসহ) নিয়ে নির্ভরযোগ্য নিয়মে বসানো। সম্পূর্ণ sync চালানোর দরকার নেই।

4. অ্যাডমিনে "route অনুপস্থিত" Transport দেখে ঠিক করা।
5. পরে প্রতিটি sync স্বয়ংক্রিয়ভাবে ধরন ও (খালি) route বসাবে।
6. Frontend প্রকাশ। ক্রম গুরুত্বপূর্ণ: ব্যাকএন্ড আগে, কারণ নতুন API `kind` ডিফল্ট `tour` হওয়ায় পুরনো frontend ভাঙে না।

### ১৪.১০ গ্রহণযোগ্যতার মানদণ্ড ও টেস্ট

- Day tour `/tours` ও home Tour ট্যাবে আসে, Transport আসে না।
- `kind=transport` শুধু Transport দেয়; `kind=all` উভয়।
- `from`/`to`/`guests` সঠিকভাবে সংকুচিত করে।
- `facets.locations` ও `categories`-এ Transport-এর স্থান/ক্যাটাগরি নেই; `transfer_locations` আছে।
- Sync একই tour-এর ম্যানুয়াল `product_kind` ও সংশোধিত `transfer_from/to` বদলায় না।
- Unit টেস্ট: ধরন নির্ধারণ (productCategory, category id/name, `TRANSFERS_AND_GROUND_TRANSPORT`), title থেকে route অনুমান (To/-/→/"Transfer from" ও না-মেলা ক্ষেত্র)।
- Feature টেস্ট (`tests/Feature`, SQLite in-memory): `kind` ফিল্টার, facets, admin override, `OrderProductKind`।

### ১৪.১১ ঝুঁকি ও খোলা প্রশ্ন

1. **আসল ডেটা অযাচাইকৃত।** ধরন-নিয়ম বা title-প্যাটার্ন না মিললে অনেক Transport route-হীন বা ভুল ধরনে পড়বে। §১৪.৩ ও ১৪.৯ ধাপ ১ এ সেটা ধরা পড়বে।
2. **Title থেকে route অনুমান ভঙ্গুর।** তাই অ্যাডমিন সংশোধন ও "route অনুপস্থিত" তালিকা বাধ্যতামূলক ধরা হয়েছে।
3. `EVENT`**,** `ATTRACTION`**,** `MULTI_DAY_TOUR`**:** এই স্পেকে সবই `tour` ধরা হয়েছে। আলাদা করতে চাইলে `product_kind`-এর মান বাড়াতে হবে। **আপনার সিদ্ধান্ত দরকার।**
4. **Return date ও Hourly** সম্পূর্ণ সমাধান আসল ডেটা ও আলাদা নকশা ছাড়া হবে না (§১৪.৭)।
5. **Bókun-এর আসল Transport route (**`/route.json`**)** এই স্পেকের বাইরে। এগুলো সাইটে আনতে চাইলে আলাদা sync ও আলাদা booking flow (`TransportBookingRequestDto`) লাগবে। আপনার অ্যাকাউন্টে route আছে কি না অজানা।
6. **স্থানের নামের অসঙ্গতি** (alias) প্রথম ধাপে নেই (§১৪.৫-৫)।

---

## ১৫. পরিভাষা

| শব্দ                           | অর্থ                                                         |
| ------------------------------ | ------------------------------------------------------------ |
| Activity                       | Bókun-এ tour/experience-এর প্রোডাক্ট                         |
| Rate                           | একটি activity-র মূল্য/শর্তের বিকল্প (আমাদের `tour_options`)  |
| Pricing category               | যাত্রীর ধরন (Adult, Child ...)                               |
| Confirmation code              | Bókun reserve-এর পর পাওয়া বুকিং কোড                         |
| `RESERVE_FOR_EXTERNAL_PAYMENT` | Bókun-এ আগে আটকে রাখা, বাইরের (Stripe) payment-এর পর confirm |
| Route (Bókun)                  | Transport প্রোডাক্ট (`/route.json`), activity থেকে আলাদা     |
| Run                            | একটি sync প্রচেষ্টা (`bokun_sync_runs`)                      |
| Stale run                      | ১০ মিনিট heartbeat-হীন active run                            |

---

## ১৬. নতুন ডেভেলপারের চেকলিস্ট

- [ ] `.env` তৈরি, `BOKUN_SKIP_BOOKING=true` (শুরুতে)
- [ ] `migrate`, `serve`, `queue:work` চালু
- [ ] অ্যাডমিন থেকে Bókun account যোগ করে `test` সফল
- [ ] একটি sync চালিয়ে `bokun_sync_events`-এ progress দেখা
- [ ] Stripe CLI দিয়ে webhook ফরোয়ার্ড করে একটি টেস্ট order
- [ ] §১৩ -এর পরিচিত সমস্যাগুলো পড়া
