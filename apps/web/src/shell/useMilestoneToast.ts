import { useCallback, useState } from "react";
import type { MilestoneToastItem } from "../components/MilestoneToast";

export function useMilestoneToast(apiUrl: string, token: string) {
  const [item, setItem] = useState<MilestoneToastItem | null>(null);

  /** Call this with `newMilestones[0]` from any API response that returns them. */
  const show = useCallback((next: MilestoneToastItem) => setItem(next), []);

  const dismiss = useCallback(
    (id: string) => {
      setItem(null);
      fetch(`${apiUrl}/milestones/${id}/seen`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    },
    [apiUrl, token],
  );

  return { item, show, dismiss };
}
