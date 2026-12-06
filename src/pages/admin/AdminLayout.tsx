import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Database,
  FileSpreadsheet,
  HardDrive,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useStudy } from "../../context/StudyContext";

const ADMIN_GROUPS = [
  {
    label: "Overview",
    items: [{ to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "User Management",
    items: [
      { to: "/admin/users", label: "All Users", icon: Users },
      { to: "/admin/users?status=ACTIVE", label: "Active Users", icon: UserCheck },
      { to: "/admin/users?status=SUSPENDED", label: "Suspended Users", icon: UserX },
    ],
  },
  {
    label: "Application Management",
    items: [
      { to: "/admin/application", label: "Study Activity & Tools", icon: Activity },
    ],
  },
  {
    label: "Analytics",
    items: [{ to: "/admin/analytics", label: "Platform Analytics", icon: BarChart3 }],
  },
  {
    label: "Security",
    items: [
      { to: "/admin/security", label: "Admin Accounts & Audits", icon: Shield },
      { to: "/admin/security?tab=logins", label: "Login History", icon: History },
      { to: "/admin/security?tab=events", label: "Security Events", icon: Lock },
    ],
  },
  {
    label: "Database",
    items: [
      { to: "/admin/database", label: "Database Overview", icon: Database },
      { to: "/admin/database?tab=backup", label: "Backup Management", icon: HardDrive },
      { to: "/admin/database?tab=export", label: "Data Export", icon: FileSpreadsheet },
    ],
  },
  {
    label: "System",
    items: [
      { to: "/admin/settings", label: "Application Settings", icon: Sliders },
      { to: "/admin/settings?tab=profile", label: "Admin Profile", icon: Settings },
    ],
  },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { adminUser, signOutAdmin, toasts } = useStudy();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F4F5F7] text-[#181A1D]">
      {/* Dark Charcoal Admin Sidebar */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-[252px] bg-[#16181B] text-[#E5E7EB] border-r border-[#24282E] flex flex-col transition-transform duration-200 ${
          drawerOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-[56px] px-4 flex items-center justify-between border-b border-[#24282E]">
          <div className="flex items-center gap-2.5">
            <img src="/astrivo-logo.jpg" alt="Astrivo Admin" className="w-7 h-7 rounded-[6px] object-cover border border-[#2F353D]" />
            <div>
              <div className="text-[13.5px] font-semibold leading-tight text-white">Astrivo Admin</div>
              <div className="text-[10.5px] text-[#8A929E]">{adminUser?.role || "ADMIN"}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-1 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {ADMIN_GROUPS.map((g) => (
            <div key={g.label}>
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#6E7681]">
                {g.label}
              </div>
              <div className="space-y-0.5">
                {g.items.map((it) => {
                  const IconComp = it.icon;
                  return (
                    <NavLink
                      key={it.to}
                      to={it.to}
                      end={Boolean((it as { end?: boolean }).end)}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-1.5 rounded-[6px] text-[13px] transition-colors ${
                          isActive && !it.to.includes("?")
                            ? "bg-[#242931] text-white font-medium"
                            : "text-[#A1A9B3] hover:bg-[#1F2329] hover:text-white"
                        }`
                      }
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span className="truncate">{it.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#24282E] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[12.5px] font-medium text-white truncate">{adminUser?.name}</div>
            <div className="text-[11px] text-[#8A929E] truncate">@{adminUser?.adminUsername || "admin"}</div>
          </div>
          <button
            type="button"
            title="Logout"
            onClick={async () => {
              await signOutAdmin();
              navigate("/admin/login", { replace: true });
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] bg-[#242931] hover:bg-[#313742] text-[12px] text-[#E5E7EB] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-35 bg-black/50 lg:hidden" onClick={() => setDrawerOpen(false)} />
      )}

      {/* Main Enterprise Light Workspace */}
      <div className="flex-1 min-w-0 lg:ml-[252px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-[56px] bg-white border-b border-[#E5E7EB] px-4 md:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-1.5 rounded-[6px] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <span className="text-[13px] font-semibold text-[#111827]">Platform Administration</span>
            <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded bg-[#EEF2FF] text-[#1E40AF] font-medium">
              SQLite / Turso Live
            </span>
          </div>
          <a
            href="/dashboard"
            className="text-[12px] font-medium text-[#4B5563] hover:text-[#111827]"
          >
            Student Workspace ↗
          </a>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 py-6 md:px-8">{children}</main>
      </div>

      {/* Toast Stack */}
      <div className="fixed right-4 bottom-5 flex flex-col gap-2 z-95 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto max-w-[340px] rounded-[8px] border border-[#D1D5DB] border-l-[3px] border-l-[#2563EB] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#111827] shadow-md"
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};
