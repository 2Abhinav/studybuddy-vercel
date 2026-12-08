export interface StudySession {
  date: string;
  subject: string;
  minutes: number;
}

export interface StudyTask {
  id: string;
  subject: string;
  title: string;
  due: string;
  hours: number;
  difficulty: number;
  done: boolean;
}

export interface QuizRecord {
  date: string;
  score: number;
  total: number;
}

export interface CardSchedule {
  box: number;
  due: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: string;
  source: string;
}

export interface MistakeItem extends QuizQuestion {
  streak: number;
}

export interface ExamItem {
  id: string;
  subject: string;
  title: string;
  date: string;
}

export interface CourseItem {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

export type VtuGradeLetter = "O" | "A+" | "A" | "B+" | "B" | "C" | "P" | "F";

export type VtuSchemeMode = "2022" | "2018";

export interface VtuSubjectEntry {
  id: string;
  semester: number;
  code: string;
  name: string;
  credits: number;
  marks: number | null;
  grade: VtuGradeLetter;
}

export interface VtuSemesterSummary {
  semester: number;
  credits: number;
  sgpa: number;
}

export interface SyllabusItem {
  id: string;
  subject: string;
  topic: string;
  done: boolean;
}

export interface HabitItem {
  id: string;
  label: string;
  history: Record<string, boolean>;
}

export interface GardenState {
  stage: number;
  wilted: boolean;
  harvested: number;
  petName: string;
}

export interface ShopState {
  spentXp: number;
  unlocked: string[];
  equippedFrame: string;
  equippedTitle: string;
  equippedSound: string;
}

export interface PrefsState {
  colorMode: "light" | "dark";
  autoTheme: boolean;
  font: string;
  density: "cozy" | "compact";
  uiSounds: boolean;
  sidebarCollapsed: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  notifyDesktop: boolean;
  notifyEmail: boolean;
}

export interface GuideState {
  welcomeDismissed: boolean;
  tourCompleted: boolean;
  dontShowAgain: boolean;
  lastStep: number;
  updatedAt?: string;
}

export interface TeamMemberOverride {
  photo?: string;
  about?: string;
  socials?: {
    github?: string;
    instagram?: string;
    linkedin?: string;
    facebook?: string;
  };
}

export interface TeamMember {
  id: string;
  role: "Lead Developer" | "Co-Developer";
  name: string;
  initials: string;
  photo: string;
  about: string;
  socials: {
    github: string;
    instagram: string;
    linkedin: string;
    facebook: string;
  };
}

export interface StudyData {
  sessions: StudySession[];
  tasks: StudyTask[];
  quizzes: QuizRecord[];
  weak: Record<string, number>;
  cards: Record<string, CardSchedule>;
  notebooks: Record<string, string>;
  mistake_vault: MistakeItem[];
  exams: ExamItem[];
  courses: CourseItem[];
  gpaScale: number;
  vtu_scheme: VtuSchemeMode;
  vtu_subjects: VtuSubjectEntry[];
  vtu_semesters: VtuSemesterSummary[];
  syllabus: SyllabusItem[];
  habits: HabitItem[];
  garden: GardenState;
  shop: ShopState;
  daily_goal: number;
  scratchpad: string;
  notes_draft: string;
  theme: string;
  prefs: PrefsState;
  user: UserProfile;
  team_profiles: Record<string, TeamMemberOverride>;
  guide: GuideState;
}

export interface TimerState {
  end: number | null;
  pausedLeft: number | null;
  total: number;
  minutes: number;
  subject: string;
  isBreak: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AiProvider = "offline" | "gemini" | "groq" | "claude";

export interface RoomMember {
  name: string;
  level: number;
  xp: number;
  status: string;
}

export interface RoomState {
  members?: Record<string, RoomMember>;
  cheers?: string[];
  timer?: {
    topic: string;
    host: string;
    end: number;
  } | null;
}

export interface ToastMessage {
  id: string;
  text: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "ADMIN" | "SUPER_ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  emailVerified?: boolean;
  mustChangePassword?: boolean;
  adminUsername?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

