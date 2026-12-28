import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, createApi } from "./client";

const baseUrl = "http://api.test";

function answer(status: number, body?: unknown) {
  const fetch = vi.fn(
    async (_url: string, _init: RequestInit) =>
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
      }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe("createApi", () => {
  it("sends the token and an encoded query", async () => {
    const fetch = answer(200, [1]);
    const api = createApi({ baseUrl, token: "abc" });
    expect(await api.get("/events", { timeZone: "Asia/Tehran" })).toEqual([1]);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${baseUrl}/events?timeZone=Asia%2FTehran`);
    expect(init.headers).toEqual({ Authorization: "Bearer abc" });
  });

  it("sends a change as JSON and accepts an empty answer", async () => {
    const fetch = answer(204);
    const api = createApi({ baseUrl, token: "abc" });
    await api.send({ method: "POST", path: "/tasks", body: { title: "x" } });
    const [, init] = fetch.mock.calls[0];
    expect(init.body).toBe('{"title":"x"}');
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("reports the end of the session", async () => {
    answer(401);
    const onSignedOut = vi.fn();
    const api = createApi({ baseUrl, token: "old", onSignedOut });
    await expect(api.get("/tasks")).rejects.toEqual(new ApiError(401));
    expect(onSignedOut).toHaveBeenCalledOnce();
  });

  it("does not take a wrong password for the end of a session", async () => {
    answer(401);
    const onSignedOut = vi.fn();
    const api = createApi({ baseUrl, onSignedOut });
    await expect(api.signIn("a@example.com", "x")).rejects.toMatchObject({
      status: 401,
    });
    expect(onSignedOut).not.toHaveBeenCalled();
  });
});
