import { DashboardView } from "../pages/DashboardView";
import { InsightsView } from "../pages/InsightsView";
import { PlannerView } from "../pages/PlannerView";
import { PyqView } from "../pages/PyqView";
import type { TutorQuestionContext } from "../pages/TutorView";
import { AdminPage } from "./pages/AdminPage";
import { MocksPage } from "./pages/MocksPage";
import { RevisionPage } from "./pages/RevisionPage";
import { SyllabusPage } from "./pages/SyllabusPage";
import { canUseAdmin, isAdminPage } from "./navigation";
import type { AppNavigation } from "./useAppNavigation";
import type { SubjectItem } from "./useSubjects";

interface Props {
  apiUrl: string;
  token: string;
  userName: string;
  userRole: string;
  nav: AppNavigation;
  subjects: SubjectItem[];
  subjectsLoading: boolean;
  onOpenTutor: (prompt?: string, ctx?: TutorQuestionContext) => void;
}

/** Decides which page to show. Add a new page here + in navigation.ts. */
export function PageRouter({
  apiUrl,
  token,
  userName,
  userRole,
  nav,
  subjects,
  subjectsLoading,
  onOpenTutor,
}: Props) {
  const { page } = nav;

  if (isAdminPage(page)) {
    // The server enforces roles too; this just avoids rendering the UI.
    return canUseAdmin(userRole) ? (
      <AdminPage apiUrl={apiUrl} token={token} userRole={userRole} page={page} />
    ) : null;
  }

  switch (page) {
    case "dashboard":
      return (
        <DashboardView
          apiUrl={apiUrl}
          token={token}
          userName={userName}
          onNavigate={(target) => {
            if (target === "tutor") onOpenTutor();
            else if (target === "subjects") nav.goTo("syllabus");
          }}
        />
      );
    case "syllabus":
      return (
        <SyllabusPage
          apiUrl={apiUrl}
          token={token}
          subjects={subjects}
          loading={subjectsLoading}
          nav={nav}
          onAskTutor={(prompt) => onOpenTutor(prompt)}
        />
      );
    case "pyq":
      return (
        <PyqView
          apiUrl={apiUrl}
          token={token}
          initialTopicId={nav.pyqTopicId}
          initialSubjectCode={nav.pyqSubjectCode}
          subjects={subjects}
        />
      );
    case "mocks":
      return (
        <MocksPage
          apiUrl={apiUrl}
          token={token}
          nav={nav}
          onAskTutor={onOpenTutor}
        />
      );
    case "revision":
      return (
        <RevisionPage
          apiUrl={apiUrl}
          token={token}
          nav={nav}
          onAskTutor={onOpenTutor}
        />
      );
    case "planner":
      return (
        <PlannerView
          apiUrl={apiUrl}
          token={token}
          onNavigateItem={nav.openPlannerItem}
        />
      );
    case "progress":
      return (
        <InsightsView
          apiUrl={apiUrl}
          token={token}
          initialSubjectCode={nav.insightsSubjectCode}
        />
      );
    default:
      return null; // "tutor" opens the popup, it has no page of its own
  }
}
