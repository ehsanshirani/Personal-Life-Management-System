import messages from "@plms/shared/messages";
import { router, useNavigation } from "expo-router";
import type { PropsWithChildren, ReactNode } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { ErrorText } from "./card";
import { Screen } from "./screen";

/** Leaves the form. The previous screen loads its data again. */
export function useCloseForm() {
  const navigation = useNavigation();
  return () => {
    // Closed before the answer arrived: do not leave the screen below too.
    if (!navigation.isFocused()) return;
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };
}

interface FormScreenProps extends PropsWithChildren {
  title: string;
  pending: boolean;
  error?: string;
  onSubmit: () => void;
  /** Below the save button. */
  footer?: ReactNode;
}

export function FormScreen({
  title,
  pending,
  error,
  onSubmit,
  footer,
  children,
}: FormScreenProps) {
  const closeForm = useCloseForm();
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
        {footer}
      </View>
    </Screen>
  );
}
