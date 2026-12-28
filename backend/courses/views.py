from rest_framework import generics
from django.db.models import Avg, Count
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny, IsAuthenticated
from .models import Category, Course, Module, Lecture, CourseReview
from .serializers import CategorySerializer, CourseSerializer, CourseApprovalSerializer, ModuleSerializer, LectureSerializer, CourseReviewSerializer
from rest_framework.exceptions import ValidationError, PermissionDenied
from accounts.permissions import ( IsAdmin, IsInstructorOrAdmin, IsCourseOwnerOrAdmin,)


import mimetypes

from django.core import signing
from django.http import HttpResponse, StreamingHttpResponse
from django.urls import reverse
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from enrollments.models import Enrollment

from ai_tutor.services import (
    index_lecture_material,
    delete_lecture_material,
)






# Create your views here.


class CategoryListCreateView(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdmin()]

        return [AllowAny()]




class CourseListCreateView(generics.ListCreateAPIView):
    serializer_class = CourseSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsInstructorOrAdmin()]

        return [AllowAny()]

    def get_queryset(self):
        user = self.request.user

        # Admin can view all courses.
        if user.is_authenticated and (
            user.is_superuser or user.role == 'admin'
        ):
            return Course.objects.all().select_related(
                'instructor', 'category'
            ).annotate(
                average_rating=Avg('reviews__rating'),
                total_reviews=Count('reviews')
            )

        # Instructor can view all courses created by them.
        if user.is_authenticated and user.role == 'instructor':
            return Course.objects.filter(
                instructor=user
            ).select_related('instructor', 'category').annotate(
                average_rating=Avg('reviews__rating'),
                total_reviews=Count('reviews')
            )

        # Students and visitors can view approved courses only.
        return Course.objects.filter(
            status=Course.Status.APPROVED
        ).select_related('instructor', 'category').annotate(
            average_rating=Avg('reviews__rating'),
            total_reviews=Count('reviews')
        )

    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user)




class CourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CourseSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and (
            user.is_superuser or user.role == 'admin'
        ):
            return Course.objects.all()

        if user.is_authenticated and user.role == 'instructor':
            return Course.objects.filter(instructor=user)

        return Course.objects.filter(status=Course.Status.APPROVED)

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated(), IsCourseOwnerOrAdmin()]

        return [AllowAny()]





class ModuleListCreateView(generics.ListCreateAPIView):
    serializer_class = ModuleSerializer

    def get_course(self):
        return get_object_or_404( Course, id=self.kwargs['course_id'])


    def get_queryset(self):
        course = self.get_course()

        # Only show modules of approved courses
        # to users who are not the owner or an admin.
        user = self.request.user

        if user.is_authenticated and ( user.is_superuser or user.role == 'admin'):
            return Module.objects.filter(course=course)

        if user.is_authenticated and ( user.role == 'instructor' and course.instructor == user):
            return Module.objects.filter(course=course)

        return Module.objects.filter( course=course, course__status=Course.Status.APPROVED)


    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsInstructorOrAdmin()]

        return [AllowAny()]


    def perform_create(self, serializer):
        course = self.get_course()
        user = self.request.user

        if not ( user.is_superuser or user.role == 'admin' or course.instructor == user):
            raise PermissionDenied("You cannot add modules to this course.")

        if course.status != Course.Status.APPROVED and not ( user.is_superuser or user.role == 'admin'):
            raise PermissionDenied("The course must be approved before adding modules.")

        serializer.save(course=course)


class ModuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ModuleSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and ( user.is_superuser or user.role == 'admin'):
            return Module.objects.all()

        if user.is_authenticated and user.role == 'instructor':
            return Module.objects.filter(course__instructor=user)

        return Module.objects.filter(course__status=Course.Status.APPROVED)


    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated(), IsInstructorOrAdmin()]

        return [AllowAny()]


    def perform_update(self, serializer):
        module = self.get_object()
        user = self.request.user

        if not (user.is_superuser or user.role == 'admin' or module.course.instructor == user):
            raise PermissionDenied("You cannot update this module.")

        serializer.save()


    def perform_destroy(self, instance):
        user = self.request.user

        if not ( user.is_superuser or user.role == 'admin' or instance.course.instructor == user):
            raise PermissionDenied( "You cannot delete this module.")

        instance.delete()








