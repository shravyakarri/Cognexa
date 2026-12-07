import { MockListView } from "../../pages/MockListView";
import { MockResultView } from "../../pages/MockResultView";
import { MockTestView } from "../../pages/MockTestView";
import { PracticeView } from "../../pages/PracticeView";
import type { TutorQuestionContext } from "../../pages/TutorView";
import type { AppNavigation } from "../useAppNavigation";

interface Props {
  apiUrl: string;
  token: string;
  nav: AppNavigation;
  onAskTutor: (prompt: string, ctx?: TutorQuestionContext) => void;
}

export function MocksPage({ apiUrl, token, nav, onAskTutor }: Props) {
  const inSession = !!nav.activeMockQuizId || !!nav.activeResultAttemptId;

  return (
    <section>
      {!inSession && (
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className={`btn ${nav.mocksTab === "mocks" ? "primary" : "ghost"}`}
            onClick={() => nav.setMocksTab("mocks")}
          >
            Mock Tests
          </button>
          <button
            type="button"
            className={`btn ${nav.mocksTab === "practice" ? "primary" : "ghost"}`}
            onClick={() => nav.setMocksTab("practice")}
          >
            Topic Practice
          </button>
        </div>
      )}

      {nav.activeMockQuizId ? (
        <MockTestView
          apiUrl={apiUrl}
          token={token}
          quizId={nav.activeMockQuizId}
          onSubmitted={nav.finishMock}
          onExit={nav.clearActiveMock}
        />
      ) : nav.activeResultAttemptId ? (
        <MockResultView
          apiUrl={apiUrl}
          token={token}
          attemptId={nav.activeResultAttemptId}
          onBack={nav.clearActiveResult}
          onAskTutor={onAskTutor}
        />
      ) : nav.mocksTab === "mocks" ? (
        <MockListView
          apiUrl={apiUrl}
          token={token}
          onStartMock={nav.startMock}
          onViewResult={nav.viewMockResult}
        />
      ) : (
        <PracticeView apiUrl={apiUrl} token={token} />
      )}
    </section>
  );
}
