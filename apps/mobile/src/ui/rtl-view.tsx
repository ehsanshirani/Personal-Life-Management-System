import { Platform, View, type ViewProps } from "react-native";

// React Native for Web reads the direction from this attribute.
const webProps = Platform.OS === "web" ? { dir: "rtl" } : {};

/**
 * The interface is Persian on every phone, whatever its language is. Needed
 * at the root of the app and of each Modal, which has a tree of its own.
 */
export function RtlView({ style, ...props }: ViewProps) {
  return (
    <View {...webProps} {...props} style={[{ direction: "rtl" }, style]} />
  );
}
