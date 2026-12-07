import { ThemeToggle } from "../theme/ThemeToggle";
import { PAGE_LABELS, type NavPage } from "./navigation";

export function Topbar({
  page,
  onToggleMenu,
}: {
  page: NavPage;
  onToggleMenu: () => void;
}) {
  return (
    <header className="topbar">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          color: "var(--color-text-secondary)",
          fontSize: 13,
        }}
      >
        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation"
          onClick={onToggleMenu}
        >
          ☰
        </button>
        <span>
          Workspace{" "}
          <span style={{ padding: "0 6px", color: "var(--color-text-muted)" }}>
            /
          </span>
          <strong style={{ color: "var(--color-text-primary)" }}>
            {PAGE_LABELS[page]}
          </strong>
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <ThemeToggle />
      </div>
    </header>
  );
}
