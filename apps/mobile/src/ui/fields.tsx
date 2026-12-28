import Ionicons from "@expo/vector-icons/Ionicons";
import messages from "@plms/shared/messages";
import { useState, type PropsWithChildren, type ReactNode } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "./button";
import { ErrorText } from "./card";
import { RtlView } from "./rtl-view";
import { Text } from "./text";
import { FONTS, TOUCH, useColors, type Colors } from "./theme";

interface FieldProps extends PropsWithChildren {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text size="small" weight="medium">
        {label}
      </Text>
      {children}
      {hint}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const controlStyle = (colors: Colors, hasError: boolean) => ({
  minHeight: TOUCH,
  paddingHorizontal: 12,
  borderWidth: 1,
  borderRadius: 10,
  borderColor: hasError ? colors.danger : colors.border,
  backgroundColor: colors.surface,
});

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** For text that is not Persian, such as an email address. */
  isLtr?: boolean;
  /** Of a field with several lines. */
  minHeight?: number;
}

export function TextField({
  label,
  error,
  hint,
  isLtr = false,
  multiline,
  minHeight = 96,
  ...input
}: TextFieldProps) {
  const colors = useColors();
  return (
    <Field label={label} error={error} hint={hint}>
      <TextInput
        {...input}
        multiline={multiline}
        accessibilityLabel={label}
        style={[
          controlStyle(colors, Boolean(error)),
          {
            minHeight: multiline ? minHeight : TOUCH,
            paddingVertical: 10,
            color: colors.foreground,
            fontFamily: FONTS.regular,
            fontSize: 16,
            direction: isLtr ? "ltr" : "rtl",
            textAlign: "start",
            textAlignVertical: multiline ? "top" : "center",
          },
        ]}
      />
    </Field>
  );
}

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckboxField({
  label,
  checked,
  onChange,
}: CheckboxFieldProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons
        name={checked ? "checkbox" : "square-outline"}
        size={24}
        color={checked ? colors.primary : colors.subtle}
      />
      <Text style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

export interface Option<T> {
  value: T;
  label: string;
}

interface ChoiceProps<T> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

/** A few options side by side. */
export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChange,
}: ChoiceProps<T>) {
  const colors = useColors();
  return (
    <Field label={label}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ flexDirection: "row", gap: 8 }}
      >
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked }}
              aria-checked={checked}
              onPress={() => onChange(option.value)}
              style={{
                ...controlStyle(colors, false),
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: checked ? colors.primary : colors.surface,
                borderColor: checked ? colors.primary : colors.border,
              }}
            >
              <Text
                size="small"
                weight="medium"
                color={checked ? "onPrimary" : "foreground"}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

interface PickerProps<T> extends ChoiceProps<T> {
  hasError?: boolean;
}

/** One of many options, from a list at the bottom of the screen. */
export function Picker<T extends string | number>({
  label,
  value,
  options,
  onChange,
  hasError = false,
}: PickerProps<T>) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const selected = options.findIndex((option) => option.value === value);
  const text = options[selected]?.label ?? "";
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          ...controlStyle(colors, hasError),
          justifyContent: "center",
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text numberOfLines={1}>{text}</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={close}
      >
        <RtlView style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            accessibilityLabel={messages.common.close}
            onPress={close}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              start: 0,
              end: 0,
              backgroundColor: "rgba(0, 0, 0, 0.5)",
            }}
          />
          <View
            accessibilityViewIsModal
            style={{
              maxHeight: "70%",
              paddingBottom: insets.bottom,
              borderTopStartRadius: 18,
              borderTopEndRadius: 18,
              backgroundColor: colors.background,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingStart: 16,
                paddingVertical: 4,
              }}
            >
              <Text weight="bold" accessibilityRole="header">
                {label}
              </Text>
              <Button
                variant="quiet"
                label={messages.common.close}
                onPress={close}
              />
            </View>
            <FlatList
              data={options}
              keyExtractor={(option) => String(option.value)}
              getItemLayout={(_, index) => ({
                length: TOUCH,
                offset: TOUCH * index,
                index,
              })}
              initialScrollIndex={Math.max(0, selected - 2)}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      onChange(item.value);
                      close();
                    }}
                    style={({ pressed }) => ({
                      height: TOUCH,
                      justifyContent: "center",
                      paddingHorizontal: 16,
                      backgroundColor:
                        isSelected || pressed ? colors.muted : "transparent",
                    })}
                  >
                    <Text
                      numberOfLines={1}
                      weight={isSelected ? "bold" : "regular"}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </View>
        </RtlView>
      </Modal>
    </>
  );
}

export function PickerField<T extends string | number>({
  error,
  ...picker
}: ChoiceProps<T> & { error?: string }) {
  return (
    <Field label={picker.label} error={error}>
      <Picker {...picker} hasError={Boolean(error)} />
    </Field>
  );
}
