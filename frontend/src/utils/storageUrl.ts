export function getApiOrigin() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

  return apiUrl.replace(/\/api\/?$/, "");
}

export function resolveStorageUrl(value) {
  if (!value) return "";

  if (value.startsWith("data:")) {
    return value;
  }

  const origin = getApiOrigin();

  if (
    value.startsWith("tours/") ||
    value.startsWith("settings/") ||
    value.startsWith("blogs/") ||
    value.startsWith("homepage/") ||
    value.startsWith("vendor-logos/")
  ) {
    return `${origin}/storage/${value}`;
  }

  if (value.startsWith("/storage/")) {
    return `${origin}${value}`;
  }

  try {
    const parsed = new URL(value);

    if (parsed.pathname.startsWith("/storage/")) {
      return `${origin}${parsed.pathname}`;
    }
  } catch {
    // Not a full URL — treat as a storage-relative path below.
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `${origin}/storage/${value.replace(/^\//, "")}`;
}

/** Form state / API body: relative storage path, data URL, or external URL. */
export function normalizeStorageValueForApi(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  if (raw.startsWith("data:")) {
    return raw;
  }

  if (raw.startsWith("/storage/")) {
    return raw.replace(/^\/storage\//, "");
  }

  try {
    const parsed = new URL(raw);
    if (parsed.pathname.startsWith("/storage/")) {
      return parsed.pathname.replace(/^\/storage\//, "");
    }
  } catch {
    // relative path
  }

  return raw.replace(/^\//, "");
}
