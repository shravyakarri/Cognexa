import { API_URL } from "./config";
import { AuthPage } from "./pages/AuthPage";
import { AppShell } from "./shell/AppShell";
import { useAuth } from "./shell/useAuth";

// Re-exported so existing `import { NavPage } from "./App"` lines keep working.
export type { NavPage } from "./shell/navigation";

export default function App() {
  const { token, userName, userRole, login, logout } = useAuth();

  if (!token) {
    return <AuthPage apiUrl={API_URL} onAuthSuccess={login} />;
  }

  return (
    <AppShell
      apiUrl={API_URL}
      token={token}
      userName={userName}
      userRole={userRole}
      onSignOut={logout}
    />
  );
}
