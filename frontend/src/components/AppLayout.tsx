import { NavLink, Outlet } from "react-router-dom";
import logo from "../assets/ge-logo.svg";

const NAV_LINKS = [
  { to: "/", label: "Overview", end: true },
  { to: "/employee", label: "Employee" },
  { to: "/manager", label: "Manager" },
  { to: "/organization", label: "Organization" },
];

export function AppLayout() {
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
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
