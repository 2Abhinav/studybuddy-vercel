import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Search, Shield, Trash2 } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import {
  deleteAdminUser,
  fetchAdminUserDetail,
  fetchAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "../../services/authService";

export const AdminUsers: React.FC = () => {
  const { adminUser, toast } = useStudy();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(() => params.get("status") || "");
  const [roleFilter, setRoleFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Reauthentication Modal State for Delete / Role Change
  const [confirmAction, setConfirmAction] = useState<
    | { type: "delete"; user: any }
    | { type: "role"; user: any; nextRole: "STUDENT" | "ADMIN" | "SUPER_ADMIN" }
    | null
  >(null);
  const [reauthPw, setReauthPw] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const qStatus = params.get("status") || "";
    if (qStatus !== statusFilter) {
      setStatusFilter(qStatus);
      setPage(1);
    }
  }, [params]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminUsers({
        search,
        status: statusFilter,
        role: roleFilter,
        dateFrom,
        sort,
        page,
        limit: 12,
      });
      setUsers(res.users || []);
      setTotal(res.total || 0);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, page, roleFilter, search, sort, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleStatus = async (u: any) => {
    const next = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await updateAdminUserStatus(u.id, next);
      toast(`${u.name} is now ${next}.`);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed.");
    }
  };

  const handleConfirmCritical = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      if (confirmAction.type === "delete") {
        await deleteAdminUser(confirmAction.user.id, reauthPw);
        toast(`Deleted ${confirmAction.user.email}.`);
      } else {
        await updateAdminUserRole(confirmAction.user.id, confirmAction.nextRole, reauthPw);
        toast(`Updated ${confirmAction.user.email} role to ${confirmAction.nextRole}.`);
      }
      setConfirmAction(null);
      setReauthPw("");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Authorization or request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">User Management</h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">{total} registered account(s)</p>
        </div>
        <a
          href="/api/admin/database/export?format=csv&target=users"
          className="inline-flex items-center gap-1.5 h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
        >
          <Download className="w-4 h-4" /> Export Users CSV
        </a>
      </div>

      {/* Filters Bar */}
      <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-3.5 flex flex-wrap gap-2.5 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-2.5 top-2.5" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or user ID..."
            className="w-full h-[34px] pl-8 pr-3 rounded-[6px] border border-[#D1D5DB] text-[13px] outline-none focus:border-[#2563EB]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-[34px] px-2.5 rounded-[6px] border border-[#D1D5DB] text-[13px] bg-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="h-[34px] px-2.5 rounded-[6px] border border-[#D1D5DB] text-[13px] bg-white"
        >
          <option value="">All Roles</option>
          <option value="STUDENT">Student</option>
          <option value="ADMIN">Admin</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          title="Registered on or after"
          className="h-[34px] px-2.5 rounded-[6px] border border-[#D1D5DB] text-[13px] bg-white"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-[34px] px-2.5 rounded-[6px] border border-[#D1D5DB] text-[13px] bg-white"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name (A-Z)</option>
          <option value="last_login">Recent Login</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="rounded-[8px] border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2.5 px-3">User</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Study Activity</th>
                <th className="py-2.5 px-3">Registered</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#6B7280]">Loading users...</td>
                </tr>
              ) : users.length ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/users/${u.id}`)}
                        className="font-medium text-[#111827] hover:text-[#2563EB] text-left cursor-pointer"
                      >
                        {u.name}
                      </button>
                      <div className="text-[12px] text-[#6B7280]">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[11.5px] font-medium">{u.role}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11.5px] font-medium ${
                          u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[12px] text-[#4B5563]">
                      {Math.round(Number(u.focus_minutes || 0) / 60 * 10) / 10}h · {u.notes_count} notes · {u.tasks_count} tasks
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[12px] text-[#6B7280]">
                      {String(u.created_at).slice(0, 10)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/users/${u.id}`)}
                          className="px-2 py-1 rounded border border-[#D1D5DB] text-[12px] hover:bg-[#F3F4F6] cursor-pointer"
                        >
                          Details
                        </button>
                        {u.id !== adminUser?.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              className="px-2 py-1 rounded border border-[#D1D5DB] text-[12px] hover:bg-[#F3F4F6] cursor-pointer"
                            >
                              {u.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                            </button>
                            {adminUser?.role === "SUPER_ADMIN" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "role",
                                    user: u,
                                    nextRole: u.role === "STUDENT" ? "ADMIN" : "STUDENT",
                                  })
                                }
                                title="Change Role"
                                className="p-1.5 rounded border border-[#D1D5DB] text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
                              >
                                <Shield className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "delete", user: u })}
                              title="Delete User"
                              className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#6B7280]">No users match your filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#E5E7EB] flex items-center justify-between text-[12.5px] text-[#6B7280]">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-2.5 py-1 rounded border border-[#D1D5DB] bg-white disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-2.5 py-1 rounded border border-[#D1D5DB] bg-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Reauthentication Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-80 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-[10px] border border-[#E5E7EB] bg-white p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-[#111827]">
              {confirmAction.type === "delete"
                ? `Delete User: ${confirmAction.user.name}`
                : `Change Role to ${confirmAction.nextRole}`}
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-1 mb-3">
              {confirmAction.type === "delete"
                ? "This permanently deletes the user account and all study data. Confirm with your admin password."
                : `Enter your administrator password to change ${confirmAction.user.email}'s role to ${confirmAction.nextRole}.`}
            </p>
            <form onSubmit={handleConfirmCritical} className="space-y-3">
              <input
                type="password"
                required
                value={reauthPw}
                onChange={(e) => setReauthPw(e.target.value)}
                placeholder="Re-enter your admin password"
                className="w-full h-[36px] px-3 rounded-[6px] border border-[#D1D5DB] text-[13px] outline-none focus:border-[#2563EB]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setReauthPw("");
                  }}
                  className="px-3 h-[34px] rounded-[6px] border border-[#D1D5DB] text-[13px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-3.5 h-[34px] rounded-[6px] text-white text-[13px] font-medium cursor-pointer ${
                    confirmAction.type === "delete" ? "bg-red-600 hover:bg-red-700" : "bg-[#2563EB] hover:bg-[#1D4ED8]"
                  }`}
                >
                  {submitting ? "Processing..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminUserDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    fetchAdminUserDetail(id)
      .then(setDetail)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load user details."));
  }, [id]);

  if (error) return <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700 text-[13px]">{error}</div>;
  if (!detail) return <div className="py-10 text-center text-[#6B7280] text-[13px]">Loading user details...</div>;

  const { user, stats, recentActivity } = detail;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate("/admin/users")}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[#4B5563] hover:text-[#111827] mb-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Users
          </button>
          <h1 className="text-[22px] font-semibold text-[#111827]">{user.name}</h1>
          <p className="text-[13px] text-[#6B7280]">{user.email} · ID: {user.id}</p>
        </div>
        <span className={`px-2.5 py-1 rounded text-[12px] font-medium ${user.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {user.status} · {user.role}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Study Hours", `${stats.studyHours}h`],
          ["Focus Sessions", stats.focusSessions],
          ["Tasks (Done/Total)", `${stats.tasksCompleted}/${stats.tasksTotal}`],
          ["Notes Created", stats.notesCount],
          ["Flashcards", `${stats.flashcardsCount} (${stats.flashcardsMastered} mastered)`],
          ["Quizzes Taken", stats.quizzesCount],
          ["Registered", String(user.created_at).slice(0, 10)],
          ["Last Login", user.last_login_at ? String(user.last_login_at).replace("T", " ").slice(0, 16) : "Never"],
        ].map(([k, v]) => (
          <div key={String(k)} className="rounded-[8px] border border-[#E5E7EB] bg-white p-3.5">
            <div className="text-[11.5px] text-[#6B7280]">{k}</div>
            <div className="font-mono-tabular text-[18px] font-semibold text-[#111827] mt-0.5">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-[14px] font-semibold mb-2">Recent Focus Sessions</h2>
          {(recentActivity.sessions || []).slice(0, 8).map((s: any) => (
            <div key={s.id} className="py-2 border-b border-[#E5E7EB] last:border-b-0 flex justify-between text-[13px]">
              <span>{s.subject}</span>
              <span className="font-mono-tabular text-[#4B5563]">{s.duration}m · {String(s.completed_at).slice(0, 10)}</span>
            </div>
          ))}
          {!(recentActivity.sessions || []).length && <div className="text-[12.5px] text-[#6B7280]">No sessions recorded.</div>}
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-[14px] font-semibold mb-2">Notebooks & Tasks</h2>
          {(recentActivity.notes || []).slice(0, 5).map((n: any) => (
            <div key={n.id} className="py-1.5 border-b border-[#E5E7EB] text-[13px] flex justify-between">
              <span>Note: {n.title}</span>
              <span className="font-mono-tabular text-[12px] text-[#6B7280]">{n.chars} chars</span>
            </div>
          ))}
          {(recentActivity.tasks || []).slice(0, 5).map((t: any) => (
            <div key={t.id} className="py-1.5 border-b border-[#E5E7EB] last:border-b-0 text-[13px] flex justify-between">
              <span className={t.completed ? "line-through text-[#9CA3AF]" : ""}>Task: {t.title}</span>
              <span className="font-mono-tabular text-[12px] text-[#6B7280]">{t.due_date}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
