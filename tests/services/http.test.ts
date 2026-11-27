import { describe, expect, it, vi } from "vitest";
import { ProviderError, RateLimitError, TimeoutError, fetchWithTimeout, requestJson, requestWithRetry, retryDelayMs } from "@/services/http";
import { describeFailure, runChain } from "@/services/chain";

const res = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers });

describe("fetchWithTimeout", () => {
  it("aborts slow requests with TimeoutError", async () => {
    const slow = (_u: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))));
    await expect(fetchWithTimeout("u", {}, { timeoutMs: 20, fetchImpl: slow })).rejects.toBeInstanceOf(TimeoutError);
  });
  it("wraps network errors", async () => {
    const broken = async () => { throw new Error("ECONNRESET"); };
    await expect(fetchWithTimeout("u", {}, { timeoutMs: 1000, fetchImpl: broken })).rejects.toThrow("ECONNRESET");
    const weird = async () => { throw "x"; };
    await expect(fetchWithTimeout("u", {}, { timeoutMs: 1000, fetchImpl: weird })).rejects.toThrow("Network error");
  });
});

describe("429 rate limit handling", () => {
  it("retries once after Retry-After then succeeds", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(res(429, {}, { "retry-after": "1" })).mockResolvedValueOnce(res(200, { ok: true }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(requestJson("u", {}, { timeoutMs: 1000, fetchImpl, sleep })).resolves.toEqual({ ok: true });
    expect(sleep).toHaveBeenCalledWith(1000);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
  it("throws RateLimitError when still limited", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(res(429));
    await expect(requestWithRetry("u", {}, { timeoutMs: 1000, fetchImpl, sleep: async () => undefined })).rejects.toBeInstanceOf(RateLimitError);
  });
  it("caps and defaults the retry delay", () => {
    expect(retryDelayMs("60")).toBe(2000);
    expect(retryDelayMs(null)).toBe(500);
    expect(retryDelayMs("abc")).toBe(500);
  });
  it("raises ProviderError on HTTP errors and bad JSON", async () => {
    await expect(requestJson("u", {}, { timeoutMs: 1000, fetchImpl: async () => res(500) })).rejects.toMatchObject({ status: 500 });
    await expect(requestJson("u", {}, { timeoutMs: 1000, fetchImpl: async () => res(200, "not json") })).rejects.toBeInstanceOf(ProviderError);
  });
  it("uses the default sleep", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(res(429, {}, { "retry-after": "0.01" })).mockResolvedValueOnce(res(200, {}));
    await expect(requestWithRetry("u", {}, { timeoutMs: 1000, fetchImpl })).resolves.toBeInstanceOf(Response);
  });
});

describe("provider chain (offline fallback)", () => {
  it("falls through to the next provider and records notices", async () => {
    const notices: string[] = [];
    const providers = [{ name: "paid" }, { name: "free" }];
    const out = await runChain(providers, async (p) => {
      if (p.name === "paid") throw new RateLimitError();
      return p.name;
    }, notices);
    expect(out).toBe("free");
    expect(notices).toEqual(["paid: rate limited, used fallback"]);
  });
  it("throws the last error when all fail, or when none exist", async () => {
    await expect(runChain([{ name: "a" }], async () => { throw new TimeoutError(5); }, [])).rejects.toBeInstanceOf(TimeoutError);
    await expect(runChain([], async () => 1, [])).rejects.toThrow("No provider");
  });
  it("describes failures", () => {
    expect(describeFailure("x", new TimeoutError(1))).toMatch(/timed out/);
    expect(describeFailure("x", "boom")).toMatch(/unavailable/);
  });
});
