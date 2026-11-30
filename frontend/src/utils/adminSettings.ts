export const SETTINGS_SECTIONS = ["general", "business", "payments", "notifications", "security", "seo"];

export const DEFAULT_ADMIN_SETTINGS = {
  general: {
    logo: "",
    siteName: "",
    tagline: "",
    timezone: "UTC",
    maintenanceMode: false,
  },
  business: {
    email: "",
    emailLabel: "",
    phone: "",
    address: "",
    whatsapp: "",
    whatsappLabel: "",
    contactAsideTitle: "",
    contactAsideHint: "",
    supportTitle: "",
    supportRegions: [],
    appStoreUrl: "",
    googlePlayUrl: "",
    social: {
      facebook: "",
      instagram: "",
      twitter: "",
      youtube: "",
    },
  },
  payments: {
    currency: "USD ($)",
    taxRate: "0",
    publicKey: "",
    secretKey: "",
    stripeEnabled: true,
    codEnabled: false,
  },
  notifications: {
    recipientEmail: "",
    emailWelcomeToCustomers: true,
    emailOrderConfirmation: true,
    emailOrderReadyForReview: true,
    emailPaymentRefundConfirmation: true,
    emailCancellationRequestStatus: true,
    emailOrderCancelledNotice: true,
    emailSuspiciousActivityAlerts: false,
    emailNewsletterSubscriptionConfirmation: true,
    emailNewCustomerRegistration: true,
    newOrder: true,
    cancellation: true,
    emailSettlementInvoicePaidAdmin: true,
    emailBlogCommentModeration: true,
    newBooking: true,
    newReview: false,
    newMessage: true,
  },
  security: {
    twoFactor: false,
  },
  seo: {
    metaTitle: "",
    metaDescription: "",
    keywords: [],
    gaId: "",
  },
  missingFields: [],
  isComplete: false,
};

export const SETTINGS_TAB_LABELS = {
  general: "General",
  business: "Business Info",
  payments: "Payments & Currency",
  notifications: "Notifications",
  security: "Security",
  seo: "SEO",
};

/** Drop blank values for fields that often stay out of React state (autofill) so server values are kept. */
function localWithoutBlankPreservedFields(local: Record<string, unknown>, preserveKeys: string[]) {
  const out: Record<string, unknown> = { ...local };
  for (const key of preserveKeys) {
    const value = out[key];
    if (typeof value === "string" && value.trim() === "") {
      delete out[key];
    }
  }
  return out;
}

function businessField(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

/** Business tab fields — backend keeps support regions, app URLs, … from existing row. */
export function buildBusinessSettingsPayload(business: Record<string, unknown>) {
  const social = (business.social as Record<string, unknown> | undefined) ?? {};
  return {
    email: businessField(business.email),
    emailLabel: businessField(business.emailLabel),
    phone: businessField(business.phone),
    address: businessField(business.address),
    whatsapp: businessField(business.whatsapp),
    whatsappLabel: businessField(business.whatsappLabel),
    social: {
      facebook: businessField(social.facebook),
      instagram: businessField(social.instagram),
      twitter: businessField(social.twitter),
      youtube: businessField(social.youtube),
    },
  };
}

/** Merge server snapshot with local edits so hidden fields and omitted keys still save correctly. */
export function mergeSettingsSectionPayload(
  section: string,
  local: Record<string, unknown>,
  serverSection?: Record<string, unknown>
) {
  if (!serverSection) {
    return local;
  }

  const preserveKeys = section === "business" ? ["email"] : [];

  const localScalars = localWithoutBlankPreservedFields(local, preserveKeys);

  if (section === "business") {
    const serverSocial = (serverSection.social as Record<string, string>) || {};
    const localSocial = (local.social as Record<string, string>) || {};
    const { supportRegions: _ignored, ...serverRest } = serverSection;
    const { supportRegions: _ignoredLocal, ...localRest } = localScalars;
    return {
      ...serverRest,
      ...localRest,
      social: { ...serverSocial, ...localSocial },
    };
  }

  return { ...serverSection, ...localScalars };
}

/** Notifications save — always send recipient; default to business email when field is empty. */
export function buildNotificationsSettingsPayload(
  local: Record<string, unknown>,
  serverSection?: Record<string, unknown>,
  businessEmail?: string
) {
  const merged = mergeSettingsSectionPayload("notifications", local, serverSection);
  const typed = typeof local.recipientEmail === "string" ? local.recipientEmail.trim() : "";
  const fallback = typeof businessEmail === "string" ? businessEmail.trim() : "";
  const recipientEmail = typed || fallback;

  const payload = { ...merged, recipientEmail };

  if (typeof local.newReview === "boolean") {
    payload.emailNewReviewNotification = local.newReview;
  }

  return payload;
}

/** Saved notification recipient, or business email when none is stored yet. */
export function effectiveNotificationRecipientEmail(recipientEmail: unknown, businessEmail: unknown): string {
  const saved = typeof recipientEmail === "string" ? recipientEmail.trim() : "";
  if (saved) return saved;
  return typeof businessEmail === "string" ? businessEmail.trim() : "";
}

function businessString(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

export function mergeAdminSettings(apiData = {}) {
  const rawBusiness = {
    ...DEFAULT_ADMIN_SETTINGS.business,
    ...(apiData.business || {}),
    social: {
      ...DEFAULT_ADMIN_SETTINGS.business.social,
      ...(apiData.business?.social || {}),
    },
  };
  const business = {
    ...rawBusiness,
    email: businessString(rawBusiness.email),
    emailLabel: businessString(rawBusiness.emailLabel),
    phone: businessString(rawBusiness.phone),
    address: businessString(rawBusiness.address),
    whatsapp: businessString(rawBusiness.whatsapp),
    whatsappLabel: businessString(rawBusiness.whatsappLabel),
    contactAsideTitle: businessString(rawBusiness.contactAsideTitle),
    contactAsideHint: businessString(rawBusiness.contactAsideHint),
    supportTitle: businessString(rawBusiness.supportTitle),
    appStoreUrl: businessString(rawBusiness.appStoreUrl),
    googlePlayUrl: businessString(rawBusiness.googlePlayUrl),
    supportRegions: Array.isArray(apiData.business?.supportRegions)
      ? apiData.business.supportRegions.map((block) => ({
          region: block?.region || "",
          phones: Array.isArray(block?.phones) ? [...block.phones] : [""],
        }))
      : [],
  };

  const notificationsFromApi = {
    ...DEFAULT_ADMIN_SETTINGS.notifications,
    ...(apiData.notifications || {}),
  };

  return {
    general: { ...DEFAULT_ADMIN_SETTINGS.general, ...(apiData.general || {}) },
    business,
    payments: { ...DEFAULT_ADMIN_SETTINGS.payments, ...(apiData.payments || {}) },
    notifications: {
      ...notificationsFromApi,
      recipientEmail: effectiveNotificationRecipientEmail(notificationsFromApi.recipientEmail, business.email),
    },
    security: { ...DEFAULT_ADMIN_SETTINGS.security, ...(apiData.security || {}) },
    seo: {
      ...DEFAULT_ADMIN_SETTINGS.seo,
      ...(apiData.seo || {}),
      keywords: Array.isArray(apiData.seo?.keywords) ? [...apiData.seo.keywords] : [],
    },
    missingFields: apiData.missing_fields || apiData.missingFields || [],
    isComplete: Boolean(apiData.is_complete ?? apiData.isComplete),
  };
}
