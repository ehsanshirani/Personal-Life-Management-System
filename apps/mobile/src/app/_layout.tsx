import { Vazirmatn_400Regular } from "@expo-google-fonts/vazirmatn/400Regular";
import { Vazirmatn_500Medium } from "@expo-google-fonts/vazirmatn/500Medium";
import { Vazirmatn_700Bold } from "@expo-google-fonts/vazirmatn/700Bold";
import { useFonts } from "expo-font";
import { LocaleProvider, SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SessionProvider, useSession } from "@/session/session";
import { RtlView } from "@/ui/rtl-view";
import { useColors } from "@/ui/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <LocaleProvider direction="rtl">
        <RtlView style={{ flex: 1 }}>
          <Navigator />
          <StatusBar style="auto" />
        </RtlView>
      </LocaleProvider>
    </SessionProvider>
  );
}

function Navigator() {
  const { isLoading, isSignedIn } = useSession();
  const colors = useColors();
  const [fontsLoaded, fontError] = useFonts({
    Vazirmatn_400Regular,
    Vazirmatn_500Medium,
    Vazirmatn_700Bold,
  });
  // Without the font, the system font still shows Persian.
  const isReady = !isLoading && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady) return null;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="new-transaction"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="record/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="new-task" options={{ presentation: "modal" }} />
        <Stack.Screen name="new-event" options={{ presentation: "modal" }} />
        <Stack.Screen name="new-note" options={{ presentation: "modal" }} />
        <Stack.Screen name="note/[id]" options={{ presentation: "modal" }} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
