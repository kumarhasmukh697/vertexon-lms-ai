
import { useState } from "react";
import { NavLink } from "react-router-dom";

import { logoutUser } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";


import {
  LayoutDashboard,
  BookOpen,
  Compass,
  ClipboardList,
  FileQuestion,
  BrainCircuit,
  Bell,
  Menu,
  X,
  LogOut
} from "lucide-react";

import Logo from "../common/Logo";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/student/dashboard",
    icon: LayoutDashboard
  },
  {
    label: "My Courses",
    path: "/student/courses",
    icon: BookOpen
  },
  {
    label: "Course Catalog",
    path: "/student/catalog",
    icon: Compass
  },
  {
    label: "Assignments",
    path: "/student/assignments",
    icon: ClipboardList
  },
  {
    label: "Quizzes",
    path: "/student/quizzes",
    icon: FileQuestion
  },
  {
    label: "AI Tutor",
    path: "/student/ai-tutor",
    icon: BrainCircuit
  },
  {
    label: "Notifications",
    path: "/student/notifications",
    icon: Bell
  }
];

function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = useNavigate();

  const {
    setUser,
    setAccessToken,
    setRefreshToken,
  } = useAuth();

  const handleLogout = async () => {
  try {
    await logoutUser();
  } catch (error) {
    console.error("Logout API error:", error);
  } finally {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);

    setMobileOpen(false);

    navigate("/login", { replace: true });
  }
};

  return (
    <>
      <button
        className="mobile-menu-button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu size={22} />
      </button>

      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-header">
          <Logo />

          <button
            className="sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-section-label">
          LEARNING MENU
        </div>

        <nav className="sidebar-navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help-card">
            <BrainCircuit size={22} />

            <h4>Need learning help?</h4>

            <p>
              Ask your AI Tutor to understand difficult concepts.
            </p>

            <NavLink
              to="/student/ai-tutor"
              onClick={() => setMobileOpen(false)}
            >
              Open AI Tutor
            </NavLink>
          </div>

          <button
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>

      </aside>
    </>
  );
}

export default Sidebar;
