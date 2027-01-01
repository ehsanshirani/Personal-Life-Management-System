import type { CaptureKind } from "@plms/shared/capture/types";
import { Pressable, View } from "react-native";
import { Field, type Option } from "@/ui/fields";
import { Text } from "@/ui/text";
import { TOUCH, useColors } from "@/ui/theme";

interface KindFieldProps {
  label: string;
  value: CaptureKind;
  options: Option<CaptureKind>[];
  onChange: (value: CaptureKind) => void;
}

/** Like ChoiceField, but five options need a second line on a small phone. */
export function KindField({ label, value, options, onChange }: KindFieldProps) {
  const colors = useColors();
  return (
    <Field label={label}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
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
                minHeight: TOUCH,
                justifyContent: "center",
                paddingHorizontal: 14,
                borderWidth: 1,
                borderRadius: 10,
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
