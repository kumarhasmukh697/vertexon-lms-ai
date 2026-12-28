from django.urls import path
from .views import (
    NotificationListView, UnreadNotificationCountView,
    MarkNotificationReadView, MarkAllNotificationsReadView, DeleteReadNotificationView,
    DeleteAllReadNotificationsView )




urlpatterns = [

    path('', NotificationListView.as_view(), name='notification-list'),
    path( 'unread-count/', UnreadNotificationCountView.as_view(), name='unread-notification-count'),
    path('<uuid:notification_id>/read/', MarkNotificationReadView.as_view(), name='mark-notification-read'),
    path( 'read-all/', MarkAllNotificationsReadView.as_view(), name='mark-all-notifications-read'),
    path('<uuid:notification_id>/delete/', DeleteReadNotificationView.as_view(), name='delete-read-notification'),
    path('delete-read/', DeleteAllReadNotificationsView.as_view(), name='delete-all-read-notifications'),
]
