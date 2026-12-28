import messages from "@plms/shared/messages";
import { useState } from "react";
import { View } from "react-native";
import { describeError } from "@/api/use-mutation";
import { useSession } from "@/session/session";
import { Button } from "@/ui/button";
import { ErrorText } from "@/ui/card";
import { TextField } from "@/ui/fields";
import { Screen } from "@/ui/screen";
import { Text } from "@/ui/text";

const t = messages.auth;

export default function SignInScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const required = (value: string) =>
    submitted && !value.trim() ? messages.errors.required : undefined;

  async function submit() {
    setSubmitted(true);
    if (!email.trim() || !password || pending) return;
    setPending(true);
    setError(undefined);
    try {
      // The root layout then replaces this screen.
      await signIn(email, password);
    } catch (error) {
      setError(describeError(error, { unauthorized: t.wrong }));
      setPending(false);
    }
  }

  return (
    <Screen title={t.title}>
      <Text color="subtle">{messages.app.name}</Text>
      <View style={{ gap: 20 }}>
        <TextField
          label={t.email}
          isLtr
          value={email}
          onChangeText={setEmail}
          error={required(email)}
          inputMode="email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          maxLength={254}
        />
        <TextField
          label={t.password}
          isLtr
          value={password}
          onChangeText={setPassword}
          error={required(password)}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          maxLength={200}
          onSubmitEditing={submit}
        />
        <ErrorText>{error}</ErrorText>
        <Button
          variant="primary"
          label={pending ? t.signingIn : t.signIn}
          pending={pending}
          onPress={submit}
        />
      </View>
    </Screen>
  );
}
