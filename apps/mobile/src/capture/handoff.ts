import type { Capture } from "@plms/shared/capture/types";
import { randomUUID } from "expo-crypto";

interface Handoff {
  id: string;
  capture: Capture;
  onSaved: () => void;
}

/**
 * What the dashboard passes to the form that it opens. It stays in memory and
 * only its id is in the route, because a route becomes a link and, on the web,
 * a part of the browser history.
 */
let waiting: Handoff | undefined;

/** Returns the id for the route of the form. */
export function handOff(capture: Capture, onSaved: () => void): string {
  const id = randomUUID();
  waiting = {
    id,
    capture,
    onSaved: () => {
      // Opening the same link again must not offer to save it twice.
      forgetHandoff();
      onSaved();
    },
  };
  return id;
}

export const findHandoff = (id: string | undefined) =>
  id !== undefined && waiting?.id === id ? waiting : undefined;

export function forgetHandoff() {
  waiting = undefined;
}
