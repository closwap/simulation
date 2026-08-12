/**
 * Thin HTTP layer.
 *
 * The base URL is the only thing the frontend knows about the backend, so the
 * two can be deployed on different hosts. An empty VITE_API_URL means offline
 * DEMO mode: nothing here is ever called.
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
export const HAS_BACKEND = API_URL.length > 0;

export class ApiError extends Error {}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 20000,
): Promise<T> {
  if (!HAS_BACKEND) throw new ApiError("Aucun backend configuré (VITE_API_URL est vide).");

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    if (!response.ok) throw new ApiError(`${response.status} ${response.statusText}`);
    return (await response.json()) as T;
  } catch (error) {
    throw error instanceof ApiError
      ? error
      : new ApiError(error instanceof Error ? error.message : "Requête impossible.");
  } finally {
    window.clearTimeout(timer);
  }
}
