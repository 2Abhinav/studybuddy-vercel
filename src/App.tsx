import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { StudyProvider } from "./context/StudyContext";
import { AppLayout } from "./components/layout/AppLayout";

const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Planner = lazy(() => import("./pages/Planner").then((m) => ({ default: m.Planner })));
const Focus = lazy(() => import("./pages/Focus").then((m) => ({ default: m.Focus })));
const Notes = lazy(() => import("./pages/Notes").then((m) => ({ default: m.Notes })));
const Flashcards = lazy(() => import("./pages/Flashcards").then((m) => ({ default: m.Flashcards })));
const Quizzes = lazy(() => import("./pages/Quizzes").then((m) => ({ default: m.Quizzes })));
const AITutor = lazy(() => import("./pages/AITutor").then((m) => ({ default: m.AITutor })));
const StudyRooms = lazy(() => import("./pages/StudyRooms").then((m) => ({ default: m.StudyRooms })));
const Goals = lazy(() => import("./pages/Goals").then((m) => ({ default: m.Goals })));
const Analytics = lazy(() => import("./pages/Analytics").then((m) => ({ default: m.Analytics })));
const MistakeVault = lazy(() => import("./pages/MistakeVault").then((m) => ({ default: m.MistakeVault })));
const Achievements = lazy(() => import("./pages/Achievements").then((m) => ({ default: m.Achievements })));
const Profile = lazy(() => import("./pages/Profile").then((m) => ({ default: m.Profile })));
const Settings = lazy(() => import("./pages/Settings").then((m) => ({ default: m.Settings })));
const Backup = lazy(() => import("./pages/Backup").then((m) => ({ default: m.Backup })));
const AboutUs = lazy(() => import("./pages/AboutUs").then((m) => ({ default: m.AboutUs })));

const RootRedirect: React.FC = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (params.get("room")) {
    return <Navigate to={`/study-rooms${search}`} replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

const RouteFallback: React.FC = () => (
  <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">Loading workspace view...</div>
);

export const App: React.FC = () => (
  <BrowserRouter>
    <StudyProvider>
      <AppLayout>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/overview" element={<Navigate to="/dashboard" replace />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/focus" element={<Focus />} />
            <Route path="/timer" element={<Navigate to="/focus" replace />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/quizzes" element={<Quizzes />} />
            <Route path="/ai-tutor" element={<AITutor />} />
            <Route path="/tutor" element={<Navigate to="/ai-tutor" replace />} />
            <Route path="/study-rooms" element={<StudyRooms />} />
            <Route path="/rooms" element={<Navigate to="/study-rooms" replace />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/habits" element={<Navigate to="/goals" replace />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/vault" element={<MistakeVault />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </StudyProvider>
  </BrowserRouter>
);

export default App;
