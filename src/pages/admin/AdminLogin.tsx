import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { changeAdminPassword, loginAdmin } from "../../services/authService";

export const AdminLogin: React.FC = () => {
  const { adminUser, adminLoading, setAdminUser, refreshAdminSession, toast } = useStudy();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Initial password change enforcement when mustChangePassword=true
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  if (!adminLoading && adminUser && !adminUser.mustChangePassword) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      return setError("Admin username and password are required.");
    }
    setLoading(true);
    try {
      const res = await loginAdmin({ username: username.trim(), password });
      setAdminUser(res.admin);
      if (!res.admin.mustChangePassword) {
        toast("Administrator session authenticated.");
        navigate("/admin", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForceChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPw !== confirmPw) return setError("Passwords do not match.");
    setLoading(true);
    try {
      await changeAdminPassword({
        currentPassword: password,
        newPassword: newPw,
        confirmPassword: confirmPw,
      });
      await refreshAdminSession();
      toast("Initial administrator password updated.");
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1114] text-[#F1F3F5] flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] rounded-[10px] border border-[#272B30] bg-[#16191D] p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-[#272B30]">
          <div className="w-9 h-9 rounded-[8px] bg-[#232830] border border-[#343A44] flex items-center justify-center text-[#93C5FD]">
            {adminUser?.mustChangePassword ? <KeyRound className="w-4.5 h-4.5" /> : <ShieldAlert className="w-4.5 h-4.5" />}
          </div>
          <div>
            <div className="font-editorial text-[22px] leading-none text-white">Astrivo Admin Console</div>
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#8BC4A2] mt-1">
              Restricted Role-Based Operations
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-[8px] border border-[#7F1D1D] bg-[#2D1417] px-3 py-2 text-[12.5px] text-[#FCA5A5]"
          >
            {error}
          </div>
        )}

        {adminUser?.mustChangePassword ? (
          <form onSubmit={handleForceChange} className="flex flex-col gap-3.5">
            <div className="text-[13px] text-[#D1D5DB]">
              Security policy requires changing your bootstrap administrator password before accessing the dashboard.
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#9CA3AF] mb-1">New Strong Password</label>
              <input
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="8+ chars, uppercase, lowercase, number"
                className="w-full h-[38px] rounded-[8px] border border-[#2E333B] bg-[#0F1114] px-3 text-[13.5px] text-white outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#9CA3AF] mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="w-full h-[38px] rounded-[8px] border border-[#2E333B] bg-[#0F1114] px-3 text-[13.5px] text-white outline-none focus:border-[#3B82F6]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-[38px] rounded-[8px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {loading ? "Updating..." : "Set Permanent Password & Continue"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="flex flex-col gap-3.5">
            <div>
              <label htmlFor="adm-user" className="block text-[12px] font-medium text-[#9CA3AF] mb-1">
                Admin Email or Username
              </label>
              <input
                id="adm-user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username or email"
                autoComplete="username"
                className="w-full h-[38px] rounded-[8px] border border-[#2E333B] bg-[#0F1114] px-3 text-[13.5px] text-white outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label htmlFor="adm-pw" className="block text-[12px] font-medium text-[#9CA3AF] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="adm-pw"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full h-[38px] rounded-[8px] border border-[#2E333B] bg-[#0F1114] px-3 pr-9 text-[13.5px] text-white outline-none focus:border-[#3B82F6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2.5 text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-[38px] mt-1 rounded-[8px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {loading ? "Verifying Credentials..." : "Sign In to Admin Portal"}
            </button>
          </form>
        )}

        <div className="mt-5 pt-3.5 border-t border-[#272B30] flex justify-between items-center text-[11.5px] text-[#6B7280]">
          <span>Protected by HTTP-only & CSRF sessions</span>
          <a href="/login" className="text-[#9CA3AF] hover:text-white">
            Student Login
          </a>
        </div>
      </div>
    </div>
  );
};
