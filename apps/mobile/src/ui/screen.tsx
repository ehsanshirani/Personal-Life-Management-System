import messages from "@plms/shared/messages";
import { useState, type PropsWithChildren, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "./button";
import { Text } from "./text";
import { useColors } from "./theme";

interface ScreenProps extends PropsWithChildren {
  title: string;
  /** Beside the title. */
  action?: ReactNode;
  onRefresh?: () => Promise<void>;
  /** Screens in the tabs already end above the bottom edge. */
  hasTabBar?: boolean;
}

export function Screen({
  title,
  action,
  onRefresh,
  hasTabBar = false,
  children,
}: ScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "web" ? undefined : "padding"}
    >
      <View
        style={{
          minHeight: 56,
          marginTop: insets.top,
          paddingStart: 16,
          paddingEnd: 8,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text size="title" weight="bold" accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 24 + (hasTabBar ? 0 : insets.bottom),
          gap: 28,
        }}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          )
        }
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface LoadStateProps {
  failed: boolean;
  hasData: boolean;
  onRetry: () => void;
}

/** What to show in place of the data, or above data that is out of date. */
export function LoadState({ failed, hasData, onRetry }: LoadStateProps) {
  const colors = useColors();
  if (failed) {
    return (
      <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
        <Text color="danger">{messages.errors.network}</Text>
        <Button label={messages.common.retry} onPress={onRetry} />
      </View>
    );
  }
  if (hasData) return null;
  return (
    <ActivityIndicator
      size="large"
      color={colors.primary}
      accessibilityLabel={messages.common.loading}
      style={{ marginTop: 48 }}
    />
  );
}
