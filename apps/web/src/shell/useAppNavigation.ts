import { useCallback, useState } from "react";
import {
  resolveTopicFromSubjects,
  type TutorAction,
} from "../components/tutor/tutorActions";
import type { NavPage } from "./navigation";
import type { SubjectItem } from "./useSubjects";

export type SyllabusTab = "subjects" | "lesson";
export type MocksTab = "mocks" | "practice";
export type RevisionTab = "today" | "mistakes";

interface Options {
  subjects: SubjectItem[];
  loadSubjects: () => Promise<SubjectItem[]>;
}

/** Minimal shape of a planner item that we know how to open. */
export interface PlannerNavItem {
  type: string;
  topicId?: string | null;
}

/**
 * All "where is the user and what are they looking at" state lives here,
 * plus every cross-page jump (lesson, PYQ, mocks, tutor actions...).
 */
export function useAppNavigation({ subjects, loadSubjects }: Options) {
  const [page, setPage] = useState<NavPage>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  // Syllabus
  const [syllabusTab, setSyllabusTab] = useState<SyllabusTab>("subjects");
  const [selectedSubject, setSelectedSubject] = useState<SubjectItem | null>(
    null,
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  // Mocks + revision tabs
  const [mocksTab, setMocksTab] = useState<MocksTab>("mocks");
  const [revisionTab, setRevisionTab] = useState<RevisionTab>("today");
  const [activeMockQuizId, setActiveMockQuizId] = useState<string | null>(null);
  const [activeResultAttemptId, setActiveResultAttemptId] = useState<
    string | null
  >(null);

  // Filters handed to other pages
  const [pyqTopicId, setPyqTopicId] = useState<string | null>(null);
  const [pyqSubjectCode, setPyqSubjectCode] = useState<string | null>(null);
  const [insightsSubjectCode, setInsightsSubjectCode] = useState<
    string | null
  >(null);

  const goTo = useCallback((target: NavPage) => {
    if (target === "mocks") {
      setActiveMockQuizId(null);
      setActiveResultAttemptId(null);
    }
    setPage(target);
    setMobileMenuOpen(false);
  }, []);

  const toggleMobileMenu = useCallback(
    () => setMobileMenuOpen((v) => !v),
    [],
  );

  // ---- Syllabus ----
  const selectSubject = useCallback((subject: SubjectItem) => {
    setSelectedSubject(subject);
    setSelectedTopicId(subject.units[0]?.topics[0]?.id ?? null);
    setSyllabusTab("lesson");
  }, []);

  const openLesson = useCallback(
    (topicId: string) => {
      const owner = subjects.find((s) =>
        s.units.some((u) => u.topics.some((t) => t.id === topicId)),
      );
      if (owner) setSelectedSubject(owner);
      setSelectedTopicId(topicId);
      setSyllabusTab("lesson");
      setPage("syllabus");
    },
    [subjects],
  );

  // ---- PYQ / Mocks ----
  const openPyq = useCallback(
    (topicId: string | null = null, subjectCode: string | null = null) => {
      setPyqTopicId(topicId);
      setPyqSubjectCode(subjectCode);
      setPage("pyq");
    },
    [],
  );

  const startMock = useCallback((quizId: string) => {
    setActiveMockQuizId(quizId);
    setPage("mocks");
  }, []);

  const finishMock = useCallback((attemptId: string) => {
    setActiveMockQuizId(null);
    setActiveResultAttemptId(attemptId);
  }, []);

  // ---- Planner ----
  const openPlannerItem = useCallback(
    (item: PlannerNavItem) => {
      if (item.type === "LEARN" && item.topicId) openLesson(item.topicId);
      else if (item.type === "PRACTICE" && item.topicId) openPyq(item.topicId);
      else if (item.type === "REVISE") {
        setRevisionTab("today");
        setPage("revision");
      } else if (item.type === "MOCK" || item.type === "MOCK_REVIEW") {
        setMocksTab("mocks");
        goTo("mocks");
      }
    },
    [openLesson, openPyq, goTo],
  );

  // ---- Actions suggested by the AI tutor ----
  const handleTutorAction = useCallback(
    async (action: TutorAction) => {
      if (action.type === "OPEN_MISTAKES") {
        setRevisionTab("mistakes");
        setPage("revision");
      } else if (action.type === "OPEN_PLANNER") {
        setPage("planner");
      } else if (action.type === "OPEN_PYQ") {
        openPyq(null, action.subjectCode ?? null);
      } else if (action.type === "OPEN_INSIGHTS") {
        setInsightsSubjectCode(action.subjectCode ?? null);
        setPage("progress");
      } else if (action.type === "OPEN_SYLLABUS_TOPIC") {
        const list = subjects.length > 0 ? subjects : await loadSubjects();
        const res = resolveTopicFromSubjects(list, action.topicQuery);
        if (res.status === "found") {
          setNavNotice(null);
          setSelectedSubject(res.subject);
          setSelectedTopicId(res.topic.id);
          setSyllabusTab("lesson");
        } else if (res.status === "ambiguous") {
          setNavNotice(
            `Multiple topics match "${action.topicQuery}". Please choose one from GATE Syllabus.`,
          );
          setSyllabusTab("subjects");
        } else {
          setNavNotice(
            `Could not find a topic matching "${action.topicQuery}". Browse GATE Syllabus below.`,
          );
          setSyllabusTab("subjects");
        }
        setPage("syllabus");
      }
    },
    [subjects, loadSubjects, openPyq],
  );

  return {
    page,
    goTo,
    mobileMenuOpen,
    toggleMobileMenu,
    navNotice,
    dismissNotice: () => setNavNotice(null),

    syllabusTab,
    setSyllabusTab,
    selectedSubject,
    selectedTopicId,
    setSelectedTopicId,
    selectSubject,
    openLesson,

    mocksTab,
    setMocksTab,
    revisionTab,
    setRevisionTab,
    activeMockQuizId,
    activeResultAttemptId,
    clearActiveMock: () => setActiveMockQuizId(null),
    clearActiveResult: () => setActiveResultAttemptId(null),
    viewMockResult: (attemptId: string) => setActiveResultAttemptId(attemptId),
    startMock,
    finishMock,

    pyqTopicId,
    pyqSubjectCode,
    openPyq,
    insightsSubjectCode,

    openPlannerItem,
    handleTutorAction,
  };
}

export type AppNavigation = ReturnType<typeof useAppNavigation>;
