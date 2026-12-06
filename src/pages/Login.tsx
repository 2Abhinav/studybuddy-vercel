import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { loginStudent } from "../services/authService";
import { Button, Card, inputClass } from "../components/common/UI";

export const Login: React.FC = () => {
  const { authUser, authLoading, onStudentAuthenticated, toast } = useStudy();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!authLoading && authUser) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginStudent({ email: email.trim(), password, rememberMe });
      await onStudentAuthenticated(res.user);
      toast(`Welcome back, ${res.user.name}.`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[420px]">
        <div className="flex items-center gap-3 mb-6 justify-center">
          <img
            src="/astrivo-logo.jpg"
            alt="Astrivo"
            className="w-9 h-9 rounded-[10px] object-cover border border-[var(--border)]"
          />
          <div>
            <div className="text-[18px] font-semibold tracking-tight leading-tight">Astrivo</div>
            <div className="text-[12px] text-[var(--text-secondary)]">Student Study Workspace</div>
          </div>
        </div>

        <Card interactive={false} className="p-6">
          <h1 className="text-[20px] font-semibold tracking-tight">Sign in to your account</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1 mb-5">
            Access your personal notes, study planner, and focus history
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[8px] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] px-3 py-2 text-[12.5px] text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div>
              <label htmlFor="login-email" className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-2.5" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className={`${inputClass} !pl-9`}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-[12px] text-[var(--accent)] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-2.5" />
                <input
                  id="login-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClass} !pl-9 !pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-2 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Keep me signed in on this browser (14 days)
            </label>

            <Button type="submit" variant="primary" disabled={submitting} className="w-full h-[38px] mt-1">
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-col gap-2 text-center text-[12.5px] text-[var(--text-secondary)]">
            <div>
              New to Astrivo?{" "}
              <Link to="/signup" className="text-[var(--accent)] font-medium hover:underline">
                Create a student account
              </Link>
            </div>
            <div>
              <Link to="/admin/login" className="text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text)]">
                Administrator Portal →
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
