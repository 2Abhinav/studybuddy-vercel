import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { compressDataUrl } from "../../services/aiService";
import type { TeamMemberOverride } from "../../types/study";
import { DEFAULT_TEAM } from "../../utils/study";
import {
  changeAdminPassword,
  createAdminAccount,
  createAdminBackup,
  fetchAdminAccounts,
  fetchAdminApplicationOverview,
  fetchAdminDatabaseOverview,
  fetchAdminNovaStatus,
  fetchAppSettings,
  fetchAuditLogs,
  fetchSecurityEvents,
  restoreAdminBackup,
  testAdminNovaConnection,
  updateAppSettings,
} from "../../services/authService";

export const AdminApplication: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"notes" | "tasks" | "sessions" | "rooms">("notes");

  useEffect(() => {
    fetchAdminApplicationOverview().then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="py-10 text-center text-[13px] text-[#6B7280]">Loading application records...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111827]">Application Management</h1>
          <p className="text-[13px] text-[#6B7280]">Platform-wide notes, tasks, focus sessions, and study rooms</p>
        </div>
        <div className="inline-flex rounded-[6px] border border-[#D1D5DB] bg-white p-0.5 text-[12.5px]">
          {(["notes", "tasks", "sessions", "rooms"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-[5px] capitalize cursor-pointer ${
                tab === t ? "bg-[#111827] text-white font-medium" : "text-[#4B5563]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-[8px] border border-[#E5E7EB] bg-white overflow-x-auto">
        {tab === "notes" && (
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Title</th><th className="py-2 px-3">Owner</th><th className="py-2 px-3">Length</th><th className="py-2 px-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(data.notes || []).map((n: any) => (
                <tr key={n.id}>
                  <td className="py-2 px-3 font-medium">{n.title}</td>
                  <td className="py-2 px-3 text-[#4B5563]">{n.owner_name} ({n.owner_email})</td>
                  <td className="py-2 px-3 font-mono-tabular">{n.chars} chars</td>
                  <td className="py-2 px-3 font-mono-tabular text-[12px]">{String(n.updated_at).slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "tasks" && (
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Task</th><th className="py-2 px-3">Subject</th><th className="py-2 px-3">Owner</th><th className="py-2 px-3">Due</th><th className="py-2 px-3">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(data.tasks || []).map((t: any) => (
                <tr key={t.id}>
                  <td className="py-2 px-3 font-medium">{t.title}</td>
                  <td className="py-2 px-3">{t.subject}</td>
                  <td className="py-2 px-3 text-[#4B5563]">{t.owner_name}</td>
                  <td className="py-2 px-3 font-mono-tabular">{t.due_date}</td>
                  <td className="py-2 px-3">{t.completed ? "Completed" : "Pending"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "sessions" && (
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Student</th><th className="py-2 px-3">Subject</th><th className="py-2 px-3">Duration</th><th className="py-2 px-3">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(data.sessions || []).map((s: any) => (
                <tr key={s.id}>
                  <td className="py-2 px-3 font-medium">{s.owner_name}</td>
                  <td className="py-2 px-3">{s.subject}</td>
                  <td className="py-2 px-3 font-mono-tabular">{s.duration}m</td>
                  <td className="py-2 px-3 font-mono-tabular text-[12px]">{String(s.completed_at).slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "rooms" && (
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Room ID</th><th className="py-2 px-3">Name</th><th className="py-2 px-3">Creator</th><th className="py-2 px-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(data.rooms || []).length ? (
                data.rooms.map((r: any) => (
                  <tr key={r.id}>
                    <td className="py-2 px-3 font-mono-tabular">{r.id}</td>
                    <td className="py-2 px-3 font-medium">{r.name}</td>
                    <td className="py-2 px-3">{r.creator_name || "—"}</td>
                    <td className="py-2 px-3 font-mono-tabular text-[12px]">{String(r.created_at).slice(0, 10)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={4} className="py-4 px-3 text-[#6B7280]">No persistent room records created yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export const AdminSecurity: React.FC = () => {
  const { adminUser, toast } = useStudy();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() => params.get("tab") || "audits");
  const [audits, setAudits] = useState<any[]>([]);
  const [security, setSecurity] = useState<{ attempts: any[]; securityAudits: any[] }>({ attempts: [], securityAudits: [] });
  const [accounts, setAccounts] = useState<any[]>([]);

  const [newAdmUser, setNewAdmUser] = useState("");
  const [newAdmName, setNewAdmName] = useState("");
  const [newAdmEmail, setNewAdmEmail] = useState("");
  const [newAdmPw, setNewAdmPw] = useState("");
  const [reauthPw, setReauthPw] = useState("");

  useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  const loadAll = async () => {
    try {
      const [a, s, ac] = await Promise.all([fetchAuditLogs(), fetchSecurityEvents(), fetchAdminAccounts()]);
      setAudits(a.logs || []);
      setSecurity(s);
      setAccounts(ac.accounts || []);
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAdminAccount({
        adminUsername: newAdmUser,
        name: newAdmName,
        email: newAdmEmail,
        password: newAdmPw,
        role: "ADMIN",
        reauthPassword: reauthPw,
      });
      toast("Administrator account created.");
      setNewAdmUser(""); setNewAdmName(""); setNewAdmEmail(""); setNewAdmPw(""); setReauthPw("");
      loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create admin.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111827]">Security & Audit Center</h1>
          <p className="text-[13px] text-[#6B7280]">Admin accounts, authentication attempts, and immutable audit trail</p>
        </div>
        <div className="inline-flex rounded-[6px] border border-[#D1D5DB] bg-white p-0.5 text-[12.5px]">
          {[["audits", "Audit Logs"], ["logins", "Login History"], ["events", "Security Events"], ["accounts", "Admin Accounts"]].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1 rounded-[5px] cursor-pointer ${tab === k ? "bg-[#111827] text-white font-medium" : "text-[#4B5563]"}`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === "audits" && (
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white overflow-x-auto">
          <table className="w-full text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Action</th><th className="py-2 px-3">Admin</th><th className="py-2 px-3">Target</th><th className="py-2 px-3">IP</th><th className="py-2 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {audits.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 px-3 font-medium text-[#111827]">{l.action}</td>
                  <td className="py-2 px-3">{l.admin_name || "System"}</td>
                  <td className="py-2 px-3 text-[#4B5563]">{l.target_type} {l.target_id || ""}</td>
                  <td className="py-2 px-3 font-mono-tabular text-[11.5px]">{l.ip_address}</td>
                  <td className="py-2 px-3 font-mono-tabular text-[11.5px]">{String(l.created_at).replace("T", " ").slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "logins" && (
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white overflow-x-auto">
          <table className="w-full text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Outcome</th><th className="py-2 px-3">Portal</th><th className="py-2 px-3">Identifier Hash</th><th className="py-2 px-3">IP</th><th className="py-2 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {security.attempts.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 px-3">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${a.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {a.success ? "Success" : "Failed"}
                    </span>
                  </td>
                  <td className="py-2 px-3 uppercase text-[11.5px]">{a.portal}</td>
                  <td className="py-2 px-3 font-mono-tabular text-[11.5px] text-[#6B7280]">{String(a.identifier_hash).slice(0, 16)}...</td>
                  <td className="py-2 px-3 font-mono-tabular text-[11.5px]">{a.ip_address}</td>
                  <td className="py-2 px-3 font-mono-tabular text-[11.5px]">{String(a.created_at).replace("T", " ").slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "events" && (
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4 space-y-2">
          <h2 className="text-[14px] font-semibold">High-Priority Security Events</h2>
          {security.securityAudits.length ? (
            security.securityAudits.map((e) => (
              <div key={e.id} className="py-2 border-b border-[#E5E7EB] last:border-b-0 flex justify-between text-[12.5px]">
                <span><strong>{e.action}</strong> · {e.target_id || ""} ({e.ip_address})</span>
                <span className="font-mono-tabular text-[#6B7280]">{String(e.created_at).replace("T", " ").slice(0, 19)}</span>
              </div>
            ))
          ) : (
            <div className="text-[13px] text-[#6B7280]">No security alerts triggered.</div>
          )}
        </div>
      )}

      {tab === "accounts" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
            <h2 className="text-[14px] font-semibold mb-3">Authorized Administrators</h2>
            {accounts.map((a) => (
              <div key={a.id} className="py-2.5 border-b border-[#E5E7EB] last:border-b-0 flex justify-between text-[13px]">
                <div>
                  <div className="font-medium">{a.name} (@{a.admin_username})</div>
                  <div className="text-[12px] text-[#6B7280]">{a.email}</div>
                </div>
                <span className="px-2 py-0.5 h-fit rounded bg-[#F3F4F6] text-[11px] font-semibold">{a.role}</span>
              </div>
            ))}
          </div>

          {adminUser?.role === "SUPER_ADMIN" && (
            <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
              <h2 className="text-[14px] font-semibold mb-3">Provision New Administrator (SUPER_ADMIN)</h2>
              <form onSubmit={handleCreateAdmin} className="space-y-2.5">
                <input value={newAdmUser} onChange={(e) => setNewAdmUser(e.target.value)} placeholder="Admin username" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
                <input value={newAdmName} onChange={(e) => setNewAdmName(e.target.value)} placeholder="Full name" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
                <input type="email" value={newAdmEmail} onChange={(e) => setNewAdmEmail(e.target.value)} placeholder="Admin email" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
                <input type="password" value={newAdmPw} onChange={(e) => setNewAdmPw(e.target.value)} placeholder="Initial strong password" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
                <input type="password" required value={reauthPw} onChange={(e) => setReauthPw(e.target.value)} placeholder="Your SUPER_ADMIN password (re-auth)" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
                <button type="submit" className="px-4 h-[34px] rounded-[6px] bg-[#111827] text-white text-[13px] font-medium cursor-pointer">
                  Create Admin Account
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const AdminDatabase: React.FC = () => {
  const { toast } = useStudy();
  const [info, setInfo] = useState<any>(null);
  const [reauthPw, setReauthPw] = useState("");
  const [restoreId, setRestoreId] = useState<string | null>(null);

  const load = () => fetchAdminDatabaseOverview().then(setInfo).catch(() => {});
  useEffect(() => { load(); }, []);

  if (!info) return <div className="py-10 text-center text-[13px] text-[#6B7280]">Loading database overview...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111827]">Database & Backups</h1>
          <p className="text-[13px] text-[#6B7280]">
            Mode: <strong className="text-[#111827]">{info.dbInfo?.mode}</strong> — {info.dbInfo?.note}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/database/export?format=json&target=full"
            className="inline-flex items-center gap-1.5 h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] font-medium hover:bg-[#F9FAFB]"
          >
            <Download className="w-4 h-4" /> Export Full JSON
          </a>
          <button
            type="button"
            onClick={async () => {
              const res = await createAdminBackup();
              toast(`Backup snapshot ${res.backupId} saved.`);
              load();
            }}
            className="h-[34px] px-3.5 rounded-[6px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium cursor-pointer"
          >
            Create Backup Snapshot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(info.counts || {}).map(([tbl, cnt]) => (
          <div key={tbl} className="rounded-[8px] border border-[#E5E7EB] bg-white p-3.5">
            <div className="font-mono-tabular text-[11.5px] text-[#6B7280]">{tbl}</div>
            <div className="font-mono-tabular text-[20px] font-semibold text-[#111827] mt-0.5">{String(cnt)}</div>
          </div>
        ))}
      </div>

      <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
        <h2 className="text-[14px] font-semibold mb-3">Snapshot Backup History</h2>
        {(info.backups || []).length ? (
          info.backups.map((b: any) => (
            <div key={b.id} className="py-2.5 border-b border-[#E5E7EB] last:border-b-0 flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <div>
                <div className="font-mono-tabular font-medium">{b.id}</div>
                <div className="text-[12px] text-[#6B7280]">
                  By {b.created_by_name || "Admin"} · {String(b.created_at).replace("T", " ").slice(0, 19)} · {b.summary_json}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRestoreId(b.id)}
                className="px-2.5 py-1 rounded border border-[#D1D5DB] text-[12px] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Restore Snapshot
              </button>
            </div>
          ))
        ) : (
          <div className="text-[13px] text-[#6B7280]">No backup snapshots created yet.</div>
        )}
      </div>

      {restoreId && (
        <div className="fixed inset-0 z-80 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-[10px] border border-[#E5E7EB] bg-white p-5">
            <h3 className="text-[15px] font-semibold">Confirm Backup Restore</h3>
            <p className="text-[12.5px] text-[#6B7280] mt-1 mb-3">
              Restoring <code>{restoreId}</code> will overwrite current notes, tasks, and focus sessions tables. Enter your admin password to proceed.
            </p>
            <input
              type="password"
              value={reauthPw}
              onChange={(e) => setReauthPw(e.target.value)}
              placeholder="Admin password"
              className="w-full h-[36px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px] mb-3"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setRestoreId(null); setReauthPw(""); }} className="px-3 h-[34px] rounded border border-[#D1D5DB] text-[13px] cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await restoreAdminBackup(restoreId, reauthPw);
                    toast("Backup restored.");
                    setRestoreId(null);
                    setReauthPw("");
                    load();
                  } catch (err) {
                    toast(err instanceof Error ? err.message : "Restore failed.");
                  }
                }}
                className="px-3.5 h-[34px] rounded bg-red-600 text-white text-[13px] font-medium cursor-pointer"
              >
                Confirm Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminSettings: React.FC = () => {
  const { adminUser, setTeamProfiles, toast } = useStudy();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [novaDiag, setNovaDiag] = useState<any>(null);
  const [testingNova, setTestingNova] = useState(false);
  const [novaTestResult, setNovaTestResult] = useState<any>(null);
  const [teamDraft, setTeamDraft] = useState<Record<string, TeamMemberOverride>>({});
  const [savingTeam, setSavingTeam] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  useEffect(() => {
    fetchAdminNovaStatus().then(setNovaDiag).catch(() => {});
    fetchAppSettings()
      .then((r) => {
        const next = r.settings || {};
        setSettings(next);
        try {
          const parsed = next.team_profiles ? JSON.parse(next.team_profiles) : {};
          if (parsed && typeof parsed === "object") setTeamDraft(parsed);
        } catch {
          setTeamDraft({});
        }
      })
      .catch(() => {});
  }, []);

  const updateMemberField = (
    memberId: string,
    patch: Partial<TeamMemberOverride> | { socialKey: "github" | "instagram" | "linkedin" | "facebook"; value: string }
  ) => {
    setTeamDraft((prev) => {
      const current = prev[memberId] || {};
      if ("socialKey" in patch) {
        return {
          ...prev,
          [memberId]: {
            ...current,
            socials: {
              ...(current.socials || {}),
              [patch.socialKey]: patch.value,
            },
          },
        };
      }
      return {
        ...prev,
        [memberId]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const handleMemberPhotoUpload = (memberId: string, file?: File) => {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      compressDataUrl(String(rd.result || ""), 480).then((compressed) => {
        updateMemberField(memberId, { photo: compressed });
        toast("Photo compressed — click Save Developer Profiles to publish.");
      });
    };
    rd.readAsDataURL(file);
  };

  const handleSaveTeam = async () => {
    setSavingTeam(true);
    try {
      const nextSettings = {
        ...settings,
        team_profiles: JSON.stringify(teamDraft),
      };
      await updateAppSettings(nextSettings);
      setSettings(nextSettings);
      setTeamProfiles(teamDraft);
      toast("Developer profiles saved to backend database.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save developer profiles.");
    } finally {
      setSavingTeam(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold text-[#111827]">System Settings & Admin Profile</h1>
        <p className="text-[13px] text-[#6B7280]">Global registration policy and administrator credentials</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4 space-y-3">
          <h2 className="text-[14px] font-semibold">Application Policies</h2>
          <label className="flex items-center justify-between py-2 border-b border-[#E5E7EB] text-[13px] cursor-pointer">
            <span>Allow New Student Registrations</span>
            <input
              type="checkbox"
              checked={settings.allow_student_signup !== "false"}
              onChange={(e) => setSettings((s) => ({ ...s, allow_student_signup: e.target.checked ? "true" : "false" }))}
            />
          </label>
          <label className="flex items-center justify-between py-2 border-b border-[#E5E7EB] text-[13px] cursor-pointer">
            <span>Maintenance Mode Banner</span>
            <input
              type="checkbox"
              checked={settings.maintenance_mode === "true"}
              onChange={(e) => setSettings((s) => ({ ...s, maintenance_mode: e.target.checked ? "true" : "false" }))}
            />
          </label>
          <div>
            <label className="block text-[12px] text-[#6B7280] mb-1">Site Announcement</label>
            <input
              value={settings.site_announcement || ""}
              onChange={(e) => setSettings((s) => ({ ...s, site_announcement: e.target.value }))}
              className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              await updateAppSettings(settings);
              toast("Platform settings updated.");
            }}
            className="h-[34px] px-4 rounded-[6px] bg-[#111827] text-white text-[13px] font-medium cursor-pointer"
          >
            Save Policy Settings
          </button>
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-[14px] font-semibold mb-1">Admin Profile & Password</h2>
          <p className="text-[12px] text-[#6B7280] mb-3">
            Signed in as <strong>{adminUser?.name}</strong> (@{adminUser?.adminUsername}) · {adminUser?.role}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await changeAdminPassword({ currentPassword: curPw, newPassword: newPw, confirmPassword: confirmPw });
                setCurPw(""); setNewPw(""); setConfirmPw("");
                toast("Administrator password updated.");
              } catch (err) {
                toast(err instanceof Error ? err.message : "Password change failed.");
              }
            }}
            className="space-y-2.5"
          >
            <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current password" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
            <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New strong password" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
            <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Confirm new password" className="w-full h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px]" />
            <button type="submit" className="h-[34px] px-4 rounded-[6px] bg-[#2563EB] text-white text-[13px] font-medium cursor-pointer">
              Update Admin Password
            </button>
          </form>
        </div>
      </div>

      {/* Admin-Only NOVA AI Provider Status & Diagnostics */}
      <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              NOVA AI Provider Configuration &amp; Health (Admin Only)
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              Visible exclusively to administrators. Students never see API keys or backend configuration details.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                novaDiag?.diagnostics?.configured
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {novaDiag?.diagnostics?.configured ? "Provider Keys Detected" : "Setup Required"}
            </span>
            <button
              type="button"
              disabled={testingNova}
              onClick={async () => {
                setTestingNova(true);
                setNovaTestResult(null);
                try {
                  const res = await testAdminNovaConnection();
                  setNovaTestResult(res);
                  toast(`NOVA OK via ${res.provider} (${res.model}) in ${res.latencyMs}ms.`);
                  fetchAdminNovaStatus().then(setNovaDiag).catch(() => {});
                } catch (err: any) {
                  setNovaTestResult({ ok: false, error: err?.message || "Connection test failed." });
                  toast(err?.message || "NOVA test failed.");
                  fetchAdminNovaStatus().then(setNovaDiag).catch(() => {});
                } finally {
                  setTestingNova(false);
                }
              }}
              className="h-[32px] px-3 rounded-[6px] bg-[#111827] text-white text-[12px] font-medium cursor-pointer disabled:opacity-50"
            >
              {testingNova ? "Testing AI..." : "Test Live AI Connection"}
            </button>
          </div>
        </div>

        {novaTestResult && (
          <div
            className={`rounded-[6px] border px-3 py-2 text-[12.5px] ${
              novaTestResult.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {novaTestResult.ok
              ? `Live response succeeded via ${novaTestResult.provider} (${novaTestResult.model}) in ${novaTestResult.latencyMs}ms: "${novaTestResult.preview}"`
              : `Connection test failed: ${novaTestResult.error}`}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-[#374151]">Server Env Providers</div>
            <div className="rounded-[6px] border border-[#E5E7EB] divide-y divide-[#E5E7EB] text-[12.5px]">
              {(novaDiag?.diagnostics?.providers || []).map((p: any) => (
                <div key={p.id} className="px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono-tabular font-semibold uppercase text-[11.5px]">{p.id}</span>
                    {p.isPrimary && <span className="ml-1.5 text-[10.5px] text-blue-600 font-medium">(Primary)</span>}
                    {p.isFallback && <span className="ml-1.5 text-[10.5px] text-purple-600 font-medium">(Fallback)</span>}
                    <div className="text-[11px] text-[#6B7280] font-mono-tabular">{p.model}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      p.configured ? "bg-emerald-50 text-emerald-700" : "bg-[#F3F4F6] text-[#6B7280]"
                    }`}
                  >
                    {p.configured ? "Configured" : "Not set"}
                  </span>
                </div>
              ))}
            </div>

            {!novaDiag?.diagnostics?.configured && novaDiag?.setup && (
              <div className="rounded-[6px] border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 space-y-1">
                <div className="font-semibold">Backend Environment Variable Setup:</div>
                <ol className="list-decimal pl-4 space-y-0.5">
                  {(novaDiag.setup.steps || []).map((step: string, i: number) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#374151]">Recent NOVA Logs (Last 24h)</span>
              <span className="text-[11px] font-mono-tabular text-[#6B7280]">
                OK: {novaDiag?.last24h?.succeeded ?? 0} · Err: {novaDiag?.last24h?.failed ?? 0}
              </span>
            </div>
            <div className="rounded-[6px] border border-[#E5E7EB] max-h-[210px] overflow-y-auto divide-y divide-[#E5E7EB] text-[11.5px]">
              {(novaDiag?.recentLogs || []).length ? (
                novaDiag.recentLogs.map((l: any) => (
                  <div key={l.id} className="px-3 py-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold mr-1.5 ${
                          l.status === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {l.status}
                      </span>
                      <span className="font-mono-tabular">{l.provider || "none"}</span>
                      {l.model ? <span className="text-[#6B7280]"> · {l.model}</span> : null}
                      {l.error_code ? <span className="text-red-600 ml-1">({l.error_code})</span> : null}
                    </div>
                    <span className="font-mono-tabular text-[#6B7280] shrink-0">{l.latency_ms}ms</span>
                  </div>
                ))
              ) : (
                <div className="p-3 text-[#6B7280]">No NOVA telemetry logged yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backend-only About the Developers configuration */}
      <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Developer Team Profiles (Public Dashboard — Backend Only)
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              Visitors and students see read-only cards on the dashboard. Only administrators can edit photos, bios, and social URLs here.
            </p>
          </div>
          <button
            type="button"
            disabled={savingTeam}
            onClick={handleSaveTeam}
            className="h-[34px] px-4 rounded-[6px] bg-[#111827] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
          >
            {savingTeam ? "Saving..." : "Save Developer Profiles"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {DEFAULT_TEAM.map((base) => {
            const ov = teamDraft[base.id] || {};
            const photo = ov.photo ?? base.photo;
            const about = ov.about ?? base.about;
            const socials = { ...base.socials, ...(ov.socials || {}) };
            return (
              <div key={base.id} className="rounded-[8px] border border-[#E5E7EB] p-3.5 space-y-2.5 bg-[#FAFAFA]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#111827]">{base.name}</div>
                    <div className="text-[11.5px] text-[#6B7280]">{base.role}</div>
                  </div>
                  <label className="inline-flex items-center justify-center h-[30px] px-2.5 rounded-[6px] border border-[#D1D5DB] bg-white text-[12px] font-medium hover:bg-[#F3F4F6] cursor-pointer">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleMemberPhotoUpload(base.id, e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-[11.5px] text-[#6B7280] mb-1">Photo URL</label>
                  <input
                    value={photo}
                    onChange={(e) => updateMemberField(base.id, { photo: e.target.value })}
                    placeholder={`/images/${base.id}.jpg or https://...`}
                    className="w-full h-[32px] px-2.5 rounded-[6px] border border-[#D1D5DB] bg-white text-[12.5px]"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] text-[#6B7280] mb-1">About Me</label>
                  <textarea
                    rows={2}
                    value={about}
                    onChange={(e) => updateMemberField(base.id, { about: e.target.value })}
                    className="w-full p-2 rounded-[6px] border border-[#D1D5DB] bg-white text-[12.5px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#6B7280] mb-0.5">GitHub URL</label>
                    <input
                      value={socials.github}
                      onChange={(e) => updateMemberField(base.id, { socialKey: "github", value: e.target.value })}
                      placeholder="https://github.com/..."
                      className="w-full h-[30px] px-2 rounded-[6px] border border-[#D1D5DB] bg-white text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6B7280] mb-0.5">Instagram URL</label>
                    <input
                      value={socials.instagram}
                      onChange={(e) => updateMemberField(base.id, { socialKey: "instagram", value: e.target.value })}
                      placeholder="https://instagram.com/..."
                      className="w-full h-[30px] px-2 rounded-[6px] border border-[#D1D5DB] bg-white text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6B7280] mb-0.5">LinkedIn URL</label>
                    <input
                      value={socials.linkedin}
                      onChange={(e) => updateMemberField(base.id, { socialKey: "linkedin", value: e.target.value })}
                      placeholder="https://linkedin.com/in/..."
                      className="w-full h-[30px] px-2 rounded-[6px] border border-[#D1D5DB] bg-white text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6B7280] mb-0.5">Facebook URL</label>
                    <input
                      value={socials.facebook}
                      onChange={(e) => updateMemberField(base.id, { socialKey: "facebook", value: e.target.value })}
                      placeholder="https://facebook.com/..."
                      className="w-full h-[30px] px-2 rounded-[6px] border border-[#D1D5DB] bg-white text-[12px]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
