import { MistakeNotebookView } from "../../pages/MistakeNotebookView";
import { RevisionView } from "../../pages/RevisionView";
import type { TutorQuestionContext } from "../../pages/TutorView";
import type { AppNavigation } from "../useAppNavigation";

interface Props {
  apiUrl: string;
  token: string;
  nav: AppNavigation;
  onAskTutor: (prompt: string, ctx?: TutorQuestionContext) => void;
}

export function RevisionPage({ apiUrl, token, nav, onAskTutor }: Props) {
  return (
    <section>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          type="button"
          className={`btn ${nav.revisionTab === "today" ? "primary" : "ghost"}`}
          onClick={() => nav.setRevisionTab("today")}
        >
          Today&apos;s Revision
        </button>
        <button
          type="button"
          className={`btn ${nav.revisionTab === "mistakes" ? "primary" : "ghost"}`}
          onClick={() => nav.setRevisionTab("mistakes")}
        >
          Mistake Notebook
        </button>
      </div>
      {nav.revisionTab === "today" ? (
        <RevisionView apiUrl={apiUrl} token={token} onAskTutor={onAskTutor} />
      ) : (
        <MistakeNotebookView apiUrl={apiUrl} token={token} />
      )}
    </section>
  );
}
