import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/ge-logo.svg";

const NAV_LINKS = [
  { to: "/", label: "Overview", end: true },
  { to: "/employee", label: "Employee" },
  { to: "/manager", label: "Manager" },
  { to: "/organization", label: "Organization" },
];

export function AppLayout() {
  const { auth, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="brand">
          <img src={logo} alt="GE Healthcare" className="brand-logo" />
        </div>
        <nav className="nav-links">
          {NAV_LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={Boolean(end)}
              className={({ isActive }: { isActive: boolean }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        {auth ? (
          <div className="nav-session">
            <div className="nav-session__details">
              <span className="nav-session__name">{auth.profile.demographics.name}</span>
              <span className="nav-session__persona">{auth.profile.persona}</span>
            </div>
            <button type="button" className="button button--ghost" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        ) : (
          <span className="nav-session__hint">Employee login required</span>
        )}
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
