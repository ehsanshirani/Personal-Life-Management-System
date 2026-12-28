import * as SecureStore from "expo-secure-store";

const KEY = "plms.session";
const options: SecureStore.SecureStoreOptions = {
  // Keeps the token out of backups that move to another phone.
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function readStoredToken(): Promise<string | undefined> {
  try {
    return (await SecureStore.getItemAsync(KEY, options)) ?? undefined;
  } catch {
    // Unreadable, for example after the phone was reset. Signing in replaces it.
    return undefined;
  }
}

export async function storeToken(token: string | undefined): Promise<void> {
  if (token) await SecureStore.setItemAsync(KEY, token, options);
  else await SecureStore.deleteItemAsync(KEY, options);
}
