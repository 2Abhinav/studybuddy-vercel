import React, { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { signupStudent } from "../services/authService";
import { Button, Card, inputClass } from "../components/common/UI";

export const Signup: React.FC = () => {
  const { authUser, authLoading, dbPersistent, onStudentAuthenticated, toast } = useStudy();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  if (!authLoading && authUser) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("Full name must be at least 2 characters.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError("Please enter a valid email address.");
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      return setError("Password must be 8+ chars with uppercase, lowercase, and a number.");
    }
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!acceptedTerms) return setError("Please accept the terms and conditions to continue.");

    setSubmitting(true);
    try {
      const res = await signupStudent({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        acceptedTerms,
      });
      await onStudentAuthenticated(res.user);
      toast("Account created. Welcome to Astrivo!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <div className="flex items-center gap-3 mb-6 justify-center">
          <img
            src="/astrivo-logo.jpg"
            alt="Astrivo"
            className="w-9 h-9 rounded-[10px] object-cover border border-[var(--border)]"
          />
          <div>
            <div className="text-[18px] font-semibold tracking-tight leading-tight">Astrivo</div>
            <div className="text-[12px] text-[var(--text-secondary)]">Create Student Account</div>
          </div>
        </div>

        <Card interactive={false} className="p-6">
          <h1 className="text-[20px] font-semibold tracking-tight">Get started</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1 mb-5">
            Create your private academic workspace synced to SQLite storage
          </p>

          {!authLoading && !dbPersistent && (
            <div className="mb-4 rounded-[8px] border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-[12px] text-[#92400E]">
              Temporary preview storage active — connect <code>TURSO_DATABASE_URL</code> in Vercel for lifetime account persistence across restarts.
            </div>
          )}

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
              <label htmlFor="reg-name" className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Full Name
              </label>
              <input
                id="reg-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Abhinav Sharma"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="reg-pw" className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-pw"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ chars, uppercase, lowercase, number"
                  className={`${inputClass} !pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2 text-[var(--text-secondary)] cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="flex-1 h-1.5 rounded-full bg-[var(--muted-bg)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] transition-all"
                      style={{ width: `${Math.min(100, strength * 20)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {strength >= 4 ? "Strong" : strength >= 3 ? "Fair" : "Weak"}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reg-cpw" className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Confirm Password
              </label>
              <input
                id="reg-cpw"
                type={showPw ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={inputClass}
              />
            </div>

            <label className="flex items-start gap-2 text-[12px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                I accept the Astrivo workspace terms of use and understand my study records are stored privately under my account.
              </span>
            </label>

            <Button type="submit" variant="primary" disabled={submitting} className="w-full h-[38px] mt-1">
              {submitting ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-4 pt-3 border-t border-[var(--border)] text-center text-[12.5px] text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link to="/login" className="text-[var(--accent)] font-medium hover:underline">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
