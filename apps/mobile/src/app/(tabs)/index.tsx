import { formatDate, weekdayOf } from "@plms/shared/calendar/calendar-system";
import messages from "@plms/shared/messages";
import { router } from "expo-router";
import { View } from "react-native";
import type { Change } from "@/api/client";
import { useLoad } from "@/api/use-load";
import { useMutation } from "@/api/use-mutation";
import { QuickCapture } from "@/capture/quick-capture";
import { loadDashboard } from "@/dashboard/load-dashboard";
import {
  Balances,
  DueReminders,
  EventAgenda,
  MonthTotals,
  PlannedAgenda,
  TaskAgenda,
} from "@/dashboard/sections";
import { useSession } from "@/session/session";
import { Button } from "@/ui/button";
import { ErrorText } from "@/ui/card";
import { LoadState, Screen } from "@/ui/screen";
import { Text } from "@/ui/text";

export default function DashboardScreen() {
  const { signOut } = useSession();
  const { data, failed, reload } = useLoad(loadDashboard);
  const { mutate, pending, error } = useMutation();

  async function change(change: Change) {
    if (await mutate(change)) await reload();
  }

  return (
    <Screen
      hasTabBar
      title={messages.dashboard.title}
      onRefresh={reload}
      action={
        <Button
          variant="quiet"
          label={messages.auth.signOut}
          onPress={signOut}
        />
      }
    >
      <LoadState
        failed={failed}
        hasData={data !== undefined}
        onRetry={reload}
      />
      {data && (
        <>
          <View style={{ gap: 16 }}>
            <View>
              <Text weight="bold" size="large">
                {messages.calendar.weekdays[weekdayOf(data.date)]}{" "}
                {formatDate(data.date, "jalali")}
              </Text>
              <Text size="small" color="subtle">
                {formatDate(data.date, "gregorian")}
              </Text>
            </View>
            <View
              accessibilityLabel={messages.dashboard.quickAdd}
              style={{ flexDirection: "row", gap: 8 }}
            >
              {data.accounts.length > 0 && (
                <View style={{ flex: 1 }}>
                  <Button
                    variant="primary"
                    label={messages.transactions.new}
                    onPress={() => router.push("/new-transaction")}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Button
                  label={messages.tasks.new}
                  onPress={() => router.push("/new-task")}
                />
              </View>
            </View>
          </View>
          <QuickCapture
            context={{
              today: data.date,
              accounts: data.accounts,
              categories: data.categories,
            }}
          />
          <ErrorText>{error}</ErrorText>
          <DueReminders data={data} pending={pending} onChange={change} />
          <PlannedAgenda data={data} />
          <TaskAgenda data={data} pending={pending} onChange={change} />
          <EventAgenda data={data} />
          <Balances data={data} />
          <MonthTotals data={data} />
        </>
      )}
    </Screen>
  );
}
