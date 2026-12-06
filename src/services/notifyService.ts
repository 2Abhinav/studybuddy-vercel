import type { UserProfile } from "../types/study";

export async function dispatchNotification(user: UserProfile, subject: string, body: string): Promise<{ sent?: boolean; message?: string }> {
  try {
    if (user.notifyDesktop && "Notification" in window && Notification.permission === "granted") {
      new Notification(subject, { body });
    }
    if (user.notifyEmail && user.email) {
      const r = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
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
