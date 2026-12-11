import Constants, { ExecutionEnvironment } from "expo-constants";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

export function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

export async function signInWithGoogle(
  client: SupabaseClient
): Promise<{ error: string | null }> {
  if (isExpoGo()) {
    return { error: "Google sign-in requires the AIGS development build. In Expo Go, sign in with email and password." };
  }

  const redirectTo = Platform.OS === "web" ? makeRedirectUri() : "aigs://auth/callback";

  try {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) return { error: error.message };
    if (!data.url) return { error: "Google sign-in could not start. Try again." };

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success") {
      return { error: "Google sign-in did not finish. Try again." };
    }

    const callback = new URL(result.url);
    if (callback.searchParams.has("error")) {
      return { error: callback.searchParams.get("error_description") || "Google sign-in failed." };
    }

    const code = callback.searchParams.get("code");
    if (!code) return { error: "Google sign-in did not return an authorization code." };

    const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
    return { error: exchangeError?.message ?? null };
  } catch {
    return { error: "Google sign-in could not finish. Try again." };
  }
}
