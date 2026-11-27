/** Try providers in order; a failure falls through to the next (paid -> free -> offline). */
import { RateLimitError, TimeoutError } from "./http";

export interface Named {
  name: string;
}

export function describeFailure(name: string, error: unknown): string {
  if (error instanceof RateLimitError) return `${name}: rate limited, used fallback`;
  if (error instanceof TimeoutError) return `${name}: timed out, used fallback`;
  return `${name}: unavailable, used fallback`;
}

export async function runChain<P extends Named, T>(
  providers: readonly P[],
  call: (provider: P) => Promise<T>,
  notices: string[],
): Promise<T> {
  let lastError: unknown = new Error("No provider configured");
  for (const provider of providers) {
    try {
      return await call(provider);
    } catch (error) {
      lastError = error;
      notices.push(describeFailure(provider.name, error));
      console.warn(`[provider] ${provider.name} failed:`, error instanceof Error ? error.message : error);
    }
  }
  throw lastError;
}
