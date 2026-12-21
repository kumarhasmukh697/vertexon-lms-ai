
import { Search, Bell, ChevronDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function Topbar({ title = "Dashboard" }) {
  const { user } = useAuth();

  const role = user?.role?.toLowerCase() || "student";

  const roleLabel =
    role.charAt(0).toUpperCase() + role.slice(1);

  const displayName =
    user?.full_name || user?.email || roleLabel;

  const avatarLetter =
    displayName.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h2>{title}</h2>

        <p>
          {role === "instructor"
            ? "Welcome back! Manage your courses and support your learners."
            : "Welcome back! Continue your learning journey."}
        </p>
      </div>

      <div className="topbar-actions">
        <div className="topbar-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search anything..."
          />
        </div>

        <button
          className="topbar-icon-button"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        <button className="profile-button">
          <div className="profile-avatar">
            {avatarLetter}
          </div>

          <div className="profile-info">
            <strong>{displayName}</strong>
            <span>{roleLabel} Account</span>
          </div>

          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  );
}

export default Topbar;