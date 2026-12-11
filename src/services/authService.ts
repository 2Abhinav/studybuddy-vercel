import type { AuthUser, StudyData, TeamMemberOverride } from "../types/study";
import { ensureDefaults } from "../utils/study";

let cachedCsrf = "";

function readCsrfCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)astrivo_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : cachedCsrf;
}

async function apiJson<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = readCsrfCookie();
    if (csrf) headers["X-CSRF-Token"] = csrf;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (data?.csrfToken) cachedCsrf = data.csrfToken;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

// ---- Student Auth ----
export async function getStudentSession(): Promise<{
  authenticated: boolean;
  user: AuthUser | null;
  teamProfiles?: Record<string, TeamMemberOverride>;
  dbPersistent?: boolean;
}> {
  return apiJson("/api/auth/me");
}

export async function fetchPublicTeamProfiles(): Promise<{
  teamProfiles: Record<string, TeamMemberOverride>;
}> {
  return apiJson("/api/auth/team");
}

export async function loginStudent(payload: { email: string; password: string; rememberMe: boolean }) {
  return apiJson<{ ok: boolean; user: AuthUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function signupStudent(payload: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}) {
  return apiJson<{ ok: boolean; user: AuthUser }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutStudent() {
  return apiJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function updateStudentAccount(payload: {
  name: string;
  currentPassword?: string;
  newPassword?: string;
}) {
  return apiJson<{ ok: boolean; user: AuthUser }>("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteStudentAccount(password: string) {
  return apiJson<{ ok: boolean; message: string }>("/api/auth/account", {
    method: "DELETE",
    body: JSON.stringify({ password }),
  });
}

export async function forgotPassword(email: string) {
  return apiJson<{ ok: boolean; message: string; emailDispatched: boolean; devPreviewToken?: string }>(
    "/api/auth/forgot-password",
    { method: "POST", body: JSON.stringify({ email }) }
  );
}

export async function resetPassword(payload: { token: string; newPassword: string; confirmPassword: string }) {
  return apiJson<{ ok: boolean; message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ---- Authenticated User-Scoped SQLite State ----
export async function loadRemoteStudyState(): Promise<{ data: StudyData; notifications: any[] }> {
  const res = await apiJson<{ ok: boolean; data: unknown; notifications: any[] }>("/api/study/state");
  return { data: ensureDefaults(res.data), notifications: res.notifications || [] };
}

export async function saveRemoteStudyState(data: StudyData): Promise<void> {
  await apiJson("/api/study/state", {
    method: "PUT",
    keepalive: true,
    body: JSON.stringify({ data }),
  });
}

export async function migrateGuestStudyData(data: StudyData): Promise<void> {
  await apiJson("/api/study/migrate-guest", {
    method: "POST",
    body: JSON.stringify({ data }),
  });
}

// ---- Admin Auth & Portal APIs ----
export async function getAdminSession(): Promise<{ authenticated: boolean; admin: AuthUser | null }> {
  return apiJson("/api/admin/auth/me");
}

export async function loginAdmin(payload: { username: string; password: string }) {
  return apiJson<{ ok: boolean; admin: AuthUser }>("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutAdmin() {
  return apiJson<{ ok: boolean }>("/api/admin/auth/logout", { method: "POST" });
}

export async function changeAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return apiJson<{ ok: boolean }>("/api/admin/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminDashboardStats() {
  return apiJson<any>("/api/admin/dashboard/stats");
}

export async function fetchAdminUsers(params: Record<string, string | number>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== undefined) qs.set(k, String(v));
  });
  return apiJson<any>(`/api/admin/users?${qs.toString()}`);
}

export async function fetchAdminUserDetail(userId: string) {
  return apiJson<any>(`/api/admin/users/${encodeURIComponent(userId)}`);
}

export async function updateAdminUserStatus(userId: string, status: "ACTIVE" | "SUSPENDED") {
  return apiJson(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function updateAdminUserRole(
  userId: string,
  role: "STUDENT" | "ADMIN" | "SUPER_ADMIN",
  reauthPassword: string,
  adminUsername?: string
) {
  return apiJson(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role, reauthPassword, adminUsername }),
  });
}

export async function deleteAdminUser(userId: string, reauthPassword: string) {
  return apiJson(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    body: JSON.stringify({ reauthPassword }),
  });
}

export async function fetchAdminApplicationOverview() {
  return apiJson<any>("/api/admin/application");
}

export async function fetchAdminAnalytics() {
  return apiJson<any>("/api/admin/analytics");
}

export async function fetchAuditLogs() {
  return apiJson<any>("/api/admin/audit-logs");
}

export async function fetchSecurityEvents() {
  return apiJson<any>("/api/admin/security-events");
}

export async function fetchAdminAccounts() {
  return apiJson<any>("/api/admin/accounts");
}

export async function createAdminAccount(payload: {
  adminUsername: string;
  name: string;
  email: string;
  password: string;
  role: "ADMIN" | "SUPER_ADMIN";
  reauthPassword: string;
}) {
  return apiJson<any>("/api/admin/accounts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminDatabaseOverview() {
  return apiJson<any>("/api/admin/database/overview");
}

export async function createAdminBackup() {
  return apiJson<any>("/api/admin/database/backup", { method: "POST" });
}

export async function restoreAdminBackup(backupId: string, reauthPassword: string) {
  return apiJson<any>("/api/admin/database/restore", {
    method: "POST",
    body: JSON.stringify({ backupId, confirmRestore: true, reauthPassword }),
  });
}

export async function fetchAppSettings() {
  return apiJson<{ settings: Record<string, string> }>("/api/admin/settings");
}

export async function updateAppSettings(settings: Record<string, string>) {
  return apiJson("/api/admin/settings", {
    method: "PATCH",
    body: JSON.stringify({ settings }),
  });
}

export async function fetchAdminNovaStatus() {
  return apiJson<any>("/api/admin/nova/status");
}

export async function testAdminNovaConnection() {
  return apiJson<any>("/api/admin/nova/test", { method: "POST" });
}
