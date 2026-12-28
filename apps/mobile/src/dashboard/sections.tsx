import { formatMonth, fromIsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { formatDay, formatTime, visibleDay } from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import {
  dismissReminder,
  formatReminderDetails,
} from "@plms/shared/reminders/types";
import { toggleTask } from "@plms/shared/tasks/types";
import type { PropsWithChildren } from "react";
import { View } from "react-native";
import type { Change } from "@/api/client";
import { Money } from "@/finance/money";
import { TaskRow } from "@/tasks/task-row";
import { Button } from "@/ui/button";
import { Card, EmptyCard } from "@/ui/card";
import { Text } from "@/ui/text";
import type { DashboardData } from "./load-dashboard";

const t = messages.dashboard;
const EVENT_LIMIT = 10;
const TOTALS = [
  { key: "income", color: "income" },
  { key: "expense", color: "expense" },
  { key: "net", color: "foreground" },
] as const;

interface SectionProps {
  data: DashboardData;
}

interface ChangeableProps extends SectionProps {
  pending: boolean;
  onChange: (change: Change) => void;
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={{ gap: 10 }}>
      <Text size="large" weight="bold" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function More({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Text size="small" color="subtle">
      {toPersianDigits(count)} {t.more}
    </Text>
  );
}

export function DueReminders({ data, pending, onChange }: ChangeableProps) {
  if (data.dueReminders.length === 0) return null;
  return (
    <Section title={t.reminders}>
      <Card>
        {data.dueReminders.map((reminder) => (
          <View
            key={reminder.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text weight="medium">{reminder.source.title}</Text>
              <Text size="small" color="subtle">
                {formatReminderDetails(reminder)}
              </Text>
            </View>
            <Button
              label={messages.reminders.dismiss}
              accessibilityLabel={`${messages.reminders.dismiss}: ${reminder.source.title}`}
              disabled={pending}
              onPress={() => onChange(dismissReminder(reminder))}
            />
          </View>
        ))}
      </Card>
    </Section>
  );
}

export function TaskAgenda({ data, pending, onChange }: ChangeableProps) {
  return (
    <Section title={t.tasks}>
      {data.tasks.length === 0 ? (
        <EmptyCard text={t.emptyTasks} />
      ) : (
        <Card>
          {data.tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={data.date}
              disabled={pending}
              onToggle={(done) => onChange(toggleTask(task, done))}
            />
          ))}
        </Card>
      )}
      <More count={data.hiddenTasks} />
    </Section>
  );
}

export function EventAgenda({ data }: SectionProps) {
  const { events, occurrences } = data.events;
  const titles = new Map(events.map((event) => [event.id, event.title]));
  return (
    <Section title={t.events}>
      {occurrences.length === 0 ? (
        <EmptyCard text={t.emptyEvents} />
      ) : (
        <Card>
          {occurrences.slice(0, EVENT_LIMIT).map((occurrence) => (
            <View
              key={`${occurrence.eventId} ${occurrence.startOn}`}
              style={{ paddingHorizontal: 16, paddingVertical: 12 }}
            >
              <Text weight="medium">{titles.get(occurrence.eventId)}</Text>
              <Text size="small" color="subtle">
                {formatDay(visibleDay(occurrence, data.date), data.date)}
                {" \u00b7 "}
                {formatTime(occurrence)}
              </Text>
            </View>
          ))}
        </Card>
      )}
      <More count={occurrences.length - EVENT_LIMIT} />
    </Section>
  );
}

export function Balances({ data }: SectionProps) {
  return (
    <Section title={t.balances}>
      {data.accounts.length === 0 ? (
        <EmptyCard text={messages.mobile.needAccount} />
      ) : (
        <Card>
          {data.accounts.map((account) => (
            <View
              key={account.id}
              style={{ paddingHorizontal: 16, paddingVertical: 12 }}
            >
              <Text size="small" color="subtle">
                {account.name}
              </Text>
              <Money
                amount={account.balance}
                currency={account.currency}
                size="large"
                weight="bold"
              />
            </View>
          ))}
        </Card>
      )}
    </Section>
  );
}

export function MonthTotals({ data }: SectionProps) {
  if (!data.hasAccounts) return null;
  const { currencies } = data.summary;
  return (
    <Section title={`${t.month} ${formatMonth(fromIsoDate(data.date))}`}>
      {currencies.length === 0 ? (
        <EmptyCard text={t.emptyMonth} />
      ) : (
        <Card>
          {currencies.map((summary) => (
            <View key={summary.currency} style={{ padding: 16, gap: 8 }}>
              {TOTALS.map(({ key, color }) => (
                <View
                  key={key}
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text color="subtle">{messages.overview[key]}</Text>
                  <Money
                    amount={summary[key]}
                    currency={summary.currency}
                    weight="bold"
                    color={color}
                  />
                </View>
              ))}
            </View>
          ))}
        </Card>
      )}
    </Section>
  );
}
