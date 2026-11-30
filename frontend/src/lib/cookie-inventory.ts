import { getGoogleAnalyticsMeasurementId } from "@/lib/analytics/google-analytics-id";
import { STORAGE_KEY } from "@/utils/cookieConsent";

export type CookieInventoryRow = {
  name: string;
  provider: string;
  purpose: string;
  category: string;
  retention: string;
};

/** Site cookie list derived from configured integrations (update when tools change). */
export function getCookieInventoryRows(): CookieInventoryRow[] {
  const rows: CookieInventoryRow[] = [
    {
      name: STORAGE_KEY,
      provider: "Nordova Travels (first party)",
      purpose: "Stores your cookie consent choices",
      category: "Strictly necessary",
      retention: "12 months (browser local storage)",
    },
    {
      name: "Session / auth cookies (e.g. laravel_session)",
      provider: "Nordova Travels (first party)",
      purpose: "Keeps you signed in and secures booking steps",
      category: "Strictly necessary",
      retention: "Session or as configured by the server",
    },
    {
      name: "__stripe_mid, __stripe_sid (when paying)",
      provider: "Stripe",
      purpose: "Fraud prevention and payment processing",
      category: "Strictly necessary",
      retention: "Up to 1 year (Stripe)",
    },
  ];

  if (process.env.NEXT_PUBLIC_ENABLE_FUNCTIONAL_COOKIES === "true") {
    rows.push({
      name: "Functional preference cookies (as implemented)",
      provider: "Nordova Travels (first party)",
      purpose: "Remembers settings such as language",
      category: "Functional",
      retention: "Up to 12 months",
    });
  }

  const gaId = getGoogleAnalyticsMeasurementId();
  if (gaId) {
    rows.push(
      {
        name: "_ga",
        provider: "Google Analytics",
        purpose: "Distinguishes users for analytics",
        category: "Analytics",
        retention: "Up to 24 months",
      },
      {
        name: "_ga_*",
        provider: "Google Analytics",
        purpose: "Persists session state for analytics",
        category: "Analytics",
        retention: "Up to 24 months",
      },
    );
  }

  const meta = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  if (meta) {
    rows.push({
      name: "_fbp",
      provider: "Meta",
      purpose: "Advertising measurement and audience building",
      category: "Marketing",
      retention: "Up to 3 months",
    });
  }

  const tiktok = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID?.trim();
  if (tiktok) {
    rows.push({
      name: "_ttp",
      provider: "TikTok",
      purpose: "Advertising measurement",
      category: "Marketing",
      retention: "Up to 13 months",
    });
  }

  return rows;
}

export function renderCookieInventoryHtml(): string {
  const rows = getCookieInventoryRows();
  const tr = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.provider)}</td><td>${escapeHtml(r.purpose)}</td><td>${escapeHtml(r.category)}</td><td>${escapeHtml(r.retention)}</td></tr>`,
    )
    .join("");

  return `<h2>Cookie declaration (live configuration)</h2>
<p>This table reflects cookies and similar storage tied to integrations currently enabled on nordova.is. It is updated when analytics, marketing, or payment settings change — not a generic template.</p>
<div class="html-content-table-wrap">
<table>
<thead><tr><th>Name</th><th>Provider</th><th>Purpose</th><th>Category</th><th>Retention</th></tr></thead>
<tbody>${tr}</tbody>
</table>
</div>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
