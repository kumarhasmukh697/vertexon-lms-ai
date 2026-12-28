
import api from "./api";

// Fetch all notifications belonging to the logged-in user.
export const getNotifications = async () => {
  const response = await api.get("notifications/");

  // Supports both paginated and non-paginated DRF responses.
  return response.data.results ?? response.data;
};

// Fetch unread notification count.
export const getUnreadNotificationCount = async () => {
  const response = await api.get(
    "notifications/unread-count/"
  );

  return response.data.unread_count;
};

// Mark an individual notification as read.
export const markNotificationAsRead = async (notificationId) => {
  const response = await api.patch(
    `notifications/${notificationId}/read/`
  );

  return response.data;
};

// Mark all notifications as read.
export const markAllNotificationsAsRead = async () => {
  const response = await api.post(
    "notifications/read-all/"
  );

  return response.data;
};




// Delete one read notification.
export const deleteReadNotification = async (notificationId) => {
  const response = await api.delete(
    `notifications/${notificationId}/delete/`
  );
  return response.data;
};

// Delete all read notifications.
export const deleteAllReadNotifications = async () => {
  const response = await api.delete("notifications/delete-read/");
  return response.data;
};