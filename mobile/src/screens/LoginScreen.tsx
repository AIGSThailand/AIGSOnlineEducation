import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../auth/AuthContext";
import { getAuthRedirectUri, isExpoGo } from "../lib/google-auth";

export function LoginScreen() {
  const { signIn, signInWithGoogle, configured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<"password" | "google" | null>(null);
  const redirectUri = useMemo(() => getAuthRedirectUri(), []);

  const onSubmit = async () => {
    setError(null);
    if (!configured) {
      setError("Supabase is not configured. Add keys to mobile/.env and restart Expo.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Enter email and password.");
      return;
    }
    setSubmitting("password");
    const result = await signIn(email, password);
    setSubmitting(null);
    if (result.error) setError(result.error);
  };

  const onGoogle = async () => {
    setError(null);
    if (!configured) {
      setError("Supabase is not configured. Add keys to mobile/.env and restart Expo.");
      return;
    }
    setSubmitting("google");
    const result = await signInWithGoogle();
    setSubmitting(null);
    if (result.error) setError(result.error);
  };

  const busy = submitting !== null;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={styles.brand}>AIGS</Text>
      <Text style={styles.title}>Student login</Text>
      <Text style={styles.hint}>Sign in with Google or your LMS email to open My Learning.</Text>

      {!configured ? (
        <Text style={styles.warn}>
          Missing EXPO_PUBLIC_SUPABASE_URL / ANON_KEY — copy from the web app env into mobile/.env.
        </Text>
      ) : null}

      <Text style={styles.info}>
        Supabase → Auth → Redirect URLs — add both:{"\n"}
        {redirectUri}
        {"\n"}
        {redirectUri}**
      </Text>

      <Pressable
        style={[styles.googleButton, busy && styles.buttonDisabled]}
        onPress={onGoogle}
        disabled={busy}
      >
        {submitting === "google" ? (
          <ActivityIndicator color="#111827" />
        ) : (
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        )}
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerLabel}>or email</Text>
        <View style={styles.divider} />
      </View>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        editable={!busy}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        textContentType="password"
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
        onSubmitEditing={onSubmit}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.button, busy && styles.buttonDisabled]}
        onPress={onSubmit}
        disabled={busy}
      >
        {submitting === "password" ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Sign in</Text>
        )}
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#f7f8fa",
  },
  brand: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: "#5b6472",
    marginBottom: 24,
    lineHeight: 20,
  },
  warn: {
    fontSize: 13,
    color: "#9a3412",
    backgroundColor: "#ffedd5",
    padding: 12,
    marginBottom: 16,
    lineHeight: 18,
  },
  info: {
    fontSize: 12,
    color: "#1e3a5f",
    backgroundColor: "#e8f1ff",
    padding: 12,
    marginBottom: 16,
    lineHeight: 18,
  },
  googleButton: {
    borderWidth: 1,
    borderColor: "#d5dbe3",
    backgroundColor: "#fff",
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
    marginBottom: 20,
  },
  googleButtonText: {
    color: "#111827",
    fontWeight: "700",
    fontSize: 16,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 10,
  },
  divider: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#d5dbe3",
  },
  dividerLabel: {
    fontSize: 12,
    color: "#5b6472",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d5dbe3",
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  error: {
    color: "#b91c1c",
    marginBottom: 12,
    fontSize: 14,
  },
  button: {
    marginTop: 8,
    backgroundColor: "#0f3d2e",
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
