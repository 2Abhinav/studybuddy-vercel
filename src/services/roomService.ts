import type { RoomState } from "../types/study";

function readCsrfCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)astrivo_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export async function syncRoomRequest(payload: Record<string, unknown>): Promise<{ ok: boolean; room?: RoomState }> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const csrf = readCsrfCookie();
    if (csrf) headers["X-CSRF-Token"] = csrf;
    const r = await fetch("/api/room", {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify(payload),
    });
    const res = await r.json();
    if (r.ok && res.room) return { ok: true, room: res.room };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
