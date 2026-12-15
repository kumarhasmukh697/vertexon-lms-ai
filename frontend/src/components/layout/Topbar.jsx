
import { Search, Bell, ChevronDown } from "lucide-react";

function Topbar({ title = "Dashboard" }) {
  return (
    <header className="topbar">

      <div className="topbar-title">
        <h2>{title}</h2>
        <p>Welcome back! Continue your learning journey.</p>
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
          <div className="profile-avatar">S</div>

          <div className="profile-info">
            <strong>Student</strong>
            <span>Student Account</span>
          </div>

          <ChevronDown size={16} />
        </button>

      </div>

    </header>
  );
}

export default Topbar;
