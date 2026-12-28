import { useNavigation } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSession } from "@/session/session";
import type { Api } from "./client";

/**
 * Loads data when the screen opens, and again when the user comes back to
 * the screen or to the app. The old data stays visible until the new arrives.
 *
 * `load` must keep its identity between renders.
 */
export function useLoad<T>(load: (api: Api) => Promise<T>) {
  const { api } = useSession();
  const navigation = useNavigation();
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(() => {
    // Only the answer to the latest request counts.
    const id = ++latest.current;
    return load(api).then(
      (result) => {
        if (id !== latest.current) return;
        setData(result);
        setFailed(false);
      },
      () => {
        if (id === latest.current) setFailed(true);
      },
    );
  }, [api, load]);

  // Not useFocusEffect: the first screen after signing in gets no focus event.
  useEffect(() => {
    let isFirstLoad = true;
    void reload().finally(() => (isFirstLoad = false));
    const unsubscribe = navigation.addListener("focus", () => {
      if (!isFirstLoad) void reload();
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void reload();
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, [navigation, reload]);

  return { data, failed, reload };
}
