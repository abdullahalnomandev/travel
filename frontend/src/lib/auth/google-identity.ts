const GSI_SCRIPT_ID = "google-identity-services";
const GSI_SRC = "https://accounts.google.com/gsi/client";

type GoogleCodeResponse = {
  code?: string;
  error?: string;
  error_description?: string;
};

type GoogleCodeClient = {
  requestCode: () => void;
};

type GoogleOauth2 = {
  initCodeClient: (config: {
    client_id: string;
    scope: string;
    ux_mode?: "popup" | "redirect";
    callback: (response: GoogleCodeResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleCodeClient;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOauth2;
      };
    };
  }
}

let scriptPromise: Promise<void> | null = null;

export function googleClientId(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
}

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Identity is only available in the browser."));
  }

  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Google Identity.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load Google Identity."));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/** Opens Google's built-in OAuth popup and returns an authorization code. */
export async function requestGoogleAuthCode(options: {
  clientId: string;
}): Promise<string> {
  await loadGoogleIdentityScript();

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error("Google Identity is unavailable.");
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: options.clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      callback: (response) => {
        if (response?.code) {
          resolve(response.code);
          return;
        }
        reject(
          new Error(
            response?.error_description ||
              response?.error ||
              "Google sign-in was cancelled.",
          ),
        );
      },
      error_callback: (error) => {
        if (error?.type === "popup_closed") {
          reject(new Error("Google sign-in was closed."));
          return;
        }
        reject(new Error(error?.message || "Google sign-in failed."));
      },
    });

    client.requestCode();
  });
}
