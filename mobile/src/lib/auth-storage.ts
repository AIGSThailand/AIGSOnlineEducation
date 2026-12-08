import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { SupportedStorage } from "@supabase/supabase-js";

/** SecureStore value size limit — session JWTs are chunked across keys. */
const CHUNK_SIZE = 1800;

const memory = new Map<string, string>();

async function secureGet(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

async function secureSet(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
    memory.set(key, value);
  } catch {
    memory.set(key, value);
  }
}

async function secureDelete(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
  memory.delete(key);
}

/**
 * Supabase auth storage for Expo.
 * Uses SecureStore on native (chunked) and localStorage on web.
 * Falls back to in-memory if the native module is unavailable.
 */
export const authStorage: SupportedStorage = {
  async getItem(key) {
    if (Platform.OS === "web") {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return memory.get(key) ?? null;
      }
    }

    const chunkCountRaw = await secureGet(`${key}.chunks`);
    if (chunkCountRaw != null) {
      const count = Number(chunkCountRaw);
      if (!Number.isFinite(count) || count <= 0) return null;
      let value = "";
      for (let i = 0; i < count; i += 1) {
        value += (await secureGet(`${key}.${i}`)) ?? "";
      }
      return value || null;
    }

    return secureGet(key);
  },

  async setItem(key, value) {
    if (Platform.OS === "web") {
      try {
        globalThis.localStorage?.setItem(key, value);
        return;
      } catch {
        memory.set(key, value);
        return;
      }
    }

    // Clear any previous single-key or chunked values.
    await removeChunked(key);
    await secureDelete(key);

    if (value.length <= CHUNK_SIZE) {
      await secureSet(key, value);
      return;
    }

    const chunks = Math.ceil(value.length / CHUNK_SIZE);
    await secureSet(`${key}.chunks`, String(chunks));
    for (let i = 0; i < chunks; i += 1) {
      const part = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await secureSet(`${key}.${i}`, part);
    }
  },

  async removeItem(key) {
    if (Platform.OS === "web") {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        // ignore
      }
      memory.delete(key);
      return;
    }

    await removeChunked(key);
    await secureDelete(key);
  },
};

async function removeChunked(key: string) {
  const chunkCountRaw = await secureGet(`${key}.chunks`);
  if (chunkCountRaw == null) return;
  const count = Number(chunkCountRaw);
  if (Number.isFinite(count)) {
    for (let i = 0; i < count; i += 1) {
      await secureDelete(`${key}.${i}`);
    }
  }
  await secureDelete(`${key}.chunks`);
}
