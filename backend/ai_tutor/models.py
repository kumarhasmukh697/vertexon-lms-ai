import uuid

from django.db import models
from django.conf import settings


class AIConversation(models.Model):

    id = models.UUIDField( primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey( settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_conversations")
    course = models.ForeignKey( "courses.Course", on_delete=models.CASCADE, related_name="ai_conversations")
    title = models.CharField( max_length=200, default="New Conversation")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.student} - {self.course.title} - {self.title}"




class AIMessage(models.Model):

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        ASSISTANT = "assistant", "Assistant"

    id = models.UUIDField( primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey( AIConversation, on_delete=models.CASCADE, related_name="messages")
    role = models.CharField( max_length=20, choices=Role.choices)
    content = models.TextField()
    sources = models.JSONField(default=list, blank=True)
    model_name = models.CharField( max_length=100, blank=True)
    total_tokens = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.role} - {self.conversation.title}"
