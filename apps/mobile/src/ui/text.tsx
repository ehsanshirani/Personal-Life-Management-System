import { Text as NativeText, type TextProps } from "react-native";
import { FONTS, useColors, type Colors } from "./theme";

const SIZES = { small: 14, body: 16, large: 18, title: 24 };

interface Props extends TextProps {
  size?: keyof typeof SIZES;
  weight?: keyof typeof FONTS;
  color?: keyof Colors;
}

export function Text({
  size = "body",
  weight = "regular",
  color = "foreground",
  style,
  ...props
}: Props) {
  const colors = useColors();
  const fontSize = SIZES[size];
  return (
    <NativeText
      {...props}
      style={[
        {
          color: colors[color],
          fontFamily: FONTS[weight],
          fontSize,
          lineHeight: fontSize * 1.7,
          textAlign: "start",
        },
        style,
      ]}
    />
  );
}
