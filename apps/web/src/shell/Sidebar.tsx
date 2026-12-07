import { CognexaLogo } from "../components";
import {
  ADMIN_NAV,
  MAIN_NAV,
  canUseAdmin,
  type NavItem,
  type NavPage,
} from "./navigation";

interface SidebarProps {
  page: NavPage;
  mobileOpen: boolean;
  tutorOpen: boolean;
  userName: string;
  userRole: string;
  onNavigate: (page: NavPage) => void;
  onToggleTutor: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  page,
  mobileOpen,
  tutorOpen,
  userName,
  userRole,
  onNavigate,
  onToggleTutor,
  onSignOut,
}: SidebarProps) {
  const renderItem = (item: NavItem) => (
    <button
      key={item.page}
      type="button"
      className={`nav-btn ${page === item.page ? "active" : ""}`}
      onClick={() => onNavigate(item.page)}
    >
      <span>{item.icon}</span> {item.label}
    </button>
  );

  return (
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 8px 24px",
        }}
      >
        <CognexaLogo size={34} animated={false} />
        <div>
          <div className="brand-name" style={{ fontSize: 18 }}>
            cognexa
          </div>
          <div className="brand-sub">GATE CSE Companion</div>
        </div>
      </div>

      <div className="nav-label">GATE PREPARATION</div>
      <nav className="nav-list" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-btn ${tutorOpen ? "active" : ""}`}
          onClick={onToggleTutor}
        >
          <span>✦</span> Ask Cognexa
        </button>
        {MAIN_NAV.map(renderItem)}
      </nav>

      {canUseAdmin(userRole) && (
        <>
          <div className="nav-label">ADMIN STUDIO</div>
          <nav className="nav-list" aria-label="Admin Studio">
            {ADMIN_NAV.map(renderItem)}
          </nav>
        </>
      )}

      <div style={{ marginTop: "auto" }}>
        <div
          style={{
            borderTop: "1px solid var(--color-border-default)",
            paddingTop: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <strong style={{ display: "block", fontSize: 13 }}>
              {userName}
            </strong>
            <small style={{ color: "var(--color-text-muted)" }}>GATE CSE</small>
          </div>
          <button
            type="button"
            className="btn ghost"
            style={{ padding: "6px 10px", fontSize: 12 }}
            onClick={onSignOut}
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
