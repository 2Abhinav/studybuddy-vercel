import type { RoomState } from "../types/study";

export async function syncRoomRequest(payload: Record<string, unknown>): Promise<{ ok: boolean; room?: RoomState }> {
  try {
    const r = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const res = await r.json();
    if (r.ok && res.room) return { ok: true, room: res.room };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
