/** Resilient fetch: hard timeouts via AbortController and one polite retry on HTTP 429. */
import { TIMEOUTS } from "@/constants";

export class ProviderError extends Error {
  constructor(message: string, readonly status: number | null = null) {
    super(message);
    this.name = "ProviderError";
  }
}

export class TimeoutError extends ProviderError {
  constructor(ms: number) {
    super(`Request timed out after ${ms} ms`);
    this.name = "TimeoutError";
  }
}

export class RateLimitError extends ProviderError {
  constructor() {
    super("Provider rate limit reached (429)", 429);
    this.name = "RateLimitError";
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpOptions {
  timeoutMs: number;
  fetchImpl?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function fetchWithTimeout(url: string, init: RequestInit, opts: HttpOptions): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  try {
    return await (opts.fetchImpl ?? fetch)(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new TimeoutError(opts.timeoutMs);
    throw new ProviderError(error instanceof Error ? error.message : "Network error");
  } finally {
    clearTimeout(timer);
  }
}

/** Parse Retry-After (seconds) and cap it so the student never waits long. */
export function retryDelayMs(header: string | null): number {
  const seconds = Number(header);
  if (!Number.isFinite(seconds) || seconds <= 0) return 500;
  return Math.min(seconds * 1000, TIMEOUTS.maxRetryAfterMs);
}

export async function requestWithRetry(url: string, init: RequestInit, opts: HttpOptions): Promise<Response> {
  let response = await fetchWithTimeout(url, init, opts);
  if (response.status === 429) {
    await (opts.sleep ?? defaultSleep)(retryDelayMs(response.headers.get("retry-after")));
    response = await fetchWithTimeout(url, init, opts);
    if (response.status === 429) throw new RateLimitError();
  }
  if (!response.ok) throw new ProviderError(`Provider responded with HTTP ${response.status}`, response.status);
  return response;
}

export async function requestJson<T>(url: string, init: RequestInit, opts: HttpOptions): Promise<T> {
  const response = await requestWithRetry(url, init, opts);
  try {
    return (await response.json()) as T;
  } catch {
    throw new ProviderError("Provider returned invalid JSON", response.status);
  }
}
