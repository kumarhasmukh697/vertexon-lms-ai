from rest_framework import serializers

from .models import AIConversation, AIMessage


class AIMessageSerializer(serializers.ModelSerializer):

    class Meta:
        model = AIMessage
        fields = [
            "id",
            "role",
            "content",
            "sources",
            "model_name",
            "total_tokens",
            "created_at",
        ]
        read_only_fields = fields


class AIConversationSerializer(serializers.ModelSerializer):

    course_title = serializers.CharField(
        source="course.title",
        read_only=True
    )

    class Meta:
        model = AIConversation
        fields = [
            "id",
            "course",
            "course_title",
            "title",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class AIConversationDetailSerializer(AIConversationSerializer):

    messages = AIMessageSerializer(many=True, read_only=True)

    class Meta(AIConversationSerializer.Meta):
        fields = AIConversationSerializer.Meta.fields + ["messages"]


class AIConversationCreateSerializer(serializers.Serializer):

    course_id = serializers.UUIDField()

    title = serializers.CharField(
        max_length=200,
        required=False,
        allow_blank=False
    )





class AIAskQuestionSerializer(serializers.Serializer):

    question = serializers.CharField(
        max_length=5000,
        trim_whitespace=True
    )

    def validate_question(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Please enter a question."
            )

        return value.strip()