class CourseApprovalView(generics.UpdateAPIView):
    queryset = Course.objects.all()
    serializer_class = CourseApprovalSerializer
    permission_classes = [IsAdmin]
    http_method_names = ['patch', 'options', 'head']







class LectureListCreateView(generics.ListCreateAPIView):
    serializer_class = LectureSerializer

    def get_module(self):
        return get_object_or_404( Module, id=self.kwargs['module_id'])


    def get_queryset(self):
        module = self.get_module()
        user = self.request.user

        if user.is_authenticated and (user.is_superuser or user.role == 'admin'):
            return Lecture.objects.filter(module=module)

        if user.is_authenticated and ( user.role == 'instructor' and module.course.instructor == user):
            return Lecture.objects.filter(module=module)

        return Lecture.objects.filter( module=module, module__course__status=Course.Status.APPROVED)


    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsInstructorOrAdmin()]

        return [AllowAny()]



    def perform_create(self, serializer):
        module = self.get_module()
        user = self.request.user

        if not (
            user.is_superuser
            or user.role == 'admin'
            or module.course.instructor == user
        ):
            raise PermissionDenied(
                "You cannot add lectures to this module."
            )

        if (
            module.course.status != Course.Status.APPROVED
            and not (user.is_superuser or user.role == 'admin')
        ):
            raise PermissionDenied(
                "The course must be approved before adding lectures."
            )

        lecture = serializer.save(module=module)

        try:
            index_lecture_material(lecture)
        except Exception:
            # Keep the lecture upload successful even if indexing fails.
            import logging
            logging.exception(
                "Failed to index lecture material: %s",
                lecture.id
            )



class LectureDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LectureSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and ( user.is_superuser or user.role == 'admin'):
            return Lecture.objects.all()

        if user.is_authenticated and user.role == 'instructor':
            return Lecture.objects.filter(module__course__instructor=user)

        return Lecture.objects.filter(module__course__status=Course.Status.APPROVED)


    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated(), IsInstructorOrAdmin()]

        return [AllowAny()]


    def perform_update(self, serializer):
        lecture = self.get_object()
        user = self.request.user

        if not (
            user.is_superuser
            or user.role == 'admin'
            or lecture.module.course.instructor == user
        ):
            raise PermissionDenied(
                "You cannot update this lecture."
            )

        lecture = serializer.save()

        try:
            index_lecture_material(lecture)
        except Exception:
            import logging
            logging.exception(
                "Failed to re-index lecture material: %s",
                lecture.id
            )


    def perform_destroy(self, instance):
        user = self.request.user

        if not (
            user.is_superuser
            or user.role == 'admin'
            or instance.module.course.instructor == user
        ):
            raise PermissionDenied(
                "You cannot delete this lecture."
            )

        try:
            delete_lecture_material(instance.id)
        except Exception:
            import logging
            logging.exception(
                "Failed to delete indexed lecture material: %s",
                instance.id
            )

        instance.delete()





# --------------------------------------------------
# Protected Lecture Media Access
# --------------------------------------------------

class LectureMediaAccessView(APIView):

    permission_classes = [IsAuthenticated]

    TOKEN_SALT = 'vertexon-lecture-media'

    TOKEN_MAX_AGE = 300  # 5 minutes

    def has_lecture_access(self, user, lecture):

        course = lecture.module.course

        # Admin can access all lectures.
        if user.is_superuser or user.role == 'admin':
            return True

        # Instructor can access lectures in their own course.
        if user.role == 'instructor':
            return course.instructor_id == user.id

        # Students can access approved courses only.
        if user.role == 'student':

            if course.status != Course.Status.APPROVED:
                return False

            # Enrolled students can access all lectures.
            is_enrolled = Enrollment.objects.filter(
                student=user,
                course=course
            ).exists()

            if is_enrolled:
                return True

            # Non-enrolled students can access preview lectures only.
            return lecture.is_preview

        return False

    def post(self, request, lecture_id):

        lecture = get_object_or_404(
            Lecture.objects.select_related(
                'module__course'
            ),
            id=lecture_id
        )

        if not self.has_lecture_access(request.user, lecture):
            raise PermissionDenied(
                "You do not have permission to access this lecture."
            )

        media_urls = {}

        if lecture.video:
            token = signing.dumps(
                {
                    'lecture_id': str(lecture.id),
                    'media_type': 'video',
                    'user_id': str(request.user.id),
                },
                salt=self.TOKEN_SALT
            )

            video_path = reverse(
                'lecture-video',
                kwargs={'lecture_id': lecture.id}
            )

            media_urls['video_url'] = request.build_absolute_uri(
                f"{video_path}?token={token}"
            )

        else:
            media_urls['video_url'] = None

        if lecture.pdf_material:
            token = signing.dumps(
                {
                    'lecture_id': str(lecture.id),
                    'media_type': 'pdf',
                    'user_id': str(request.user.id),
                },
                salt=self.TOKEN_SALT
            )

            pdf_path = reverse(
                'lecture-pdf',
                kwargs={'lecture_id': lecture.id}
            )

            media_urls['pdf_url'] = request.build_absolute_uri(
                f"{pdf_path}?token={token}"
            )

        else:
            media_urls['pdf_url'] = None

        return Response(
            media_urls,
            status=status.HTTP_200_OK
        )


