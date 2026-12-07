import { lazy, Suspense } from "react";
import { CognexaLoader } from "../../components";
import type { AdminPage as AdminPageId } from "../navigation";

// Lazy: students never download the admin bundle.
const AdminStudio = lazy(() =>
  import("../../admin/AdminStudio").then((m) => ({ default: m.AdminStudio })),
);

interface Props {
  apiUrl: string;
  token: string;
  userRole: string;
  page: AdminPageId;
}

export function AdminPage({ apiUrl, token, userRole, page }: Props) {
  return (
    <Suspense
      fallback={<CognexaLoader size={36} label="Loading Admin Studio..." />}
    >
      <AdminStudio
        apiUrl={apiUrl}
        token={token}
        userRole={userRole}
        activeTab={page}
      />
    </Suspense>
  );
}
