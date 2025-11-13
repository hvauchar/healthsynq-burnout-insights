import { useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/ge-logo.svg";

export function AppLayout() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleClick(event: MouseEvent) {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) {
        return;
      }
      if (menuButtonRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
  };

  const handleNavigateEmployee = () => {
    setMenuOpen(false);
    navigate("/employee");
  };

  const handleNavigateManager = () => {
    setMenuOpen(false);
    navigate("/manager");
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="brand">
          <img src={logo} alt="GE Healthcare" className="brand-logo" />
        </div>
        {auth ? (
          <div className="nav-session">
            <div className="nav-session__details">
              <span className="nav-session__name">{auth.profile.demographics.name}</span>
              <span className="nav-session__persona">{auth.profile.persona}</span>
            </div>
            <div className="nav-menu">
              <button
                type="button"
                className={`menu-button${menuOpen ? " menu-button--open" : ""}`}
                aria-haspopup="true"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                ref={menuButtonRef}
              >
                <span className="visually-hidden">Open menu</span>
                <span className="menu-button__icon" aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="nav-menu__dropdown" role="menu" ref={menuRef}>
                  <button type="button" className="nav-menu__item" role="menuitem" onClick={handleNavigateEmployee}>
                    <span className="nav-menu__icon" aria-hidden="true">
                      <svg viewBox="0 0 20 20" focusable="false">
                        <path
                          d="M3 9.5 9.5 3l6.5 6.5M5.5 7v10h9V7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="nav-menu__label">Employee dashboard</span>
                  </button>
                  {auth.role === "manager" && (
                    <button type="button" className="nav-menu__item" role="menuitem" onClick={handleNavigateManager}>
                      <span className="nav-menu__icon" aria-hidden="true">
                        <svg viewBox="0 0 20 20" focusable="false">
                          <path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3z" fill="currentColor" />
                          <path d="M11 11h6v6h-6z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className="nav-menu__label">Manage</span>
                    </button>
                  )}
                  <button type="button" className="nav-menu__item" role="menuitem" onClick={handleLogout}>
                    <span className="nav-menu__icon" aria-hidden="true">
                      <svg viewBox="0 0 20 20" focusable="false">
                        <path
                          d="M11.5 4.5V3a1 1 0 0 0-1-1h-6A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h6a1 1 0 0 0 1-1v-1.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9 10h8m0 0-2.4-2.4M17 10l-2.4 2.4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="nav-menu__label">Sign out</span>
                  </button>
                </div>
              )}
            </div>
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
