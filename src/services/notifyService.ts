import type { UserProfile } from "../types/study";

function readCsrfCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)astrivo_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export async function dispatchNotification(user: UserProfile, subject: string, body: string): Promise<{ sent?: boolean; message?: string }> {
  try {
    if (user.notifyDesktop && "Notification" in window && Notification.permission === "granted") {
      new Notification(subject, { body });
    }
    if (user.notifyEmail && user.email) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const csrf = readCsrfCookie();
      if (csrf) headers["X-CSRF-Token"] = csrf;
      const r = await fetch("/api/notify", {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({
          name: user.name || "Scholar",
          subject,
          message: body,
        }),
      });
      return await r.json();
    }
    return {};
  } catch {
    return {};
  }
}
