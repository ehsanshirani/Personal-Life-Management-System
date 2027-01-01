"use client";

import { useEffect, useState } from "react";
import messages from "@plms/shared/messages";
import { FormError } from "@/shared/components/dialog";
import {
  card,
  primaryButton,
  secondaryButton,
} from "@/shared/components/styles";
import {
  PushError,
  readPushState,
  sendTestPush,
  startPush,
  turnOffPush,
  turnOnPush,
  type PushState,
} from "./push";

const t = messages.push;

/** Some browsers refuse to answer, for example in a private window. */
const readState = (): Promise<PushState> =>
  readPushState().catch(() => "unsupported");

export function PushSettings() {
  const [state, setState] = useState<PushState | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    // The start may still replace the subscription.
    void startPush().then(readState).then(setState);
  }, []);

  /** Returns whether it succeeded. */
  async function run(action: () => Promise<void>): Promise<boolean> {
    setPending(true);
    setError(null);
    setTestSent(false);
    try {
      await action();
      return true;
    } catch (error) {
      setError(error instanceof PushError ? error.message : t.failed);
      return false;
    } finally {
      setState(await readState());
      setPending(false);
    }
  }

  const isOn = state === "on";
  return (
    <>
      <div className={`${card} max-w-lg p-4`}>
        <p role="status">{state ? t.states[state] : messages.common.loading}</p>
        {(isOn || state === "off") && (
          <div className="mt-4 flex flex-wrap gap-2">
            {/* One button for both, so that it keeps the focus. */}
            <button
              type="button"
              className={isOn ? secondaryButton : primaryButton}
              disabled={pending}
              onClick={() => run(isOn ? turnOffPush : turnOnPush)}
            >
              {isOn ? t.turnOff : t.turnOn}
            </button>
            {isOn && (
              <button
                type="button"
                className={secondaryButton}
                disabled={pending}
                onClick={async () => setTestSent(await run(sendTestPush))}
              >
                {t.sendTest}
              </button>
            )}
          </div>
        )}
        <div role="status" className="text-sm font-medium">
          {testSent && <p className="mt-4">{t.testSent}</p>}
        </div>
        <FormError message={error} />
      </div>
      {state !== "needsInstall" && (
        <p className="mt-3 text-sm text-subtle [@media(display-mode:standalone)]:hidden">
          {t.install}
        </p>
      )}
    </>
  );
}
