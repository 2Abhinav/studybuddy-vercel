import React, { useState } from "react";
import { useStudy } from "../context/StudyContext";
import { dispatchNotification } from "../services/notifyService";
import { APP_NAME } from "../utils/study";
import { Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const Profile: React.FC = () => {
  const { data, updateData, toast, setMemberName } = useStudy();
  const [name, setName] = useState(data.user.name || "");
  const [email, setEmail] = useState(data.user.email || "");
  const [notifyDesktop, setNotifyDesktop] = useState(data.user.notifyDesktop);
  const [notifyEmail, setNotifyEmail] = useState(data.user.notifyEmail);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast("Enter your name first.");
    updateData((prev) => ({
      ...prev,
      user: { name: name.trim(), email: email.trim(), notifyDesktop, notifyEmail },
    }));
    setMemberName(name.trim());
    if (notifyDesktop && "Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission().catch(() => {});
    }
    toast("Profile saved.");
  };

  const handleTestNotify = async () => {
    if ("Notification" in window && Notification.permission !== "granted") {
      await Notification.requestPermission().catch(() => {});
    }
    const res = await dispatchNotification(
      { name: name.trim() || "Scholar", email: email.trim(), notifyDesktop: true, notifyEmail: Boolean(email.trim()) },
      `${APP_NAME} Alert Test`,
      `Your ${APP_NAME} study alerts are configured.`
    );
    toast(res.sent ? `Test email sent to ${email}.` : res.message || "Notification test dispatched.");
  };

  return (
    <div>
      <PageHeader title="Profile & Notifications" subtitle="Personal identity and study reminder alerts" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Student Details</h2>
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Abhinav" className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="For session alerts (/api/notify)" className={inputClass} />
            </div>
            <label className="flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={notifyDesktop} onChange={(e) => setNotifyDesktop(e.target.checked)} className="accent-[var(--accent)]" />
              Enable Desktop Push Notifications
            </label>
            <label className="flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} className="accent-[var(--accent)]" />
              Enable Email Notifications
            </label>
            <div className="flex flex-wrap gap-2 mt-1">
              <Button type="submit" variant="primary">Save Profile</Button>
              <Button type="button" onClick={handleTestNotify}>Test Notification</Button>
              {(data.user.name || data.user.email) && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => {
                    setName("");
                    setEmail("");
                    updateData((prev) => ({
                      ...prev,
                      user: { name: "", email: "", notifyDesktop: true, notifyEmail: true },
                    }));
                    toast("Profile cleared.");
                  }}
                >
                  Clear Profile
                </Button>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-2">About Astrivo</h2>
          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed mb-4">
            Academic productivity workspace built for focused revision, intelligent note structuring, spaced repetition, and collaborative study blocks.
          </p>
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-3.5 text-[12.5px]">
            <div className="font-semibold mb-1">Engineering Credits</div>
            <div className="text-[var(--text-secondary)]">Main Lead Dev: Abhinav</div>
            <div className="text-[var(--text-secondary)]">Co-Devs: Mrityunjay, Aman, Agrima</div>
          </div>
        </Card>
      </div>
    </div>
  );
};
