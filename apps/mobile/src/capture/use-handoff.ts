import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { findHandoff } from "./handoff";

/** What to fill the form in with, when quick capture opened it. */
export function useHandoff() {
  const { capture } = useLocalSearchParams<{ capture?: string }>();
  const [handoff] = useState(() => findHandoff(capture));
  return handoff;
}
