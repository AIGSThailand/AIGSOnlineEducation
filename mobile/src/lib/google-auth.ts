import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Linking from "expo-linking";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import type { SupabaseClient } from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

/** True when running inside Expo Go. */
export function isExpoGo(): boolean {
  return (
    Constants.appOwnership === "expo" ||
    Constants.expoGoConfig != null ||
    // Fallback: store client without a detached binary is usually Expo Go
    (Constants.executionEnvironment === ExecutionEnvironment.StoreClient &&
      Constants.appOwnership !== "standalone")
  );
}

function getNativeDeepLink(): string {
  // Always prefer makeRedirectUri so Expo Go gets exp://… (not aigs://).
  if (isExpoGo()) {
    return makeRedirectUri({ path: "auth/callback" });
  }
  return makeRedirectUri({
    scheme: "aigs",
    path: "auth/callback",
  });
}

/**
 * Stable HTTPS/HTTP bridge — do NOT put `return=` in this URL.
 * Supabase allow-list: `http://YOUR_LAN:3000/auth/mobile**`
 * (extra `code` / `state` query params are appended by Supabase).
 */
export function getAuthRedirectUri(): string {
  const apiBase = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");
  if (apiBase) {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(apiBase) && __DEV__) {
      console.warn(
        "[auth] EXPO_PUBLIC_API_URL uses localhost. On a physical device use your LAN IP, e.g. http://192.168.x.x:3000"
      );
    }
    return `${apiBase}/auth/mobile`;
  }
  return getNativeDeepLink();
}

function getAuthSessionRedirectPrefix(): string {
  return getAuthRedirectUri();
}

function parseAuthParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const parsed = Linking.parse(url);
  const query = parsed.queryParams ?? {};
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") out[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
  }

  const hash = url.includes("#") ? url.split("#")[1] ?? "" : "";
  if (hash) {
    const hashParams = new URLSearchParams(hash.split("?")[0]);
    hashParams.forEach((value, key) => {
      out[key] = value;
    });
  }

  try {
    const asUrl = new URL(url.replace(/^([^:]+):\/\//, "https://"));
    asUrl.searchParams.forEach((value, key) => {
      if (!out[key]) out[key] = value;
    });
  } catch {
    // ignore
  }

  return out;
}

async function createSessionFromUrl(
  client: SupabaseClient,
  url: string
): Promise<{ error: string | null }> {
  const params = parseAuthParams(url);

  if (params.error) {
    return { error: params.error_description || params.error };
  }

  if (params.access_token && params.refresh_token) {
    const { error: sessionError } = await client.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (sessionError) return { error: sessionError.message };
    return { error: null };
  }

  if (params.code) {
    const { error: exchangeError } = await client.auth.exchangeCodeForSession(params.code);
    if (exchangeError) return { error: exchangeError.message };
    return { error: null };
  }

  return {
    error:
      "Google sign-in returned no session. In Supabase allow-list:\n" +
      `${getAuthRedirectUri()}**`,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `${label} timed out after ${Math.round(ms / 1000)}s. Close the browser tab and try again.`
        )
      );
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Google OAuth via Supabase + system browser → `/auth/mobile` bridge.
 */
export async function signInWithGoogle(
  client: SupabaseClient
): Promise<{ error: string | null }> {
  const redirectTo = getAuthRedirectUri();
  const sessionRedirect = getAuthSessionRedirectPrefix();

  if (__DEV__) {
    console.log("[auth] Expo Go?", isExpoGo());
    console.log("[auth] executionEnvironment:", Constants.executionEnvironment);
    console.log("[auth] Google redirect URI (allow-list this + ** wildcard):", redirectTo);
    console.log("[auth] Auth session watch prefix:", sessionRedirect);
  }

  try {
    await WebBrowser.warmUpAsync();
  } catch {
    // optional
  }

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error) return { error: error.message };
  if (!data.url) return { error: "No Google auth URL returned from Supabase." };

  if (__DEV__) {
    console.log("[auth] Opening browser for Google…");
  }

  let result: WebBrowser.WebBrowserAuthSessionResult;
  try {
    result = await withTimeout(
      WebBrowser.openAuthSessionAsync(data.url, sessionRedirect),
      120_000,
      "Google browser session"
    );
  } catch (e) {
    try {
      await WebBrowser.dismissAuthSession();
    } catch {
      // ignore
    }
    return { error: e instanceof Error ? e.message : "Google browser session failed" };
  } finally {
    try {
      await WebBrowser.coolDownAsync();
    } catch {
      // ignore
    }
  }

  if (__DEV__) {
    console.log("[auth] Browser result:", result.type, "url" in result ? result.url : "");
  }

  if (result.type !== "success" || !("url" in result) || !result.url) {
    if (result.type === "cancel" || result.type === "dismiss") {
      return { error: "Google sign-in was cancelled." };
    }
    return { error: "Google sign-in did not complete." };
  }

  const returned = result.url;
  if (
    /\/(student|admin|instructor)\//.test(returned) ||
    (/\/api\/auth\/callback/.test(returned) && !/\/auth\/mobile/.test(returned))
  ) {
    return {
      error:
        "Google sent you to the website. In Supabase → Auth → Redirect URLs add:\n" +
        `${redirectTo}\n${redirectTo}**`,
    };
  }

  return createSessionFromUrl(client, returned);
}
