import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { updateStudentAccount } from "../services/authService";
import { dispatchNotification } from "../services/notifyService";
import { APP_NAME } from "../utils/study";
import { Badge, Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const Profile: React.FC = () => {
  const {
    data,
    updateData,
    toast,
    setMemberName,
    authUser,
    setAuthUser,
    signOutStudent,
  } = useStudy();
  const navigate = useNavigate();

  const [name, setName] = useState(authUser?.name || data.user.name || "");
  const [email, setEmail] = useState(authUser?.email || data.user.email || "");
  const [notifyDesktop, setNotifyDesktop] = useState(data.user.notifyDesktop);
  const [notifyEmail, setNotifyEmail] = useState(data.user.notifyEmail);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast("Enter a valid name (2+ characters).");
    setSaving(true);
    try {
      if (authUser) {
        const res = await updateStudentAccount({
          name: name.trim(),
          ...(newPassword ? { currentPassword, newPassword } : {}),
        });
        setAuthUser(res.user);
        setCurrentPassword("");
        setNewPassword("");
      }
      updateData((prev) => ({
        ...prev,
        user: { name: name.trim(), email: email.trim(), notifyDesktop, notifyEmail },
      }));
      setMemberName(name.trim());
      if (notifyDesktop && "Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission().catch(() => {});
      }
      toast("Profile updated.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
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
      <PageHeader
        title="Profile & Account Security"
        subtitle="Manage your student identity, password, and study reminder alerts"
        actions={
          authUser && (
            <Button
              variant="danger"
              onClick={async () => {
                await signOutStudent();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14.5px] font-semibold">Student Details</h2>
            {authUser && (
              <Badge tone="accent">
                <ShieldCheck className="w-3.5 h-3.5" /> {authUser.role}
              </Badge>
            )}
          </div>
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                disabled={Boolean(authUser)}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputClass} ${authUser ? "opacity-75" : ""}`}
              />
            </div>

            {authUser && (
              <div className="pt-2 mt-1 border-t border-[var(--border)] flex flex-col gap-2.5">
                <div className="text-[12px] font-semibold text-[var(--text-secondary)]">Change Password (Optional)</div>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className={inputClass}
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (8+ chars, upper/lower/number)"
                  className={inputClass}
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-[13px] cursor-pointer mt-1">
              <input type="checkbox" checked={notifyDesktop} onChange={(e) => setNotifyDesktop(e.target.checked)} className="accent-[var(--accent)]" />
              Enable Desktop Push Notifications
            </label>
            <label className="flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} className="accent-[var(--accent)]" />
              Enable Email Notifications
            </label>

            <div className="flex flex-wrap gap-2 mt-1">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save Profile"}
              </Button>
              <Button type="button" onClick={handleTestNotify}>Test Notification</Button>
            </div>
          </form>
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-2">Session & Account Metadata</h2>
          {authUser ? (
            <div className="space-y-2 text-[13px] mb-4">
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">User ID</span>
                <span className="font-mono-tabular text-[12px]">{authUser.id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Account Status</span>
                <Badge tone="accent">{authUser.status}</Badge>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Registered</span>
                <span className="font-mono-tabular text-[12px]">{authUser.createdAt?.slice(0, 10) || "—"}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[var(--text-secondary)]">Last Login</span>
                <span className="font-mono-tabular text-[12px]">{authUser.lastLoginAt?.replace("T", " ").slice(0, 16) || "Active session"}</span>
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)] mb-4">Sign in to view account metadata.</p>
          )}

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
