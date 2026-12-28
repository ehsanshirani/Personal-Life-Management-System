// The web preview is only for development, and has no secure storage.
let stored: string | undefined;

export async function readStoredToken(): Promise<string | undefined> {
  return stored;
}

export async function storeToken(token: string | undefined): Promise<void> {
  stored = token;
}
