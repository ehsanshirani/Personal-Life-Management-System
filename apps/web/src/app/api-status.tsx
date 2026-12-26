import { connection } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

async function isApiHealthy(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function ApiStatus() {
  await connection();
  const healthy = await isApiHealthy();

  return <p role="status">API: {healthy ? "connected" : "unavailable"}</p>;
}
