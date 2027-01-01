"use client";

import { useEffect } from "react";
import { startPush } from "./push";

/** Makes the browser ready for notifications and for the offline page. */
export function PushStart() {
  useEffect(() => {
    void startPush();
  }, []);
  return null;
}
