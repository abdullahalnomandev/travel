import { FOOTER_COMPANY } from "@/config/site-brand";
import { LEGAL_ENTITY } from "@/constants/legalEntity";
import { renderCookieInventoryHtml } from "@/lib/cookie-inventory";
import type { SitePage, SitePageSlug } from "@/lib/site-pages";

/**
 * Legal / marketing pages served from the frontend until admin Site pages CMS is enabled.
 * Edit copy here; footer links under /legal/* use this source.
 */
export const STATIC_SITE_PAGES: Record<SitePageSlug, SitePage> = {
  about: {
    id: 0,
    slug: "about",
    title: "About Us",
    body: `<h2>Welcome to Nordova Travel</h2>
<p>${FOOTER_COMPANY.legalName} is an Iceland-based travel and transportation company dedicated to helping visitors explore Iceland with comfort, flexibility and confidence. We provide reliable transportation and travel experiences for individuals, families and groups, with services designed around each customer’s itinerary and needs.</p>
<p>Whether you need a straightforward airport transfer, a private sightseeing experience or a customised travel plan, our aim is to make every journey smooth, convenient and enjoyable. We focus on clear communication, professional service and practical travel solutions throughout Iceland.</p>
<h2>Our Services</h2>
<ul>
<li><strong>Airport Transfers:</strong> Transportation to and from Keflavík International Airport and other agreed pickup or drop-off locations.</li>
<li><strong>Private Transfers:</strong> Pre-arranged transportation for individuals, families and private groups.</li>
<li><strong>Private Tours:</strong> Private sightseeing experiences arranged around your interests and schedule.</li>
<li><strong>Group Tours:</strong> Shared or group travel experiences, subject to the details shown at booking.</li>
<li><strong>Sightseeing Tours:</strong> Trips to Iceland’s landscapes, attractions and well-known destinations.</li>
<li><strong>Customised Travel Packages:</strong> Tailor-made travel arrangements based on your requested itinerary and confirmed inclusions.</li>
</ul>
<h2>Our Commitment</h2>
<p>We aim to provide a dependable and welcoming service, share the beauty of Iceland and help customers make the most of their time here. Each booking is subject to the service description, itinerary, price and conditions confirmed at the time of purchase.</p>
<p><strong>Website:</strong> <a href="https://nordova.is" rel="noopener noreferrer">nordova.is</a></p>`,
    meta_title: "About Us",
    meta_description:
      "Nordova Travel ehf. — Iceland airport transfers, private tours, and customised travel across Iceland.",
    is_published: true,
  },
  terms: {
    id: 0,
    slug: "terms",
    title: "Terms & Conditions",
    body: `<p>These Terms &amp; Conditions apply to bookings made through nordova.is for services provided or arranged by ${FOOTER_COMPANY.legalName}. By placing a booking, you confirm that you have read and accepted the terms that apply to your selected service.</p>
<h2>1. Bookings and Confirmation</h2>
<p>A booking is considered confirmed when the required information has been submitted, full payment has been successfully completed through the website, and a booking confirmation or voucher has been issued. Customers are responsible for checking that all booking details are correct, including the date, time, pickup and drop-off locations, passenger numbers and contact or flight details requested during booking.</p>
<h2>2. Prices and Payment</h2>
<p>Unless the booking page states otherwise, full payment is required at the time of booking through the online payment facility available on the website. The price and any inclusions or exclusions will be displayed before the customer confirms the purchase. A booking is not confirmed if payment is declined, incomplete or reversed.</p>
<h2>3. Customer Responsibilities</h2>
<ul>
<li>Provide accurate booking, passenger, flight and pickup information.</li>
<li>Be ready at the confirmed pickup location at the scheduled time.</li>
<li>Ensure that all passengers arrive on time and comply with reasonable driver or guide instructions.</li>
<li>Inform Nordova Travel in advance of relevant mobility needs, child-seat requirements, luggage requirements or other special requests. Such requests are subject to availability and confirmation.</li>
<li>Ensure that children are appropriately supervised throughout the service.</li>
</ul>
<h2>4. Pickup, Delays and No-Show</h2>
<p>Customers must arrive at the agreed pickup point on time. If a customer cannot be located, does not appear, or cannot be contacted using the details provided, the service may be treated as a no-show after a reasonable attempt to carry out the pickup. In that case, the customer may be responsible for the full booking amount and no refund may be due, subject always to applicable mandatory consumer rights and the specific booking terms. Customers should allow sufficient time for airport procedures, traffic, weather and other travel conditions.</p>
<h2>5. Changes to Services</h2>
<p>Any request to change a booking is subject to availability and confirmation by Nordova Travel. Time changes are free of charge when requested at least 24 hours before the scheduled service, subject to vehicle, driver and operational availability. Changes requested within 24 hours may not be possible. Changes to the route, duration, passenger count or service type may affect the price and require a revised confirmation.</p>
<h2>6. Safety, Weather and Operational Conditions</h2>
<p>Icelandic weather, road conditions, official safety advice, closures and other circumstances may affect travel plans. Nordova Travel may adjust, delay, reroute, suspend or cancel a service where reasonably necessary for passenger safety or operational reasons. Where Nordova Travel cancels a service and cannot offer a suitable alternative, the customer will be offered an appropriate refund for the affected service, subject to applicable law. Customers must follow safety instructions and comply with applicable laws.</p>
<h2>7. Third-Party Services</h2>
<p>Where a booking includes services supplied by another provider, the relevant provider’s terms may also apply. The booking page or confirmation should identify any material third-party service conditions. Nothing in these Terms removes rights or responsibilities that cannot lawfully be excluded.</p>
<h2>8. Liability</h2>
<p>Nordova Travel will provide its services with reasonable care and skill. Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited by law, including liability for death or personal injury caused by negligence, fraud, or a customer’s mandatory statutory rights. To the extent permitted by law, customers are responsible for losses arising from inaccurate information, failure to attend on time, or failure to follow reasonable safety instructions.</p>
<h2>9. Complaints and Applicable Law</h2>
<p>If you have a concern about a service, raise it as soon as reasonably possible so that it can be reviewed. These Terms are intended to be governed by the laws of Iceland, without depriving consumers of any mandatory protections that apply under the law of their place of residence or other applicable law.</p>
<h2>10. Package Travel</h2>
<p>If a booking qualifies as a package travel arrangement or linked travel arrangement under applicable Icelandic or EEA law, the mandatory package-travel information, organiser responsibilities, financial protection and cancellation rights will apply in addition to these general Terms. Specific package-travel contract information must be provided before the customer is bound.</p>`,
    meta_title: "Terms & Conditions",
    meta_description:
      "Booking terms for nordova.is — payments, changes, cancellations, and customer responsibilities for Nordova Travel ehf.",
    is_published: true,
  },
  "booking-cancellation": {
    id: 0,
    slug: "booking-cancellation",
    title: "Booking & Cancellation Policy",
    body: `<p>This policy applies to bookings made through nordova.is unless a different condition is clearly stated for a specific product before payment.</p>
<h2>1. Full Payment</h2>
<p>Full payment is required online when the booking is made. Your booking is confirmed once payment has been successfully processed and a confirmation has been issued.</p>
<h2>2. Customer Cancellations</h2>
<ul>
<li><strong>More than 24 hours before the scheduled service:</strong> You may cancel free of charge. Any refund due will be returned to the original payment method, subject to payment-provider processing times and applicable law.</li>
<li><strong>Less than 24 hours before the scheduled service:</strong> The booking is generally non-refundable, except where a refund is required by mandatory law or the cancellation is caused by Nordova Travel.</li>
</ul>
<p>The 24-hour period is calculated backwards from the scheduled start or pickup time shown in the booking confirmation, using the local time in Iceland unless the booking states otherwise.</p>
<h2>3. Changes to Booking Time</h2>
<p>Customers may request a time change free of charge at any time, including within 24 hours of the service. All changes are subject to availability and operational feasibility and are not confirmed until Nordova Travel has approved them. Requests made at least 24 hours in advance are generally easier to accommodate.</p>
<h2>4. No-Show or Late Arrival</h2>
<p>If the customer does not arrive at the confirmed pickup point, provides incorrect pickup information, or is otherwise unavailable when the service is due to begin, the booking may be treated as a no-show. The customer may be charged the full booking amount and may not be entitled to a refund. Customers are responsible for allowing enough time to reach the pickup point and for providing accurate contact and travel details. This clause does not limit any rights that cannot be excluded under applicable law.</p>
<h2>5. Cancellations by Nordova Travel</h2>
<p>If Nordova Travel cancels a service, we will inform the customer as soon as reasonably possible and, where available, offer an alternative date, time or service. If no suitable alternative is accepted or available, the customer will receive a refund for the cancelled service, in accordance with applicable law.</p>
<h2>6. Weather, Road Closures and Safety</h2>
<p>Some tours and transfers may be affected by severe weather, road closures, official warnings or unsafe conditions. Nordova Travel may modify or cancel an affected service when necessary for safety. Customers will be informed of significant changes and offered an appropriate alternative or refund where required by law.</p>
<h2>7. Statutory Consumer Rights</h2>
<p>This policy does not remove any mandatory cancellation, withdrawal, refund or other consumer rights that apply under Icelandic or EEA law. Certain date-specific leisure services and customised services may be subject to statutory exceptions or special rules. The legal treatment depends on the exact service and booking structure.</p>`,
    meta_title: "Booking & Cancellation Policy",
    meta_description:
      "Payment, cancellation, changes, and refunds for bookings on nordova.is — Nordova Travel ehf.",
    is_published: true,
  },
  privacy: {
    id: 0,
    slug: "privacy",
    title: "Privacy Policy",
    body: `<p>This Privacy Policy explains how ${LEGAL_ENTITY.legalName} (Kt. ${LEGAL_ENTITY.kennitala}) processes personal data when you use nordova.is, create an account, or book travel services.</p>
<h2>Data controller</h2>
<p><strong>${LEGAL_ENTITY.legalName}</strong>, Kt. ${LEGAL_ENTITY.kennitala}. Registered office: ${LEGAL_ENTITY.registeredOffice}. Website: <a href="${LEGAL_ENTITY.website}" rel="noopener noreferrer">nordova.is</a>.</p>
<h2>Booking and account data</h2>
<p>When you book, we collect data needed to provide the service, such as name, email, phone number, passenger details, pickup and drop-off information, special requests, itinerary dates and times, and booking references. If you register an account, we also process login credentials and profile information you provide.</p>
<h2>Payment processing</h2>
<p>Payments are processed by our payment provider (currently Stripe). We receive payment status, amounts, currency and limited transaction references — not your full card number. Stripe processes card data under its own privacy notice as an independent processor.</p>
<h2>Why we use your data</h2>
<ul>
<li>To perform your booking contract and communicate about your trip</li>
<li>To comply with legal, tax and accounting obligations</li>
<li>To prevent fraud and keep the website secure</li>
<li>With your consent, for analytics or marketing cookies and related measurement</li>
</ul>
<h2>Retention</h2>
<p>We keep booking and payment records for as long as needed to provide the service, handle disputes and refunds, and meet legal retention requirements. Marketing consents and cookie choices are kept according to the periods described in our Cookie Policy. You may request erasure where the law allows.</p>
<h2>Your rights</h2>
<p>Under applicable data protection law (including the GDPR as applied in Iceland), you may have rights to access, rectify, erase, restrict or object to processing, and to data portability where relevant. You may withdraw consent for optional cookies at any time via Cookie Preferences on the website.</p>
<h2>Processors and sharing</h2>
<p>We use trusted service providers who process data on our instructions, such as payment processing (Stripe), booking/reservation systems connected to our tours, email delivery, hosting, and analytics or advertising tools only when you consent. Activity providers may receive passenger and pickup details required to deliver your booked service.</p>
<h2>Contact</h2>
<p>For privacy requests, contact us using the details shown in the website footer or Contact page${LEGAL_ENTITY.email ? `, or email <a href="mailto:${LEGAL_ENTITY.email}">${LEGAL_ENTITY.email}</a>` : ""}. We do not sell your personal data.</p>`,
    meta_title: "Privacy Policy",
    meta_description: "How Nordova Travel ehf. handles booking, payment, and personal data on nordova.is.",
    is_published: true,
  },
  cookies: {
    id: 0,
    slug: "cookies",
    title: "Cookie Policy",
    body: `<p>This Cookie Policy explains how ${FOOTER_COMPANY.legalName} uses cookies and similar technologies when you visit nordova.is.</p>
<h2>What Are Cookies?</h2>
<p>Cookies are small text files stored on your device when you visit a website. They help websites operate, remember preferences, understand how visitors use the site and, where permitted, support advertising or marketing functions.</p>
<h2>Types of Cookies</h2>
<ul>
<li><strong>Strictly Necessary Cookies:</strong> These are required for core website functions, such as secure browsing, session management, booking steps, payment processing and remembering your privacy choices. They cannot normally be switched off through the cookie preference tool.</li>
<li><strong>Functional Cookies:</strong> These remember choices such as language or other settings and help provide enhanced features.</li>
<li><strong>Analytics Cookies:</strong> These help us understand how visitors use the website, for example which pages are visited and whether the website is functioning effectively.</li>
<li><strong>Marketing Cookies:</strong> These may be used to measure advertising, build audiences or show relevant advertising on this or other websites.</li>
</ul>
<h2>Consent</h2>
<p>Strictly necessary cookies may be used where they are required to provide a service requested by you or to make the website function. We will ask for your consent before placing or using non-essential cookies and similar technologies where consent is required. You can accept all, reject non-essential cookies, or manage your choices through the Cookie Preferences tool.</p>
<h2>Third-Party Cookies</h2>
<p>Some website functions may be provided by third parties, such as analytics providers, map services, booking systems, embedded content or payment providers. Those providers may use their own cookies or similar technologies, subject to their own privacy information and the choices you make through the consent tool. The actual third parties used must be listed or made clear in the website’s live cookie declaration.</p>
<h2>Cookie Duration</h2>
<p>Cookies may be session-based, meaning they expire when you close your browser, or persistent, meaning they remain on your device for a defined period or until deleted. The duration depends on the specific cookie and its purpose. The website’s cookie declaration should show the names, providers, purposes and durations of cookies actually in use.</p>
<h2>Managing Cookies</h2>
<p>You can change or withdraw your consent at any time by opening Cookie Preferences on the website. You can also manage or delete cookies through your browser settings. Blocking certain cookies may affect some website features or booking functions.</p>
<h2>Personal Data</h2>
<p>Where cookies or similar technologies process personal data, that processing must comply with applicable data protection law, including the GDPR as applicable in Iceland. For information about other personal data processing, the website should provide a separate Privacy Policy.</p>
<h2>Policy Updates</h2>
<p>We may update this Cookie Policy when our website, technology, service providers or legal requirements change. The updated version will be published on nordova.is with a revised effective date.</p>`,
    meta_title: "Cookie Policy",
    meta_description:
      "How Nordova Travel ehf. uses cookies on nordova.is — types, consent, and your choices.",
    is_published: true,
  },
  "cookie-preferences": {
    id: 0,
    slug: "cookie-preferences",
    title: "Cookie Preferences",
    body: `<p>You can choose which categories of cookies Nordova Travel may use on your device. Your choices can be changed at any time through the Cookie Preferences link on nordova.is.</p>
<h2>Your Options</h2>
<ul>
<li><strong>Accept All:</strong> Allow all cookie categories, including analytics, functional and marketing cookies, where used.</li>
<li><strong>Reject Non-Essential:</strong> Allow only strictly necessary cookies required for the website and booking process to function.</li>
<li><strong>Manage Preferences:</strong> Choose which optional categories you consent to.</li>
</ul>
<h2>Cookie Categories</h2>
<ul>
<li><strong>Strictly Necessary — Always Active:</strong> Required for core website, security, booking and consent functions.</li>
<li><strong>Functional — Optional:</strong> Remember preferences and improve website features.</li>
<li><strong>Analytics — Optional:</strong> Help us measure and improve website performance.</li>
<li><strong>Marketing — Optional:</strong> Support advertising measurement and relevant marketing.</li>
</ul>
<blockquote><p>Your consent should be freely given, specific, informed and unambiguous. Optional categories must be off by default until the visitor makes an affirmative choice. The website must make it as easy to reject non-essential cookies as it is to accept them. Closing the banner or continuing to browse should not be treated as consent.</p></blockquote>
<h2>Changing Your Choice</h2>
<p>You may revisit Cookie Preferences at any time to change or withdraw your consent. If you withdraw consent, the website should stop using the relevant non-essential cookies and technologies and should not set them again unless you provide consent.</p>`,
    meta_title: "Cookie Preferences",
    meta_description:
      "Manage cookie consent on nordova.is — accept, reject non-essential, or choose categories.",
    is_published: true,
  },
};

export function getStaticSitePage(slug: SitePageSlug): SitePage {
  const page = STATIC_SITE_PAGES[slug];
  if (slug === "cookies") {
    return {
      ...page,
      body: `${page.body ?? ""}${renderCookieInventoryHtml()}`,
    };
  }
  return page;
}
