/**
 * Mobile client for the Next.js learning API and web player links.
 */

const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export async function apiFetch(
  path: string,
  options: RequestInit & { accessToken?: string } = {}
): Promise<Response> {
  const { accessToken, headers, ...rest } = options;
  return fetch(webAppUrl(path), {
    ...rest,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
  });
}

export function webAppUrl(path: string): string {
  if (!baseUrl) throw new Error("The learning server is not configured.");
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
