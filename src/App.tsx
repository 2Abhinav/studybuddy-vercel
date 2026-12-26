import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { StudyProvider, useStudy } from "./context/StudyContext";
import { GuideProvider } from "./context/GuideContext";
import { AppLayout } from "./components/layout/AppLayout";
import { AndroidShell } from "./components/android/AndroidShell";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { useAndroidShell } from "./utils/platform";

// Student Pages
const Login = lazy(() => import("./pages/Login").then((m) => ({ default: m.Login })));
const Signup = lazy(() => import("./pages/Signup").then((m) => ({ default: m.Signup })));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword").then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Planner = lazy(() => import("./pages/Planner").then((m) => ({ default: m.Planner })));
const CgpaCalculator = lazy(() => import("./pages/CgpaCalculator").then((m) => ({ default: m.CgpaCalculator })));
const Focus = lazy(() => import("./pages/Focus").then((m) => ({ default: m.Focus })));
const Notes = lazy(() => import("./pages/Notes").then((m) => ({ default: m.Notes })));
const Flashcards = lazy(() => import("./pages/Flashcards").then((m) => ({ default: m.Flashcards })));
const Quizzes = lazy(() => import("./pages/Quizzes").then((m) => ({ default: m.Quizzes })));
const Nova = lazy(() => import("./pages/Nova").then((m) => ({ default: m.Nova })));
const Jarvis = lazy(() => import("./pages/Jarvis").then((m) => ({ default: m.Jarvis })));
const StudyRooms = lazy(() => import("./pages/StudyRooms").then((m) => ({ default: m.StudyRooms })));
const Goals = lazy(() => import("./pages/Goals").then((m) => ({ default: m.Goals })));
const Analytics = lazy(() => import("./pages/Analytics").then((m) => ({ default: m.Analytics })));
const MistakeVault = lazy(() => import("./pages/MistakeVault").then((m) => ({ default: m.MistakeVault })));
const Achievements = lazy(() => import("./pages/Achievements").then((m) => ({ default: m.Achievements })));
const Profile = lazy(() => import("./pages/Profile").then((m) => ({ default: m.Profile })));
const Settings = lazy(() => import("./pages/Settings").then((m) => ({ default: m.Settings })));
const Backup = lazy(() => import("./pages/Backup").then((m) => ({ default: m.Backup })));
const AboutUs = lazy(() => import("./pages/AboutUs").then((m) => ({ default: m.AboutUs })));

// Separate Admin Portal Pages
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin").then((m) => ({ default: m.AdminLogin })));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview").then((m) => ({ default: m.AdminOverview })));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers").then((m) => ({ default: m.AdminUsers })));
const AdminUserDetail = lazy(() => import("./pages/admin/AdminUsers").then((m) => ({ default: m.AdminUserDetail })));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics").then((m) => ({ default: m.AdminAnalytics })));
const AdminApplication = lazy(() => import("./pages/admin/AdminOps").then((m) => ({ default: m.AdminApplication })));
const AdminSecurity = lazy(() => import("./pages/admin/AdminOps").then((m) => ({ default: m.AdminSecurity })));
const AdminDatabase = lazy(() => import("./pages/admin/AdminOps").then((m) => ({ default: m.AdminDatabase })));
const AdminSettings = lazy(() => import("./pages/admin/AdminOps").then((m) => ({ default: m.AdminSettings })));

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center text-[13px] text-[var(--text-secondary)]">
    Loading Astrivo...
  </div>
);

const StudentProtectedShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser, authLoading } = useStudy();
  const { isAndroidApp } = useAndroidShell();
  const location = useLocation();
  if (authLoading) return <RouteFallback />;
  if (!authUser) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }
  return isAndroidApp ? <AndroidShell>{children}</AndroidShell> : <AppLayout>{children}</AppLayout>;
};

const AdminProtectedShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { adminUser, adminLoading } = useStudy();
  if (adminLoading) return <RouteFallback />;
  if (!adminUser || !["ADMIN", "SUPER_ADMIN"].includes(adminUser.role) || adminUser.mustChangePassword) {
    return <Navigate to="/admin/login" replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
};

