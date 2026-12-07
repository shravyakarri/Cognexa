import { useCallback, useState } from "react";

export interface SubjectItem {
  id: string;
  name: string;
  code: string;
  units: Array<{
    id: string;
    name: string;
    topics: Array<{ id: string; name: string }>;
  }>;
}

export function useSubjects(apiUrl: string) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(false);

  /** Fetches the CS syllabus tree. Returns the list so callers can use it immediately. */
  const load = useCallback(async (): Promise<SubjectItem[]> => {
    setLoading(true);
    try {
      const r = await fetch(`${apiUrl}/syllabus/branches/CS/tree`);
      if (!r.ok) return [];
      const branch = await r.json();
      const list: SubjectItem[] =
        branch?.syllabusVersions?.[0]?.subjects ?? [];
      if (list.length > 0) setSubjects(list);
      return list;
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  return { subjects, loading, load };
}
