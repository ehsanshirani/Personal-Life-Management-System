import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
} from "react-native";
import { Text } from "./text";
import { TOUCH, useColors } from "./theme";

interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: "primary" | "secondary" | "quiet";
  pending?: boolean;
}

export function Button({
  label,
  variant = "secondary",
  pending = false,
  disabled,
  ...props
}: ButtonProps) {
  const colors = useColors();
  const isPrimary = variant === "primary";
  const isOff = disabled || pending;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(isOff), busy: pending }}
      {...props}
      disabled={isOff}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: variant === "secondary" ? 1 : 0,
        borderColor: colors.border,
        backgroundColor: isPrimary
          ? colors.primary
          : variant === "secondary"
            ? colors.surface
            : "transparent",
        opacity: isOff ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      {pending && (
        <ActivityIndicator
          color={isPrimary ? colors.onPrimary : colors.foreground}
        />
      )}
      <Text
        weight="medium"
        size="small"
        color={
          isPrimary
            ? "onPrimary"
            : variant === "quiet"
              ? "subtle"
              : "foreground"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
