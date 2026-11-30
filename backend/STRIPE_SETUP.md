# Stripe Checkout Setup

## Environment variables

Add your Stripe test keys to `bestInRomeTour/.env`:

```
STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PAYMENT_CURRENCY=USD
BOKUN_CURRENCY=USD
FRONTEND_URL=http://localhost:3100
```

Add the API URL to `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

| Variable | Where to get it |
|----------|-----------------|
| `STRIPE_KEY` | Stripe Dashboard → **Developers** → **API keys** → Publishable key |
| `STRIPE_SECRET` | Stripe Dashboard → **Developers** → **API keys** → Secret key |
| `STRIPE_WEBHOOK_SECRET` | See [Webhook setup](#webhook-setup) below |

---

## Which Stripe UI to use

This integration uses **Stripe Checkout** (Stripe-hosted payment page). You do **not** need the Stripe Customer Portal, Stripe Elements, or Connect for the current ticket purchase flow.

| What you need | Where to go | Used for |
|---------------|-------------|----------|
| **Stripe Dashboard** | [dashboard.stripe.com](https://dashboard.stripe.com) | API keys, webhook endpoints, viewing payments & event deliveries |
| **Stripe Checkout** | Opens automatically after **Pay with Stripe** in your app | Customer enters card details and pays (hosted by Stripe) |
| **Stripe CLI** | Terminal (`stripe listen`, `stripe login`) | Local webhook forwarding during development |
| **Stripe Customer Portal** | Dashboard → **Settings** → **Billing** → **Customer portal** | **Not used** — only for subscription/billing self-service |
| **Stripe Elements** | Embedded card form in your own UI | **Not used** — this project redirects to Checkout instead |

### Stripe Dashboard — where to click

Use **Test mode** (toggle in the top-right) while developing locally.

1. **Developers → API keys**
   - Copy **Publishable key** → `STRIPE_KEY`
   - Copy **Secret key** → `STRIPE_SECRET`

2. **Developers → Webhooks** (production/staging only)
   - **Add endpoint** → set URL, API version, and events (see [Webhook setup](#webhook-setup))
   - **Signing secret** → `STRIPE_WEBHOOK_SECRET`

3. **Payments** (optional)
   - View successful test charges after checkout

4. **Developers → Webhooks → [your endpoint] → Event deliveries** (optional)
   - Debug failed or missing webhook calls

For **local development**, skip creating a Dashboard webhook and use **Stripe CLI** instead (see below).

---

## API version

This project uses `stripe/stripe-php` **v21.x**, which sends requests with Stripe API version:

```
2026-07-29.dahlia
```

When creating a webhook endpoint in the Stripe Dashboard, set the **API version** on the endpoint to match:

**`2026-07-29.dahlia`** (or your account default if it is already on this version).

Using a mismatched API version can change event payload shapes and break webhook handling.

---

## Webhook setup

The backend webhook handler lives at:

```
POST /api/stripe/webhook
```

It verifies the `Stripe-Signature` header using `STRIPE_WEBHOOK_SECRET` and handles the events listed below.

### Events to subscribe to

Configure **only** these events on your webhook endpoint:

| Event | Required | What it does in this app |
|-------|----------|--------------------------|
| `checkout.session.completed` | **Yes** | Marks order as `paid`, stores payment details, queues PDF + confirmation email |
| `checkout.session.expired` | Recommended | Marks unpaid order as `cancelled` when the Checkout Session expires |
| `payment_intent.payment_failed` | Recommended | Marks order/payment as `failed` if the payment attempt fails |

Do **not** add unrelated events unless you extend `StripeWebhookController` to handle them.

### Local development (Stripe CLI)

1. Install the [Stripe CLI](https://stripe.com/docs/stripe-cli).
2. Log in:

```bash
stripe login
```

3. Forward webhooks to your local Laravel server:

```bash
stripe listen \
  --events checkout.session.completed,checkout.session.expired,payment_intent.payment_failed \
  --forward-to localhost:8000/api/stripe/webhook
```

4. Copy the signing secret printed by the CLI (starts with `whsec_`) into `.env`:

```
STRIPE_WEBHOOK_SECRET=whsec_...
```

5. Restart Laravel if it was already running so it picks up the new secret.

**Tip:** Keep `stripe listen` running in its own terminal while testing payments.

### Production / staging (Stripe Dashboard)

1. Open [Stripe Dashboard](https://dashboard.stripe.com) → **Developers** → **Webhooks**.
2. Click **Add endpoint**.
3. Set:
   - **Endpoint URL:** `https://your-api-domain.com/api/stripe/webhook`
   - **API version:** `2026-07-29.dahlia`
   - **Listen to:** **Events on your account**
