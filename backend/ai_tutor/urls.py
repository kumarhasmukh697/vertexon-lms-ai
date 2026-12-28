
from django.urls import path

from .views import (
    AIConversationListCreateView,
    AIConversationDetailView,
    AIConversationMessageListView,
    AIAskQuestionView,
)

urlpatterns = [
    path(
        "conversations/",
        AIConversationListCreateView.as_view(),
        name="ai-conversation-list-create"
    ),

    path(
        "conversations/<uuid:conversation_id>/",
        AIConversationDetailView.as_view(),
        name="ai-conversation-detail"
    ),

    path(
        "conversations/<uuid:conversation_id>/messages/",
        AIConversationMessageListView.as_view(),
        name="ai-conversation-messages"
    ),

    path(
        "conversations/<uuid:conversation_id>/ask/",
        AIAskQuestionView.as_view(),
        name="ai-ask-question"
    ),
]
