import { Children, type PropsWithChildren } from "react";
import { View } from "react-native";
import { Text } from "./text";
import { useColors } from "./theme";

/** A bordered box with a line between its children. */
export function Card({ children }: PropsWithChildren) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 14,
        overflow: "hidden",
      }}
    >
      {Children.toArray(children).map((child, index) => (
        <View
          key={index}
          style={{ borderTopWidth: index && 1, borderColor: colors.border }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

export function EmptyCard({ text }: { text: string }) {
  return (
    <Card>
      <Text color="subtle" style={{ padding: 28, textAlign: "center" }}>
        {text}
      </Text>
    </Card>
  );
}

/** Read aloud when it appears. */
export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <Text
      size="small"
      color="danger"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {children}
    </Text>
  );
}
