import { useColorScheme } from "react-native";

/** The same colors as apps/web/src/app/globals.css. */
const light = {
  background: "#f6f7f7",
  surface: "#ffffff",
  muted: "#edf0f0",
  border: "#d5dbdb",
  foreground: "#172121",
  subtle: "#566363",
  primary: "#0f6b66",
  onPrimary: "#ffffff",
  income: "#166b3a",
  expense: "#b3261e",
  danger: "#b3261e",
  holiday: "#b3261e",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#101616",
  surface: "#182020",
  muted: "#243030",
  border: "#344242",
  foreground: "#e8eeee",
  subtle: "#a3b1b1",
  primary: "#6fd0c8",
  onPrimary: "#06201e",
  income: "#7ed79f",
  expense: "#ffa199",
  danger: "#ffa199",
  holiday: "#ffa199",
};

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

/** One family for each weight, because Android does not combine them. */
export const FONTS = {
  regular: "Vazirmatn_400Regular",
  medium: "Vazirmatn_500Medium",
  bold: "Vazirmatn_700Bold",
};

/** The smallest comfortable size of something to tap. */
export const TOUCH = 48;
