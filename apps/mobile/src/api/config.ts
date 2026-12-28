import { Platform } from "react-native";

// The Android emulator reaches the host machine through 10.0.2.2.
const defaultUrl = Platform.select({
  android: "http://10.0.2.2:4000",
  default: "http://localhost:4000",
});

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? defaultUrl;
