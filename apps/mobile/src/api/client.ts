const TIMEOUT = 10_000;

/** The API answered, but not with success. Other errors mean no answer. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API answered with ${status}`);
  }
}

export interface Change {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path below the API root, such as /tasks. */
  path: string;
  body?: unknown;
}

interface ApiOptions {
  baseUrl: string;
  token?: string;
  /** Called when the session of the token has ended. */
  onSignedOut?: () => void;
}

export type Api = ReturnType<typeof createApi>;

export function createApi({ baseUrl, token, onSignedOut }: ApiOptions) {
  async function request(path: string, init: RequestInit): Promise<Response> {
    // React Native has no AbortSignal.timeout.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init.body) headers["Content-Type"] = "application/json";
    try {
      const response = await fetch(baseUrl + path, {
        ...init,
        headers,
        // The web preview must not mix in the cookie of the web app.
        credentials: "omit",
        signal: controller.signal,
      });
      if (response.ok) return response;
      if (response.status === 401 && token) onSignedOut?.();
      throw new ApiError(response.status);
    } finally {
      clearTimeout(timer);
    }
  }

  const change = ({ method, path, body }: Change) =>
    request(path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  return {
    async get<T>(
      path: string,
      query: Record<string, string | number> = {},
    ): Promise<T> {
      const search = Object.entries(query)
        .map((pair) => pair.map(encodeURIComponent).join("="))
        .join("&");
      const response = await request(search ? `${path}?${search}` : path, {
        method: "GET",
      });
      return response.json() as Promise<T>;
    },

    async send(options: Change): Promise<void> {
      await change(options);
    },

    async signIn(email: string, password: string): Promise<string> {
      const response = await change({
        method: "POST",
        path: "/auth/token",
        body: { email, password },
      });
      const { token } = (await response.json()) as { token: string };
      return token;
    },
  };
}
