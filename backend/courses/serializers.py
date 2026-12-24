from rest_framework import serializers
from .models import Category, Course, Module, Lecture, CourseReview





class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'description']




class CourseSerializer(serializers.ModelSerializer):
    instructor_name = serializers.CharField( source='instructor.full_name', read_only=True)
    category_name = serializers.CharField( source='category.name', read_only=True)

    average_rating = serializers.FloatField(read_only=True)
    total_reviews = serializers.IntegerField(read_only=True)

    class Meta:
        model = Course
        fields = [ 'id', 'instructor', 'instructor_name', 'category', 'category_name', 'title',
            'description', 'thumbnail', 'difficulty', 'price', 'status', 'created_at', 'updated_at',
            'average_rating', 'total_reviews', 'created_at', 'updated_at'
        ]

        read_only_fields = [ 'id', 'instructor', 'instructor_name', 'category_name', 'status', 'average_rating', 'total_reviews', 'created_at', 'updated_at',]







# This ensures the admin can only set the status to approved or rejected through this API.
class CourseApprovalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ['id', 'title', 'status']
        read_only_fields = ['id', 'title']

    def validate_status(self, value):
        if value not in [
            Course.Status.APPROVED,
            Course.Status.REJECTED
        ]:
            raise serializers.ValidationError(
                "Status must be approved or rejected."
            )
        return value









class ModuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Module
        fields = [ 'id', 'course', 'title', 'description', 'order', 'created_at',]
        read_only_fields = ['id', 'course', 'created_at']





class LectureSerializer(serializers.ModelSerializer):

    video = serializers.FileField( write_only=True, required=False, allow_null=True)
    pdf_material = serializers.FileField( write_only=True, required=False, allow_null=True)
    has_video = serializers.SerializerMethodField()
    has_pdf_material = serializers.SerializerMethodField()


    class Meta:
        model = Lecture
        fields = [ 'id', 'module', 'title', 'description', 'video',
            'pdf_material', 'has_video', 'has_pdf_material', 'transcript',
            'duration_seconds','order','is_preview','created_at',
        ]

        read_only_fields = [ 'id', 'module', 'created_at', 'has_video', 'has_pdf_material',]

    def get_has_video(self, obj):
        return bool(obj.video)

    def get_has_pdf_material(self, obj):
        return bool(obj.pdf_material)








class CourseReviewSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='student.full_name',
        read_only=True
    )

    class Meta:
        model = CourseReview

        fields = [
            'id',
            'course',
            'student',
            'student_name',
            'rating',
            'comment',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'course',
            'student',
            'student_name',
            'created_at',
            'updated_at',
        ]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )

        return value
