import logging

from django.db import transaction

from .models import AIMessage
from .services import ask_ai_tutor


from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, ValidationError

from courses.models import Course
from enrollments.models import Enrollment

from .models import AIConversation
from .serializers import (
    AIConversationSerializer,
    AIConversationDetailSerializer,
    AIConversationCreateSerializer,
    AIMessageSerializer,
    AIAskQuestionSerializer
)

logger = logging.getLogger(__name__)


class AIConversationListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != "student":
            raise PermissionDenied(
                "Only students can access the AI Tutor."
            )

        conversations = (
            AIConversation.objects
            .filter(student=request.user)
            .select_related("course")
        )

        serializer = AIConversationSerializer(
            conversations,
            many=True
        )

        return Response(serializer.data)

    def post(self, request):

        if request.user.role != "student":
            raise PermissionDenied(
                "Only students can create AI Tutor conversations."
            )

        input_serializer = AIConversationCreateSerializer(
            data=request.data
        )

        input_serializer.is_valid(raise_exception=True)

        course_id = input_serializer.validated_data["course_id"]

        title = input_serializer.validated_data.get(
            "title",
            "New Conversation"
        )

        # Verify that the course exists.
        course = get_object_or_404(
            Course,
            id=course_id
        )

        # Verify that the student is enrolled in this course.
        # Both active and completed enrollments are allowed.
        enrollment_exists = Enrollment.objects.filter(
            student=request.user,
            course=course
        ).exists()

        if not enrollment_exists:
            raise PermissionDenied(
                "You must be enrolled in this course to use its AI Tutor."
            )

        conversation = AIConversation.objects.create(
            student=request.user,
            course=course,
            title=title
        )

        serializer = AIConversationSerializer(conversation)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class AIConversationDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get_conversation(self, request, conversation_id):

        if request.user.role != "student":
            raise PermissionDenied(
                "Only students can access AI Tutor conversations."
            )

        return get_object_or_404(
            AIConversation.objects.select_related(
                "course"
            ).prefetch_related(
                "messages"
            ),
            id=conversation_id,
            student=request.user
        )

    def get(self, request, conversation_id):

        conversation = self.get_conversation(
            request,
            conversation_id
        )

        serializer = AIConversationDetailSerializer(
            conversation
        )

        return Response(serializer.data)

    def delete(self, request, conversation_id):

        conversation = self.get_conversation(
            request,
            conversation_id
        )

        conversation.delete()

        return Response(
            {
                "message": "Conversation deleted successfully."
            },
            status=status.HTTP_200_OK
        )


class AIConversationMessageListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, conversation_id):

        if request.user.role != "student":
            raise PermissionDenied(
                "Only students can access AI Tutor messages."
            )

        conversation = get_object_or_404(
            AIConversation,
            id=conversation_id,
            student=request.user
        )

        messages = conversation.messages.all()

        serializer = AIMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)





class AIAskQuestionView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, conversation_id):

        if request.user.role != "student":
            raise PermissionDenied(
                "Only students can use the AI Tutor."
            )

        # Validate the student's question.
        input_serializer = AIAskQuestionSerializer(
            data=request.data
        )

        input_serializer.is_valid(raise_exception=True)

        question = input_serializer.validated_data["question"]

        # Get only the conversation belonging to this student.
        conversation = get_object_or_404(
            AIConversation.objects.select_related("course"),
            id=conversation_id,
            student=request.user
        )

        # Recheck enrollment before accessing course material.
        enrollment_exists = Enrollment.objects.filter(
            student=request.user,
            course=conversation.course
        ).exists()

        if not enrollment_exists:
            raise PermissionDenied(
                "You are not enrolled in this course."
            )

        # Retrieve recent messages for conversational context.
        previous_messages = list(
            conversation.messages.order_by("-created_at")[:8]
        )

        previous_messages.reverse()

        conversation_history = [
            {
                "role": message.role,
                "content": message.content
            }
            for message in previous_messages
        ]

        # Call the existing RAG pipeline.
        try:
            result = ask_ai_tutor(
                question=question,
                course_id=conversation.course.id,
                conversation_history=conversation_history
            )

        except Exception:
            logger.exception(
                "AI Tutor generation failed for conversation %s",
                conversation.id
            )

            return Response(
                {
                    "error": (
                        "The AI Tutor is temporarily unavailable. "
                        "Please try again."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Save the question and answer only after generation succeeds.
        with transaction.atomic():

            student_message = AIMessage.objects.create(
                conversation=conversation,
                role=AIMessage.Role.STUDENT,
                content=question
            )

            assistant_message = AIMessage.objects.create(
                conversation=conversation,
                role=AIMessage.Role.ASSISTANT,
                content=result["answer"],
                sources=result["sources"],
                model_name=result["model"] or "",
                total_tokens=result["total_tokens"]
            )

            # Use the first question as the conversation title.
            has_previous_questions = conversation.messages.filter(
                role=AIMessage.Role.STUDENT
            ).exclude(id=student_message.id).exists()

            if not has_previous_questions:
                conversation.title = question[:200]

            conversation.save()

        return Response(
            {
                "conversation_id": str(conversation.id),
                "question": AIMessageSerializer(student_message).data,
                "answer": AIMessageSerializer(assistant_message).data
            },
            status=status.HTTP_200_OK
        )
