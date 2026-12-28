import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import type { Note } from "@plms/shared/notes/types";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import type { Api } from "@/api/client";
import { loadPages, PAGE_SIZE } from "@/api/load-pages";
import { useLoad } from "@/api/use-load";
import { useMutation } from "@/api/use-mutation";
import { NoteRow } from "@/notes/note-row";
import { Button } from "@/ui/button";
import { Card, EmptyCard, ErrorText } from "@/ui/card";
import { TextField } from "@/ui/fields";
import { LoadState, Screen } from "@/ui/screen";
import { Text } from "@/ui/text";

const t = messages.notes;
const TYPING_PAUSE = 300;

export default function NotesScreen() {
  const [text, setText] = useState("");
  const [{ search, limit }, setQuery] = useState({
    search: "",
    limit: PAGE_SIZE,
  });
  const load = useCallback(
    async (api: Api) => ({
      search,
      ...(await loadPages<Note>(api, "/notes", { search }, limit)),
    }),
    [search, limit],
  );
  const { data, failed, reload } = useLoad(load);
  const { mutate, pending, error } = useMutation();

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = text.trim();
      setQuery((current) =>
        next === current.search ? current : { search: next, limit: PAGE_SIZE },
      );
    }, TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  async function pin(note: Note, pinned: boolean) {
    const change = {
      method: "PATCH",
      path: `/notes/${note.id}`,
      body: { pinned },
    } as const;
    if (await mutate(change)) await reload();
  }

  return (
    <Screen hasTabBar title={t.title} onRefresh={reload}>
      <View style={{ gap: 16 }}>
        <Button
          variant="primary"
          label={t.new}
          onPress={() => router.push("/new-note")}
        />
        <TextField
          label={t.search}
          inputMode="search"
          value={text}
          onChangeText={setText}
          maxLength={200}
        />
      </View>
      <LoadState
        failed={failed}
        hasData={data !== undefined}
        onRetry={reload}
      />
      {data && (
        <View style={{ gap: 10 }}>
          <Text size="small" color="subtle" accessibilityLiveRegion="polite">
            {toPersianDigits(data.total)} {t.count}
          </Text>
          <ErrorText>{error}</ErrorText>
          {data.items.length === 0 ? (
            <EmptyCard text={data.search ? t.noResults : t.empty} />
          ) : (
            <Card>
              {data.items.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  disabled={pending}
                  onPin={(pinned) => pin(note, pinned)}
                />
              ))}
            </Card>
          )}
          {data.items.length < data.total && (
            <Button
              label={messages.mobile.showMore}
              onPress={() => setQuery({ search, limit: limit + PAGE_SIZE })}
            />
          )}
        </View>
      )}
    </Screen>
  );
}
