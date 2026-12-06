import React, { useEffect, useState } from "react";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { fetchAdminAnalytics } from "../../services/authService";

export const AdminAnalytics: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetchAdminAnalytics().then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="py-12 text-center text-[13px] text-[#6B7280]">Loading analytics...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111827]">Platform Analytics</h1>
          <p className="text-[13px] text-[#6B7280]">Aggregated growth, login cadence, and subject study intensity</p>
        </div>
        <a
          href="/api/admin/database/export?format=csv&target=analytics"
          className="inline-flex items-center gap-1.5 h-[34px] px-3 rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] font-medium hover:bg-[#F9FAFB]"
        >
          <Download className="w-4 h-4" /> Export Analytics CSV
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-[14px] font-semibold mb-3">Study Minutes by Subject</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.bySubject || []} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="minutes" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-[14px] font-semibold mb-3">Successful Logins (30 Days)</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.loginSeries || []} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10.5, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="logins" stroke="#059669" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
        <h2 className="text-[14px] font-semibold mb-3">Top Active Students by Focus Time</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] text-left text-[11.5px] font-semibold text-[#6B7280] border-b border-[#E5E7EB]">
                <th className="py-2 px-3">Student</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Sessions</th>
                <th className="py-2 px-3">Total Focus Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(data.topStudents || []).map((s: any) => (
                <tr key={s.id}>
                  <td className="py-2 px-3 font-medium">{s.name}</td>
                  <td className="py-2 px-3 text-[#6B7280]">{s.email}</td>
                  <td className="py-2 px-3 font-mono-tabular">{s.sessions}</td>
                  <td className="py-2 px-3 font-mono-tabular">{Math.round((Number(s.minutes || 0) / 60) * 10) / 10}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
