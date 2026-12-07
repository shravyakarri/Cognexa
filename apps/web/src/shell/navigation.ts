// Single source of truth for pages, labels and sidebar items.
// Adding a page = add it to NavPage + PAGE_LABELS + (optionally) a nav list + PageRouter.

export type NavPage =
  | "dashboard"
  | "tutor"
  | "syllabus"
  | "pyq"
  | "mocks"
  | "revision"
  | "planner"
  | "progress"
  | "admin-structure"
  | "admin-content"
  | "admin-questions"
  | "admin-review";

export type AdminPage = Extract<NavPage, `admin-${string}`>;

export const isAdminPage = (page: NavPage): page is AdminPage =>
  page.startsWith("admin-");

export const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: "Dashboard",
  tutor: "Ask Cognexa",
  syllabus: "GATE Syllabus",
  pyq: "PYQs",
  mocks: "Mock Tests & Practice",
  revision: "Revision Center",
  planner: "Study Planner",
  progress: "Analytics",
  "admin-structure": "Admin · Structure",
  "admin-content": "Admin · Content",
  "admin-questions": "Admin · Questions",
  "admin-review": "Admin · Review Queue",
};

export interface NavItem {
  page: NavPage;
  icon: string;
  label: string;
}

export const MAIN_NAV: NavItem[] = [
  { page: "dashboard", icon: "⌂", label: "Learning Dashboard" },
  { page: "syllabus", icon: "▦", label: "GATE Syllabus" },
  { page: "pyq", icon: "✎", label: "Previous Year Questions" },
  { page: "mocks", icon: "⏱", label: "Mock Tests & Practice" },
  { page: "revision", icon: "↻", label: "Revision Center" },
  { page: "planner", icon: "◫", label: "Study Planner" },
  { page: "progress", icon: "◷", label: "Performance Analytics" },
];

export const ADMIN_NAV: NavItem[] = [
  { page: "admin-structure", icon: "▤", label: "Structure" },
  { page: "admin-content", icon: "✎", label: "Content" },
  { page: "admin-questions", icon: "✓", label: "Questions" },
  { page: "admin-review", icon: "◔", label: "Review Queue" },
];

export const canUseAdmin = (role: string) =>
  role === "CURATOR" || role === "ADMIN";