4. Under **Select events**, choose:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `payment_intent.payment_failed`
5. Click **Add endpoint**.
6. Open the new endpoint → **Signing secret** → **Reveal** → copy into production `.env` as `STRIPE_WEBHOOK_SECRET`.

### Webhook checklist

- [ ] Endpoint URL is publicly reachable (production) or forwarded via Stripe CLI (local)
- [ ] API version is `2026-07-29.dahlia`
- [ ] All 3 events above are selected
- [ ] `STRIPE_WEBHOOK_SECRET` matches the endpoint (CLI secret locally, Dashboard secret in production)
- [ ] `MAIL_MAILER` is configured (e.g. `smtp` with Mailtrap, or `log` for local testing)
- [ ] `APP_URL` matches your Laravel API URL (required for signed ticket PDF links)
- [ ] Test mode keys (`pk_test_`, `sk_test_`) are used for local development

### Troubleshooting webhooks

| Symptom | Likely cause |
|---------|----------------|
| Order stays `pending` after payment | Webhook not received — check `stripe listen` is running or Dashboard endpoint URL |
| `Invalid signature` in logs | Wrong `STRIPE_WEBHOOK_SECRET` — use CLI secret locally, Dashboard secret in production |
| Order paid but no email/PDF | Check `MAIL_*` settings in `.env` and Laravel logs |
| Webhook returns 200 but nothing happens | Event type not handled — confirm `checkout.session.completed` is subscribed |

View webhook delivery attempts in Stripe Dashboard → **Developers** → **Webhooks** → your endpoint → **Event deliveries**.

---

## Local development

Run these in separate terminals:

```bash
# Terminal 1 — Laravel API
cd bestInRomeTour
php artisan serve

# Terminal 2 — Queue worker (optional; fulfillment runs synchronously by default)
# cd bestInRomeTour
# php artisan queue:work

# Terminal 2 — Stripe webhook forwarding
stripe listen \
  --events checkout.session.completed,checkout.session.expired,payment_intent.payment_failed \
  --forward-to localhost:8000/api/stripe/webhook

# Terminal 3 — Next.js frontend
cd frontend
npm run dev
```

Copy the webhook signing secret from `stripe listen` output into `STRIPE_WEBHOOK_SECRET` in `.env`, then restart Laravel if it was already running.

---

## Test a purchase

1. Open `http://localhost:3100/tour/2` and complete the booking flow to checkout.
2. Fill in contact details and click **Pay with Stripe**.
3. On Stripe Checkout, use test card `4242 4242 4242 4242`, any future expiry, any CVC.
4. After payment you are redirected to `/checkout/success`.
5. Verify:
   - Stripe CLI or Dashboard shows `checkout.session.completed` delivered with **200** response
   - Order status is `paid` in the database
   - PDF exists at `storage/app/tickets/{order_number}.pdf`
   - Confirmation email is written to `storage/logs/laravel.log` (when `MAIL_MAILER=log`)

### Useful Stripe CLI commands

```bash
# Trigger a test checkout.session.completed event manually
stripe trigger checkout.session.completed

# View recent events
stripe events list --limit 5

# Resend a failed webhook delivery (replace evt_xxx)
stripe events resend evt_xxx
```

---

## API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tours/{id}` | Tour with ticket options |
| POST | `/api/orders` | Create order + Stripe Checkout Session |
| GET | `/api/orders/{order_number}` | Order status |
| GET | `/api/orders/{order_number}/ticket?email=` | Download ticket PDF |
| POST | `/api/stripe/webhook` | Stripe webhook handler |

### Admin (for future admin panel)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/orders` | Paginated orders list (`?search=`, `?status=`, `?per_page=`) |
| GET | `/api/admin/orders/{order_number}` | Full order detail with tour snapshot, traveler, payment, timeline |
| GET | `/api/admin/payments` | Paginated payments list (`?search=`, `?status=`, `?per_page=`) |

**Stored per order (snapshot at booking time):** tour title, slug, location, image, description, option name/description/duration, date, time, guests, unit price, subtotal, total, customer info, notes, status timestamps.

**Stored per payment:** transaction number, Stripe session/intent/charge IDs, card brand/last4, receipt URL, checkout URL, payment status, failure message, Stripe metadata JSON.

---

## Payment flow summary

```
Customer pays on Stripe Checkout
        ↓
Stripe sends checkout.session.completed → POST /api/stripe/webhook
        ↓
Order marked paid → PDF generated + email sent automatically
        ↓
Customer lands on /checkout/success → ticket PDF shown inline + download link
```