const RootRedirect: React.FC = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (params.get("room")) {
    return <Navigate to={`/study-rooms${search}`} replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

export const App: React.FC = () => {
  useAndroidShell();
  return (
    <BrowserRouter>
    <StudyProvider>
      <GuideProvider>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Student Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Separate Public Admin Auth Route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Protected Admin Portal Routes */}
          <Route path="/admin" element={<AdminProtectedShell><AdminOverview /></AdminProtectedShell>} />
          <Route path="/admin/users" element={<AdminProtectedShell><AdminUsers /></AdminProtectedShell>} />
          <Route path="/admin/users/:id" element={<AdminProtectedShell><AdminUserDetail /></AdminProtectedShell>} />
          <Route path="/admin/application" element={<AdminProtectedShell><AdminApplication /></AdminProtectedShell>} />
          <Route path="/admin/analytics" element={<AdminProtectedShell><AdminAnalytics /></AdminProtectedShell>} />
          <Route path="/admin/security" element={<AdminProtectedShell><AdminSecurity /></AdminProtectedShell>} />
          <Route path="/admin/database" element={<AdminProtectedShell><AdminDatabase /></AdminProtectedShell>} />
          <Route path="/admin/settings" element={<AdminProtectedShell><AdminSettings /></AdminProtectedShell>} />

          {/* Protected Student Application Routes */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/dashboard" element={<StudentProtectedShell><Dashboard /></StudentProtectedShell>} />
          <Route path="/overview" element={<Navigate to="/dashboard" replace />} />
          <Route path="/planner" element={<StudentProtectedShell><Planner /></StudentProtectedShell>} />
          <Route path="/cgpa" element={<StudentProtectedShell><CgpaCalculator /></StudentProtectedShell>} />
          <Route path="/sgpa" element={<Navigate to="/cgpa" replace />} />
          <Route path="/focus" element={<StudentProtectedShell><Focus /></StudentProtectedShell>} />
          <Route path="/timer" element={<Navigate to="/focus" replace />} />
          <Route path="/notes" element={<StudentProtectedShell><Notes /></StudentProtectedShell>} />
          <Route path="/flashcards" element={<StudentProtectedShell><Flashcards /></StudentProtectedShell>} />
          <Route path="/quizzes" element={<StudentProtectedShell><Quizzes /></StudentProtectedShell>} />
          <Route path="/nova" element={<StudentProtectedShell><Nova /></StudentProtectedShell>} />
          <Route path="/jarvis" element={<StudentProtectedShell><Jarvis /></StudentProtectedShell>} />
          <Route path="/ai-tutor" element={<Navigate to="/nova" replace />} />
          <Route path="/tutor" element={<Navigate to="/nova" replace />} />
          <Route path="/study-rooms" element={<StudentProtectedShell><StudyRooms /></StudentProtectedShell>} />
          <Route path="/rooms" element={<Navigate to="/study-rooms" replace />} />
          <Route path="/goals" element={<StudentProtectedShell><Goals /></StudentProtectedShell>} />
          <Route path="/habits" element={<Navigate to="/goals" replace />} />
          <Route path="/analytics" element={<StudentProtectedShell><Analytics /></StudentProtectedShell>} />
          <Route path="/vault" element={<StudentProtectedShell><MistakeVault /></StudentProtectedShell>} />
          <Route path="/achievements" element={<StudentProtectedShell><Achievements /></StudentProtectedShell>} />
          <Route path="/profile" element={<StudentProtectedShell><Profile /></StudentProtectedShell>} />
          <Route path="/settings" element={<StudentProtectedShell><Settings /></StudentProtectedShell>} />
          <Route path="/backup" element={<StudentProtectedShell><Backup /></StudentProtectedShell>} />
          <Route path="/about" element={<StudentProtectedShell><AboutUs /></StudentProtectedShell>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        </Suspense>
      </GuideProvider>
    </StudyProvider>
  </BrowserRouter>
  );
};

export default App;
