import messages from "@plms/shared/messages";
import { router } from "expo-router";
import type { PropsWithChildren } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { ErrorText } from "./card";
import { Screen } from "./screen";

/** Leaves a form. The previous screen loads its data again. */
export function closeForm(): void {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

interface FormScreenProps extends PropsWithChildren {
  title: string;
  pending: boolean;
  error?: string;
  onSubmit: () => void;
}

export function FormScreen({
  title,
  pending,
  error,
  onSubmit,
  children,
}: FormScreenProps) {
  return (
    <Screen
      title={title}
      action={
        <Button
          variant="quiet"
          label={messages.common.cancel}
          onPress={closeForm}
        />
      }
    >
      <View style={{ gap: 20 }}>
        {children}
        <ErrorText>{error}</ErrorText>
        <Button
          variant="primary"
          label={pending ? messages.common.saving : messages.common.save}
          pending={pending}
          onPress={onSubmit}
        />
      </View>
    </Screen>
  );
}
