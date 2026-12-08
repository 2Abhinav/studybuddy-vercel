import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStudy } from "../context/StudyContext";
import { resetPassword } from "../services/authService";
import { Button, Card, inputClass } from "../components/common/UI";
import { AuthSplitShell } from "../components/auth/AuthSplitShell";

export const ResetPassword: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useStudy();

  const [token, setToken] = useState(() => params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!token.trim()) return setError("Reset token is required.");
    if (newPassword !== confirmPassword) return setError("Passwords do not match.");
    setLoading(true);
    try {
      await resetPassword({ token: token.trim(), newPassword, confirmPassword });
      toast("Password reset successful. Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      eyebrow="Password Reset"
      headline="Set a new password and jump back in."
      tagline="All existing sessions are refreshed once your new strong password is saved."
    >
      <Card interactive={false} className="p-6 sm:p-7">
        <h1 className="font-editorial text-[30px] font-normal leading-tight">Choose a new password</h1>
        <p className="text-[13px] text-[var(--text-secondary)] mt-1 mb-4">
          Must be 8+ characters with uppercase, lowercase, and a number.
        </p>

          {error && (
            <div className="mb-3 rounded-[8px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-2 text-[12.5px] text-[var(--danger)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Reset Token</label>
              <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste reset token" className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">New Password</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Confirm New Password</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} />
            </div>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? "Updating password..." : "Update Password"}
            </Button>
          </form>

          <div className="mt-4 pt-3 border-t border-[var(--border)] text-center text-[12.5px]">
            <Link to="/login" className="text-[var(--accent)] hover:underline">Back to Sign In</Link>
          </div>
        </Card>
    </AuthSplitShell>
  );
};
