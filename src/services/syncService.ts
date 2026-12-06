import type { StudyData, StudyTask } from "../types/study";
import { PROFILE_KEY, STORAGE_KEY, ensureDefaults } from "../utils/study";

export function loadLocalData(): StudyData {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return ensureDefaults(raw);
  } catch {
    return ensureDefaults({});
  }
}

export function saveLocalData(data: StudyData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getStoredSyncId(): string {
  return localStorage.getItem(PROFILE_KEY) || "";
}

export function setStoredSyncId(id: string): void {
  localStorage.setItem(PROFILE_KEY, id);
}

export async function pushCloudData(userId: string, data: StudyData): Promise<{ cloud: boolean }> {
  if (!userId) return { cloud: false };
  try {
    const r = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, data }),
    });
    return await r.json();
  } catch {
    return { cloud: false };
  }
}

export async function pullCloudData(userId: string): Promise<{ cloud: boolean; data?: StudyData }> {
  const r = await fetch(`/api/sync?userId=${encodeURIComponent(userId)}`);
  const res = await r.json();
  if (!res.cloud) return { cloud: false };
  return { cloud: true, data: res.data ? ensureDefaults(res.data) : undefined };
}

export function downloadJsonBackup(data: StudyData): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "study_data.json";
  a.click();
}

export function downloadIcsCalendar(tasks: StudyTask[]): void {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Astrivo//EN"];
  for (const t of tasks) {
    const d = t.due.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${t.id}@astrivo`, `DTSTART:${d}T180000`, `DTEND:${d}T190000`, `SUMMARY:[${t.subject}] ${t.title}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  a.download = "astrivo_roadmap.ics";
  a.click();
}
