import { CognexaLoader } from "../../components";
import { LessonView } from "../../pages/LessonView";
import type { AppNavigation } from "../useAppNavigation";
import type { SubjectItem } from "../useSubjects";

interface Props {
  apiUrl: string;
  token: string;
  subjects: SubjectItem[];
  loading: boolean;
  nav: AppNavigation;
  onAskTutor: (prompt: string) => void;
}

export function SyllabusPage({
  apiUrl,
  token,
  subjects,
  loading,
  nav,
  onAskTutor,
}: Props) {
  return (
    <section>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          type="button"
          className={`btn ${nav.syllabusTab === "subjects" ? "primary" : "ghost"}`}
          onClick={() => nav.setSyllabusTab("subjects")}
        >
          Subjects
        </button>
        <button
          type="button"
          className={`btn ${nav.syllabusTab === "lesson" ? "primary" : "ghost"}`}
          onClick={() => nav.setSyllabusTab("lesson")}
        >
          Lesson
        </button>
      </div>

      {nav.syllabusTab === "subjects" ? (
        loading ? (
          <div className="card">
            <CognexaLoader size={36} label="Loading GATE CSE syllabus..." />
          </div>
        ) : (
          <div className="subject-grid">
            {subjects.map((s) => {
              const topicCount = s.units.reduce(
                (acc, u) => acc + u.topics.length,
                0,
              );
              return (
                <article
                  key={s.id}
                  className="card"
                  style={{ cursor: "pointer" }}
                  onClick={() => nav.selectSubject(s)}
                >
                  <span className="tag">{s.code}</span>
                  <h3 style={{ margin: "10px 0 6px", fontSize: 16 }}>
                    {s.name}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12,
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    {topicCount} topics across {s.units.length} unit(s)
                  </p>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <LessonView
          apiUrl={apiUrl}
          token={token}
          topicId={nav.selectedTopicId}
          subjectName={nav.selectedSubject?.name}
          topics={nav.selectedSubject?.units.flatMap((u) => u.topics) ?? []}
          onSelectTopic={nav.setSelectedTopicId}
          onBackToSubjects={() => nav.setSyllabusTab("subjects")}
          onAskTutor={onAskTutor}
          onPracticePyq={(topicId) => nav.openPyq(topicId)}
        />
      )}
    </section>
  );
}
