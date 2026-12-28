import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { createApi, type Api } from "@/api/client";
import { API_URL } from "@/api/config";
import { readStoredToken, storeToken } from "./token-storage";

interface Session {
  api: Api;
  isLoading: boolean;
  isSignedIn: boolean;
  /** Throws what the API client throws. */
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string>();

  useEffect(() => {
    void readStoredToken().then((stored) => {
      setToken(stored);
      setIsLoading(false);
    });
  }, []);

  const change = useCallback(async (next: string | undefined) => {
    setToken(next);
    await storeToken(next).catch(() => {
      // The session still works, but only until the app closes.
    });
  }, []);

  const session = useMemo<Session>(() => {
    const api = createApi({
      baseUrl: API_URL,
      token,
      onSignedOut: () => void change(undefined),
    });
    return {
      api,
      isLoading,
      isSignedIn: token !== undefined,
      signIn: async (email, password) =>
        change(await api.signIn(email, password)),
      signOut: async () => {
        // Without a connection the phone still forgets the token.
        await api
          .send({ method: "POST", path: "/auth/logout" })
          .catch(() => undefined);
        await change(undefined);
      },
    };
  }, [token, isLoading, change]);

  return <SessionContext value={session}>{children}</SessionContext>;
}
