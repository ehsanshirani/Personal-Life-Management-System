import {
  CAPTURE_KIND_LABELS,
  describeCapture,
} from "@plms/shared/capture/describe";
import { parseCapture } from "@plms/shared/capture/parse";
import { hasOtherCurrency } from "@plms/shared/capture/prefill";
import {
  CAPTURE_KINDS,
  type CaptureContext,
  type CaptureKind,
} from "@plms/shared/capture/types";
import messages from "@plms/shared/messages";
import { router, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/fields";
import { Text } from "@/ui/text";
import { forgetHandoff, handOff } from "./handoff";
import { KindField } from "./kind-field";

const t = messages.capture;
const FORMS = {
  expense: "/new-transaction",
  income: "/new-transaction",
  task: "/new-task",
  event: "/new-event",
  note: "/new-note",
} as const;
const options = CAPTURE_KINDS.map((value) => ({
  value,
  label: CAPTURE_KIND_LABELS[value],
}));

/** Opens a form that is filled in from one sentence. It stores nothing. */
export function QuickCapture({ context }: { context: CaptureContext }) {
  const [text, setText] = useState("");
  /** Until the user chooses, the kind is a guess. */
  const [chosen, setChosen] = useState<CaptureKind>();
  const [saved, setSaved] = useState(false);
  const navigation = useNavigation();
  // The sentence is personal, so it does not outlive the session.
  useEffect(() => forgetHandoff, []);

  const isEmpty = !text.trim();
  const capture = parseCapture(text, context, chosen);
  const { kind } = capture;
  const isTransaction = kind === "expense" || kind === "income";
  const needsAccount = isTransaction && context.accounts.length === 0;

  function change(next: string) {
    setText(next);
    setSaved(false);
    if (!next.trim()) setChosen(undefined);
  }

  function openForm() {
    // Pressing twice must not open two forms of one sentence.
    if (isEmpty || needsAccount || !navigation.isFocused()) return;
    const id = handOff(capture, () => {
      change("");
      setSaved(true);
    });
    router.push({ pathname: FORMS[kind], params: { capture: id } });
  }

  return (
    <View style={{ gap: 12 }}>
      <TextField
        label={t.label}
        value={text}
        onChangeText={change}
        onSubmitEditing={openForm}
        returnKeyType="next"
        // The same as the title of a task, an event, and a note.
        maxLength={200}
        hint={
          <Text size="small" color="subtle">
            {isEmpty
              ? t.hint
              : `${t.understood} ${describeCapture(capture, context).join(" \u00b7 ")}`}
          </Text>
        }
      />
      {saved && (
        <Text size="small" accessibilityLiveRegion="polite">
          {t.saved}
        </Text>
      )}
      {!isEmpty && (
        <>
          <KindField
            label={t.kindLabel}
            value={kind}
            options={options}
            onChange={setChosen}
          />
          {needsAccount ? (
            <Text size="small">{messages.mobile.needAccount}</Text>
          ) : (
            hasOtherCurrency(capture, context.accounts) && (
              <Text size="small">{t.currencyMismatch}</Text>
            )
          )}
          <Button
            variant="primary"
            label={t.submit}
            disabled={needsAccount}
            onPress={openForm}
          />
        </>
      )}
    </View>
  );
}
