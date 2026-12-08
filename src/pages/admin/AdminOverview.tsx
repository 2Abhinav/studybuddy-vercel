import React, { useEffect, useState } from "react";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchAdminDashboardStats } from "../../services/authService";

const AdminCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`rounded-[8px] border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
    {children}
  </div>
);

export const AdminOverview: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminDashboardStats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load admin overview"));
  }, []);

  if (error) {
    return <div className="p-4 rounded-[8px] border border-red-200 bg-red-50 text-red-700 text-[13px]">{error}</div>;
  }
  if (!stats) {
    return <div className="py-12 text-center text-[13px] text-[#6B7280]">Loading live database metrics...</div>;
  }

  const k = stats.kpis || {};
  const metricTiles = [
    ["Total Registered Users", k.totalUsers],
    ["Active Users", k.activeUsers],
    ["Suspended Users", k.suspendedUsers],
    ["New Today", k.newToday],
    ["New This Week", k.newWeek],
    ["New This Month", k.newMonth],
    ["Daily Active Users", k.dau],
    ["Monthly Active Users", k.mau],
    ["Focus Sessions", k.totalFocusSessions],
    ["Total Study Hours", `${k.totalStudyHours}h`],
    ["Notes Created", k.totalNotes],
    ["Tasks Completed", k.totalTasksCompleted],
    ["Study Rooms", k.totalStudyRooms],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-[32px] font-normal leading-tight text-[#111827]">Platform Overview</h1>
        <p className="text-[13px] text-[#6B7280] mt-0.5">Real-time Turso / SQLite database telemetry and user activity</p>
      </div>

      {stats.dbInfo?.mode === "ephemeral-tmp" && (
        <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-[13px] text-[#991B1B]">
          <div className="font-semibold mb-1">Action Required: Temporary Database Active (`/tmp/astrivo.db`)</div>
          <p className="text-[12.5px] leading-relaxed">
            Vercel serverless `/tmp` resets on container cold starts, which clears newly registered student accounts and study data.
            Connect Turso in <strong>Vercel → Storage (or Environment Variables)</strong> with{" "}
            <code>TURSO_DATABASE_URL</code> and <code>TURSO_AUTH_TOKEN</code> and redeploy so user accounts bind permanently for life.
          </p>
        </div>
      )}

      {/* 13 Real DB KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {metricTiles.map(([lbl, val]) => (
          <AdminCard key={String(lbl)}>
            <div className="text-[11.5px] font-medium text-[#6B7280]">{lbl}</div>
            <div className="font-mono-tabular text-[22px] font-semibold text-[#111827] mt-1">{val ?? 0}</div>
          </AdminCard>
        ))}
      </div>

      {/* Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AdminCard>
          <h2 className="text-[13.5px] font-semibold text-[#111827] mb-3">14-Day Registration Growth</h2>
          <div className="h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.charts?.registrationSeries || []} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="registrations" stroke="#2563EB" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-[13.5px] font-semibold text-[#111827] mb-3">14-Day Focus Activity (Sessions)</h2>
          <div className="h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.charts?.studySeries || []} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="sessions" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-[13.5px] font-semibold text-[#111827] mb-3">Feature Adoption</h2>
          <div className="h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.charts?.featureUsage || []} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="feature" tick={{ fontSize: 10, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
      </div>

      {/* Recent Activity Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard>
          <h2 className="text-[14px] font-semibold mb-3">Latest Registrations</h2>
          <div className="divide-y divide-[#E5E7EB] text-[12.5px]">
            {(stats.recent?.registrations || []).map((u: any) => (
              <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#111827]">{u.name}</div>
                  <div className="text-[#6B7280]">{u.email}</div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#F3F4F6] text-[#374151]">{u.role}</span>
                  <div className="text-[11px] text-[#6B7280] font-mono-tabular mt-0.5">{String(u.created_at).slice(0, 10)}</div>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-[14px] font-semibold mb-3">Recent Administrative Actions</h2>
          <div className="divide-y divide-[#E5E7EB] text-[12.5px]">
            {(stats.recent?.auditLogs || []).length ? (
              stats.recent.auditLogs.map((a: any) => (
                <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-[#111827]">{a.action}</div>
                    <div className="text-[#6B7280] text-[11.5px]">
                      {a.admin_name || "System"} · {a.target_type || ""} {a.target_id ? `(${String(a.target_id).slice(0, 12)})` : ""}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#6B7280]">{String(a.created_at).replace("T", " ").slice(0, 16)}</span>
                </div>
              ))
            ) : (
              <div className="py-3 text-[#6B7280]">No audit entries recorded yet.</div>
            )}
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-[14px] font-semibold mb-3">Recent Study Activity</h2>
          <div className="divide-y divide-[#E5E7EB] text-[12.5px]">
            {(stats.recent?.studyActivity || []).length ? (
              stats.recent.studyActivity.map((s: any) => (
                <div key={s.id} className="py-2 flex items-center justify-between">
                  <span>
                    <strong>{s.user_name || "Student"}</strong> focused on <strong>{s.subject}</strong>
                  </span>
                  <span className="font-mono-tabular text-[#374151]">{s.duration}m</span>
                </div>
              ))
            ) : (
              <div className="py-3 text-[#6B7280]">No focus sessions recorded yet.</div>
            )}
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-[14px] font-semibold mb-3">Recent Login Attempts</h2>
          <div className="divide-y divide-[#E5E7EB] text-[12.5px]">
            {(stats.recent?.logins || []).length ? (
              stats.recent.logins.map((l: any) => (
                <div key={l.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${l.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {l.success ? "Success" : "Failed"}
                    </span>
                    <span className="ml-2 text-[#4B5563] uppercase text-[11px]">{l.portal}</span>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#6B7280]">{String(l.created_at).replace("T", " ").slice(0, 16)}</span>
                </div>
              ))
            ) : (
              <div className="py-3 text-[#6B7280]">No login attempts recorded yet.</div>
            )}
          </div>
        </AdminCard>
      </div>
    </div>
  );
};
