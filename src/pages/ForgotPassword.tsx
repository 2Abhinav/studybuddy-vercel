import React, { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../services/authService";
import { Button, Card, inputClass } from "../components/common/UI";
import { AuthSplitShell } from "../components/auth/AuthSplitShell";

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [devToken, setDevToken] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevToken("");
    if (!email.trim()) return setError("Enter your registered email address.");
    setLoading(true);
    try {
      const res = await forgotPassword(email.trim());
      setMessage(res.message);
      if (res.devPreviewToken) setDevToken(res.devPreviewToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      eyebrow="Account Recovery"
      headline="Recover workspace access securely."
      tagline="Enter your registered student email to receive a time-limited token and reset your credentials safely."
    >
      <Card interactive={false} className="p-6 sm:p-7">
        <h1 className="font-editorial text-[30px] font-normal leading-tight">Reset your password</h1>
        <p className="text-[13px] text-[var(--text-secondary)] mt-1 mb-4">
          Enter your account email and we will generate a time-limited reset token.
        </p>

          {error && (
            <div className="mb-3 rounded-[8px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-2 text-[12.5px] text-[var(--danger)]">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-3 rounded-[8px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-[12.5px] text-[var(--accent-ink)]">
              <p>{message}</p>
              {devToken && (
                <div className="mt-2">
                  <div className="text-[11px] font-semibold">Local Dev Preview Token:</div>
                  <code className="text-[11px] break-all">{devToken}</code>
                  <div className="mt-1.5">
                    <Link to={`/reset-password?token=${encodeURIComponent(devToken)}`} className="underline font-medium">
                      Continue to Reset Password →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className={inputClass}
              />
            </div>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Instructions"}
            </Button>
          </form>

          <div className="mt-4 pt-3 border-t border-[var(--border)] flex justify-between text-[12.5px]">
            <Link to="/login" className="text-[var(--accent)] hover:underline">Back to Sign In</Link>
            <Link to="/reset-password" className="text-[var(--text-secondary)] hover:underline">Have a token?</Link>
          </div>
        </Card>
    </AuthSplitShell>
  );
};
