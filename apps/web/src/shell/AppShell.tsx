import { useCallback, useEffect, useMemo } from "react";
import { AssistantProvider } from "@cognexa/assistant-ui";
import {
  COGNEXA_TUTOR_ENDPOINTS,
  createCognexaAssistantConfig,
} from "../adapters/tutor/cognexaTutorConfig";
import { MilestoneToast } from "../components/MilestoneToast";
import { OfflineBanner } from "../components/OfflineBanner";
import { GlobalTutorPopup } from "../components/tutor/GlobalTutorPopup";
import { PageRouter } from "./PageRouter";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useAppNavigation } from "./useAppNavigation";
import { useMilestoneToast } from "./useMilestoneToast";
import { useSubjects } from "./useSubjects";
import { useTutorPopup } from "./useTutorPopup";

interface Props {
  apiUrl: string;
  token: string;
  userName: string;
  userRole: string;
  onSignOut: () => void;
}

/** Everything the user sees once logged in. Mounted only when a token exists. */
export function AppShell({
  apiUrl,
  token,
  userName,
  userRole,
  onSignOut,
}: Props) {
  const { subjects, loading: subjectsLoading, load: loadSubjects } =
    useSubjects(apiUrl);
  const nav = useAppNavigation({ subjects, loadSubjects });
  const tutor = useTutorPopup();
  const toast = useMilestoneToast(apiUrl, token);

  // Syllabus and PYQ filters both need the subject list.
  useEffect(() => {
    if ((nav.page === "syllabus" || nav.page === "pyq") && subjects.length === 0) {
      void loadSubjects();
    }
  }, [nav.page, subjects.length, loadSubjects]);

  const assistantConfig = useMemo(
    () => createCognexaAssistantConfig(apiUrl),
    [apiUrl],
  );
  const getAuthHeaders = useCallback(
    () => ({ Authorization: `Bearer ${token}` }),
    [token],
  );

  return (
    <AssistantProvider
      config={assistantConfig}
      endpoints={COGNEXA_TUTOR_ENDPOINTS}
      getAuthHeaders={getAuthHeaders}
    >
      <div className="app-shell">
        <Sidebar
          page={nav.page}
          mobileOpen={nav.mobileMenuOpen}
          tutorOpen={tutor.isOpen}
          userName={userName}
          userRole={userRole}
          onNavigate={nav.goTo}
          onToggleTutor={tutor.toggle}
          onSignOut={onSignOut}
        />

        <main className="main-area">
          <Topbar page={nav.page} onToggleMenu={nav.toggleMobileMenu} />
          <OfflineBanner pendingCount={0} />

          {nav.navNotice && (
            <div
              role="status"
              className="card"
              style={{
                margin: "12px 32px 0",
                padding: "10px 14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 13 }}>{nav.navNotice}</span>
              <button
                type="button"
                className="btn ghost"
                style={{ padding: "2px 8px", fontSize: 12 }}
                onClick={nav.dismissNotice}
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="content-wrap">
            <PageRouter
              apiUrl={apiUrl}
              token={token}
              userName={userName}
              userRole={userRole}
              nav={nav}
              subjects={subjects}
              subjectsLoading={subjectsLoading}
              onOpenTutor={tutor.open}
            />
          </div>
        </main>

        <button
          ref={tutor.fabRef}
          type="button"
          className="ask-cognexa-fab"
          aria-label="Ask Cognexa AI Tutor"
          onClick={tutor.toggle}
        >
          ✦ Ask Cognexa
        </button>

        <GlobalTutorPopup
          apiUrl={apiUrl}
          token={token}
          isOpen={tutor.isOpen}
          initialPrompt={tutor.prompt}
          initialContext={tutor.context}
          onAction={nav.handleTutorAction}
          onStartMock={(quizId) => {
            tutor.close();
            nav.startMock(quizId);
          }}
          onClose={tutor.close}
        />

        <MilestoneToast item={toast.item} onDismiss={toast.dismiss} />
      </div>
    </AssistantProvider>
  );
}
