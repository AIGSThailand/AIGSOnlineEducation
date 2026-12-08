/**
 * Mobile BFF client — point at Next.js once student learning APIs exist.
 * Beta endpoints (planned):
 *   GET  /api/mobile/me
 *   GET  /api/mobile/courses
 *   GET  /api/mobile/courses/:id/player
 *   GET  /api/mobile/lessons/:id
 *   POST /api/mobile/progress
 *   quiz load / start / submit
 */

const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export async function apiFetch(
  path: string,
  options: RequestInit & { accessToken?: string } = {}
): Promise<Response> {
  if (!baseUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is not set");
  }

  const { accessToken, headers, ...rest } = options;
  return fetch(`${baseUrl}${path.startsWith("/") ? path : `/${path}`}`, {
    ...rest,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
  });
}
