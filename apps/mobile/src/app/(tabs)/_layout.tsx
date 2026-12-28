import Ionicons from "@expo/vector-icons/Ionicons";
import messages from "@plms/shared/messages";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FONTS, useColors } from "@/ui/theme";

export default function TabsLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.subtle,
        tabBarLabelStyle: {
          fontFamily: FONTS.medium,
          fontSize: 12,
          lineHeight: 20,
        },
        tabBarStyle: {
          // The default height cuts off the font, which is taller than most.
          height: 62 + insets.bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: messages.nav.dashboard,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="home-outline"
              color={focused ? colors.primary : colors.subtle}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: messages.nav.agenda,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="calendar-outline"
              color={focused ? colors.primary : colors.subtle}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: messages.nav.tasks,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="checkbox-outline"
              color={focused ? colors.primary : colors.subtle}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: messages.nav.notes,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="document-text-outline"
              color={focused ? colors.primary : colors.subtle}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