class ProtectedLectureMediaView(APIView):

    permission_classes = []

    TOKEN_SALT = 'vertexon-lecture-media'

    TOKEN_MAX_AGE = 300

    CHUNK_SIZE = 64 * 1024

    def has_lecture_access(self, user, lecture):

        course = lecture.module.course

        if user.is_superuser or user.role == 'admin':
            return True

        if user.role == 'instructor':
            return course.instructor_id == user.id

        if user.role == 'student':

            if course.status != Course.Status.APPROVED:
                return False

            is_enrolled = Enrollment.objects.filter(
                student=user,
                course=course
            ).exists()

            if is_enrolled:
                return True

            return lecture.is_preview

        return False

    def get(self, request, lecture_id, media_type):

        token = request.query_params.get('token')

        if not token:
            return Response(
                {'detail': 'Media access token is required.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            token_data = signing.loads(
                token,
                salt=self.TOKEN_SALT,
                max_age=self.TOKEN_MAX_AGE
            )

        except signing.SignatureExpired:
            return Response(
                {'detail': 'Media access link has expired. Request a new link.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        except signing.BadSignature:
            return Response(
                {'detail': 'Invalid media access link.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if (
            token_data.get('lecture_id') != str(lecture_id)
            or token_data.get('media_type') != media_type
        ):
            return Response(
                {'detail': 'Invalid media access link.'},
                status=status.HTTP_403_FORBIDDEN
            )

      

        lecture = get_object_or_404(
            Lecture.objects.select_related(
                'module__course'
            ),
            id=lecture_id
        )

        # Verify that the original user account still exists and is active.
        User = get_user_model()

        user = User.objects.filter(
            pk=token_data.get('user_id'),
            is_active=True
        ).first()

        if not user:
            return Response(
                {'detail': 'User account is unavailable.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Recheck enrollment and lecture permissions.
        if not self.has_lecture_access(user, lecture):
            return Response(
                {'detail': 'You no longer have permission to access this media.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if media_type == 'video':
            file_field = lecture.video

        elif media_type == 'pdf':
            file_field = lecture.pdf_material

        else:
            return Response(
                {'detail': 'Invalid media type.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not file_field:
            return Response(
                {'detail': 'This lecture does not have this media file.'},
                status=status.HTTP_404_NOT_FOUND
            )

        storage = file_field.storage
        file_name = file_field.name

        file_size = storage.size(file_name)

        # Open the private file.
        file_object = storage.open(file_name, 'rb')

        # Determine the requested byte range.
        range_header = request.headers.get('Range')

        start = 0
        end = file_size - 1
        response_status = status.HTTP_200_OK

        if range_header:

            try:
                unit, range_value = range_header.split('=', 1)

                if unit.strip() != 'bytes' or ',' in range_value:
                    raise ValueError

                start_value, end_value = range_value.split('-', 1)

                if start_value:
                    start = int(start_value)
                    end = int(end_value) if end_value else file_size - 1

                else:
                    suffix_length = int(end_value)

                    if suffix_length <= 0:
                        raise ValueError

                    start = max(file_size - suffix_length, 0)
                    end = file_size - 1

                if start < 0 or end < start or start >= file_size:
                    raise ValueError

                end = min(end, file_size - 1)

                response_status = status.HTTP_206_PARTIAL_CONTENT

            except (ValueError, TypeError):
                file_object.close()

                response = HttpResponse(status=416)
                response['Content-Range'] = f'bytes */{file_size}'

                return response

        content_length = end - start + 1

        file_object.seek(start)

        def file_iterator():

            remaining = content_length

            try:
                while remaining > 0:

                    chunk = file_object.read(
                        min(self.CHUNK_SIZE, remaining)
                    )

                    if not chunk:
                        break

                    remaining -= len(chunk)

                    yield chunk

            finally:
                file_object.close()

        content_type = (
            'application/pdf'
            if media_type == 'pdf'
            else mimetypes.guess_type(file_name)[0] or 'video/mp4'
        )

        response = StreamingHttpResponse(
            file_iterator(),
            status=response_status,
            content_type=content_type
        )

        response['Accept-Ranges'] = 'bytes'
        response['Content-Length'] = str(content_length)
        response['Content-Disposition'] = 'inline'

        response['Cache-Control'] = 'private, no-store'

        if response_status == status.HTTP_206_PARTIAL_CONTENT:
            response['Content-Range'] = (
                f'bytes {start}-{end}/{file_size}'
            )

        return response







# --------------------------------------------------
# Course Reviews and Ratings
# --------------------------------------------------

class CourseReviewListCreateView(generics.ListCreateAPIView):

    serializer_class = CourseReviewSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated()]

        return [AllowAny()]

    def get_course(self):
        return get_object_or_404(
            Course,
            id=self.kwargs['course_id']
        )

    def get_queryset(self):

        course = self.get_course()
        user = self.request.user

        # Reviews of approved courses are publicly visible.
        if course.status == Course.Status.APPROVED:
            return CourseReview.objects.filter(
                course=course
            ).select_related('student', 'course')

        # Admin can view reviews of any course.
        if user.is_authenticated and (
            user.is_superuser or user.role == 'admin'
        ):
            return CourseReview.objects.filter(
                course=course
            ).select_related('student', 'course')

        # The course instructor can view reviews of their own course.
        if user.is_authenticated and (
            user.role == 'instructor'
            and course.instructor_id == user.id
        ):
            return CourseReview.objects.filter(
                course=course
            ).select_related('student', 'course')

        return CourseReview.objects.none()

    def perform_create(self, serializer):

        user = self.request.user
        course = self.get_course()

        # Only students can submit reviews.
        if user.role != 'student':
            raise PermissionDenied(
                "Only students can submit course reviews."
            )

        # Reviews are allowed only for approved courses.
        if course.status != Course.Status.APPROVED:
            raise PermissionDenied(
                "Reviews are available only for approved courses."
            )

        # Student must be enrolled in this course.
        is_enrolled = Enrollment.objects.filter(
            student=user,
            course=course
        ).exists()

        if not is_enrolled:
            raise PermissionDenied(
                "You must be enrolled in this course to submit a review."
            )

        # Prevent multiple reviews from the same student.
        if CourseReview.objects.filter(
            course=course,
            student=user
        ).exists():
            raise ValidationError(
                "You have already reviewed this course."
            )

        serializer.save(
            course=course,
            student=user
        )


class CourseReviewDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = CourseReviewSerializer

    def get_permissions(self):

        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated()]

        return [AllowAny()]

    def get_queryset(self):

        user = self.request.user

        queryset = CourseReview.objects.filter(
            course__status=Course.Status.APPROVED
        ).select_related('student', 'course')

        # Admin can view reviews of any course.
        if user.is_authenticated and (
            user.is_superuser or user.role == 'admin'
        ):
            return CourseReview.objects.all().select_related(
                'student', 'course'
            )

        # Instructors can view reviews of their own courses.
        if user.is_authenticated and user.role == 'instructor':
            return CourseReview.objects.filter(
                course__instructor=user
            ).select_related('student', 'course')

        return queryset

    def perform_update(self, serializer):

        review = self.get_object()
        user = self.request.user

        if user.role != 'student' or review.student_id != user.id:
            raise PermissionDenied(
                "You can only update your own course review."
            )

        serializer.save()

    def perform_destroy(self, instance):

        user = self.request.user

        if user.role != 'student' or instance.student_id != user.id:
            raise PermissionDenied(
                "You can only delete your own course review."
            )

        instance.delete()
