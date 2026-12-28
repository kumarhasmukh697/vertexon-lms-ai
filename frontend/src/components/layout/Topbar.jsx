

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  Bell,
  ChevronDown,
  Sun,
  Moon,
  CheckCheck,
  FileText,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Info,
  LoaderCircle,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteReadNotification,
  deleteAllReadNotifications,
} from "../../services/notificationService";

function Topbar({ title = "Dashboard" }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [deletingNotification, setDeletingNotification] = useState(null);
  const [deletingAllRead, setDeletingAllRead] = useState(false);

  const role = user?.role?.toLowerCase() || "student";

  const roleLabel =
    role.charAt(0).toUpperCase() + role.slice(1);

  const displayName =
    user?.full_name || user?.email || roleLabel;

  const avatarLetter =
    displayName.trim().charAt(0).toUpperCase() || "U";

  // Fetch unread count when Topbar loads.
  useEffect(() => {
    let active = true;

    const fetchUnreadCount = async () => {
      try {
        const count = await getUnreadNotificationCount();

        if (active) {
          setUnreadCount(count);
        }
      } catch (error) {
        console.error("Failed to fetch unread count:", error);
      }
    };

    fetchUnreadCount();

    return () => {
      active = false;
    };
  }, []);

  // Fetch notifications when the dropdown opens.
  const loadNotifications = async () => {
    setNotificationLoading(true);
    setNotificationError("");

    try {
      const [notificationData, count] = await Promise.all([
        getNotifications(),
        getUnreadNotificationCount(),
      ]);

      setNotifications(notificationData);
      setUnreadCount(count);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);

      setNotificationError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      setNotificationLoading(false);
    }
  };

  const handleNotificationToggle = () => {
    const nextState = !notificationOpen;

    setNotificationOpen(nextState);

    if (nextState) {
      loadNotifications();
    }
  };

  // Mark one notification as read and open its related page.
  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.is_read) {
        await markNotificationAsRead(notification.id);

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, is_read: true }
              : item
          )
        );

        setUnreadCount((previous) =>
          Math.max(0, previous - 1)
        );
      }

      setNotificationOpen(false);

      if (notification.link) {
        navigate(notification.link);
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  // Mark every notification as read.
  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      setNotificationError("Unable to update notifications.");
    }
  };

  // Delete one read notification.
  const handleDeleteReadNotification = async (notificationId) => {
    setDeletingNotification(notificationId);

    try {
      await deleteReadNotification(notificationId);

      setNotifications((previous) =>
        previous.filter((item) => item.id !== notificationId)
      );
    } catch (error) {
      console.error("Failed to delete notification:", error);
      setNotificationError("Unable to delete this notification.");
    } finally {
      setDeletingNotification(null);
    }
  };

  // Delete all read notifications.
  const handleDeleteAllReadNotifications = async () => {
    const hasReadNotifications = notifications.some(
      (item) => item.is_read
    );

    if (!hasReadNotifications) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete all read notifications?"
    );

    if (!confirmed) return;

    setDeletingAllRead(true);
    setNotificationError("");

    try {
      await deleteAllReadNotifications();

      setNotifications((previous) =>
        previous.filter((item) => !item.is_read)
      );
    } catch (error) {
      console.error("Failed to delete read notifications:", error);
      setNotificationError("Unable to delete read notifications.");
    } finally {
      setDeletingAllRead(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "assignment":
      case "grade":
        return <ClipboardCheck size={19} />;

      case "quiz":
        return <GraduationCap size={19} />;

      case "lecture":
        return <BookOpen size={19} />;

      case "course":
        return <FileText size={19} />;

      default:
        return <Info size={19} />;
    }
  };

  const formatNotificationTime = (dateValue) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const hasReadNotifications = notifications.some(
    (item) => item.is_read
  );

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

        {/* Theme Toggle */}
        <button
          type="button"
          className="topbar-icon-button theme-toggle-button"
          onClick={toggleTheme}
          aria-label={
            theme === "light"
              ? "Switch to dark theme"
              : "Switch to light theme"
          }
          title={
            theme === "light"
              ? "Switch to dark theme"
              : "Switch to light theme"
          }
        >
          {theme === "light" ? (
            <Moon size={20} />
          ) : (
            <Sun size={20} />
          )}
        </button>

        {/* Notifications */}
        <div className="notification-wrapper">
          <button
            type="button"
            className="topbar-icon-button notification-button"
            onClick={handleNotificationToggle}
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationOpen}
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="notification-dropdown">
              <div className="notification-dropdown-header">
                <div>
                  <h3>Notifications</h3>

                  <p>
                    {unreadCount} unread notification
                    {unreadCount !== 1 ? "s" : ""}
                  </p>
                </div>

                <div className="notification-header-actions">
                  {hasReadNotifications && (
                    <button
                      type="button"
                      className="notification-clear-read"
                      onClick={handleDeleteAllReadNotifications}
                      disabled={deletingAllRead}
                      title="Delete all read notifications"
                    >
                      {deletingAllRead ? (
                        <LoaderCircle
                          size={15}
                          className="notification-spinner"
                        />
                      ) : (
                        <Trash2 size={15} />
                      )}
                      Clear read
                    </button>
                  )}

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notification-mark-all"
                      onClick={handleMarkAllRead}
                    >
                      <CheckCheck size={15} />
                      Mark all read
                    </button>
                  )}
                </div>
              </div>

              <div className="notification-dropdown-body">
                {notificationLoading ? (
                  <div className="notification-feedback">
                    <LoaderCircle
                      size={23}
                      className="notification-spinner"
                    />
                    <span>Loading notifications...</span>
                  </div>
                ) : notificationError ? (
                  <div className="notification-feedback notification-error">
                    {notificationError}

                    <button
                      type="button"
                      onClick={loadNotifications}
                    >
                      Try again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={28} />
                    <strong>No notifications yet</strong>
                    <span>
                      We'll let you know when something happens.
                    </span>
                  </div>
                ) : (
                  notifications.slice(0, 8).map((notification) => (
                    <div
                      key={notification.id}
                      className={`notification-item ${
                        notification.is_read
                          ? ""
                          : "notification-item-unread"
                      }`}
                    >
                      <button
                        type="button"
                        className="notification-item-main"
                        onClick={() =>
                          handleNotificationClick(notification)
                        }
                      >
                        <div className="notification-item-icon">
                          {getNotificationIcon(
                            notification.notification_type
                          )}
                        </div>

                        <div className="notification-item-content">
                          <strong>{notification.title}</strong>

                          <p>{notification.message}</p>

                          <span>
                            {formatNotificationTime(
                              notification.created_at
                            )}
                          </span>
                        </div>

                        {!notification.is_read && (
                          <span className="notification-unread-indicator" />
                        )}
                      </button>

                      {/* Delete button appears only for read notifications. */}
                      {notification.is_read && (
                        <button
                          type="button"
                          className="notification-delete-button"
                          onClick={() =>
                            handleDeleteReadNotification(notification.id)
                          }
                          disabled={
                            deletingNotification === notification.id ||
                            deletingAllRead
                          }
                          aria-label="Delete notification"
                          title="Delete notification"
                        >
                          {deletingNotification === notification.id ? (
                            <LoaderCircle
                              size={17}
                              className="notification-spinner"
                            />
                          ) : (
                            <Trash2 size={17} />
                          )}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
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
