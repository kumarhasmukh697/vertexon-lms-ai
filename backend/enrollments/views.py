import uuid
import razorpay
import logging
from django.conf import settings
from rest_framework.exceptions import APIException


from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction

import json

from rest_framework.permissions import AllowAny
from rest_framework.parsers import JSONParser

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError, PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from courses.models import Course, Lecture

from .models import Enrollment, LectureProgress, Payment
from .payment_service import complete_course_payment
from .serializers import ( EnrollmentSerializer, LectureProgressSerializer,)

from gamification.services import ( award_points, update_learning_streak,)

from gamification.models import PointTransaction
from .razorpay_service import create_razorpay_order, verify_razorpay_payment_signature, fetch_razorpay_payment, verify_razorpay_webhook_signature





class CourseEnrollmentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, course_id):

        if request.user.role != 'student':
            raise PermissionDenied( "Only students can enroll in courses.")

        course = get_object_or_404( Course, id=course_id, status=Course.Status.APPROVED)

        # Payment integration is not implemented yet.
        if course.price > 0:
            raise ValidationError( "Payment is required before enrolling in this course.")


        if Enrollment.objects.filter( student=request.user, course=course).exists():
            raise ValidationError( "You are already enrolled in this course.")

        enrollment = Enrollment.objects.create( student=request.user, course=course)
        serializer = EnrollmentSerializer(enrollment)

        return Response( serializer.data, status=status.HTTP_201_CREATED)





class MyEnrollmentsView(generics.ListAPIView):

    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != 'student':
            raise PermissionDenied( "Only students can view their enrollments.")

        return Enrollment.objects.filter(student=self.request.user).select_related('course').prefetch_related( 'lecture_progress')





class CreatePaymentOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, course_id):

        if request.user.role != 'student':
            raise PermissionDenied(
                "Only students can purchase courses."
            )

        course = get_object_or_404(
            Course,
            id=course_id,
            status=Course.Status.APPROVED
        )

        # Paid courses only.
        if course.price <= 0:
            raise ValidationError(
                "This is a free course. Use the normal enrollment endpoint."
            )

        # Prevent purchasing an already enrolled course.
        if Enrollment.objects.filter(
            student=request.user,
            course=course
        ).exists():
            raise ValidationError(
                "You are already enrolled in this course."
            )

        # Generate a payment UUID before creating the Razorpay order.
        payment_id = uuid.uuid4()

        try:

            # Create the Razorpay order using the database course price.
            order_data = {
                "amount": int(course.price * 100),
                "currency": "INR",
                "receipt": str(payment_id),
                "notes": {
                    "payment_id": str(payment_id),
                    "course_id": str(course.id),
                    "student_id": str(request.user.id),
                }
            }

            from .razorpay_service import get_razorpay_client

            client = get_razorpay_client()

            razorpay_order = client.order.create(
                data=order_data
            )

            # Save the payment record after Razorpay creates the order.
            payment = Payment.objects.create(
                id=payment_id,
                student=request.user,
                course=course,
                amount=course.price,
                currency="INR",
                razorpay_order_id=razorpay_order["id"],
                status=Payment.Status.PENDING
            )

        except Exception:
            logging.exception("Failed to create Razorpay order.")

            raise APIException(
                "Unable to initiate payment. Please try again."
            )

        return Response(
            {
                "payment_id": str(payment.id),
                "razorpay_key_id": __import__("os").getenv(
                    "RAZORPAY_KEY_ID"
                ),
                "razorpay_order_id": payment.razorpay_order_id,
                "amount": razorpay_order["amount"],
                "currency": razorpay_order["currency"],
                "course_title": course.title,
            },
            status=status.HTTP_201_CREATED
        )




class VerifyPaymentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.role != 'student':
            raise PermissionDenied(
                "Only students can verify course payments."
            )

        razorpay_payment_id = request.data.get(
            'razorpay_payment_id'
        )
        razorpay_order_id = request.data.get(
            'razorpay_order_id'
        )
        razorpay_signature = request.data.get(
            'razorpay_signature'
        )

        if not all([
            razorpay_payment_id,
            razorpay_order_id,
            razorpay_signature
        ]):
            raise ValidationError(
                "All Razorpay payment details are required."
            )

        try:
            # Find the order belonging to the logged-in student.
            payment = Payment.objects.get(
                razorpay_order_id=razorpay_order_id,
                student=request.user
            )

            # Verify the Razorpay Checkout signature.
            verify_razorpay_payment_signature(
                payment.razorpay_order_id,
                razorpay_payment_id,
                razorpay_signature
            )

            # Fetch the actual payment status from Razorpay.
            razorpay_payment = fetch_razorpay_payment(
                razorpay_payment_id
            )

            # Complete payment and create enrollment.
            payment, enrollment = complete_course_payment(
                payment.id,
                razorpay_payment
            )

            return Response(
                {
                    "message": "Payment verified and enrollment successful.",
                    "payment_status": payment.status,
                    "enrollment_id": str(enrollment.id),
                    "course_title": payment.course.title,
                },
                status=status.HTTP_200_OK
            )

        except Payment.DoesNotExist:
            raise ValidationError(
                "Payment order not found for this student."
            )

        except razorpay.errors.SignatureVerificationError:
            raise ValidationError(
                "Invalid payment signature."
            )

        except ValueError as error:
            raise ValidationError(str(error))




class RazorpayWebhookView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]

    def post(self, request):

        # Read the original request body for signature verification.
        webhook_body = request.body

        webhook_signature = request.headers.get(
            "X-Razorpay-Signature"
        )

        if not webhook_signature:
            return Response(
                {"detail": "Missing webhook signature."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify the webhook before trusting its contents.
        try:
            verify_razorpay_webhook_signature(
                webhook_body,
                webhook_signature
            )
        except Exception:
            logging.exception("Razorpay webhook signature verification failed.")

            return Response(
                {"detail": "Invalid webhook signature."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            payload = json.loads(webhook_body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            return Response(
                {"detail": "Invalid webhook payload."},
                status=status.HTTP_400_BAD_REQUEST
            )

        event = payload.get("event")
        payment_entity = (
            payload.get("payload", {})
            .get("payment", {})
            .get("entity", {})
        )

        if event not in ("payment.captured", "payment.failed"):
            return Response(
                {"message": "Event ignored."},
                status=status.HTTP_200_OK
            )

        razorpay_order_id = payment_entity.get("order_id")

        if not razorpay_order_id:
            return Response(
                {"message": "No order ID found. Event ignored."},
                status=status.HTTP_200_OK
            )

        try:
            payment = Payment.objects.get(
                razorpay_order_id=razorpay_order_id
            )
        except Payment.DoesNotExist:
            logging.warning(
                "Webhook received for unknown Razorpay order: %s",
                razorpay_order_id
            )

            return Response(
                {"message": "Payment order not found."},
                status=status.HTTP_200_OK
            )

        try:
            if event == "payment.captured":

                payment, enrollment = complete_course_payment(
                    payment.id,
                    payment_entity
                )

                logging.info(
                    "Webhook completed payment %s and enrollment %s",
                    payment.id,
                    enrollment.id
                )

                return Response(
                    {"message": "Payment and enrollment completed."},
                    status=status.HTTP_200_OK
                )

            if event == "payment.failed":

                with transaction.atomic():

                    payment = Payment.objects.select_for_update().get(
                        id=payment.id
                    )

                    # Never downgrade a successful payment.
                    if payment.status != Payment.Status.PAID:

                        payment.status = Payment.Status.FAILED

                        payment.failure_reason = (
                            payment_entity.get("error_description")
                            or payment_entity.get("error_reason")
                            or "Payment failed."
                        )

                        payment.save(
                            update_fields=[
                                "status",
                                "failure_reason"
                            ]
                        )

                return Response(
                    {"message": "Payment failure recorded."},
                    status=status.HTTP_200_OK
                )

        except Exception:
            logging.exception(
                "Error processing Razorpay webhook for order %s",
                razorpay_order_id
            )

            # A server error allows Razorpay to retry delivery.
            return Response(
                {"detail": "Webhook processing failed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class LectureProgressView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, lecture_id):

        if request.user.role != 'student':
            raise PermissionDenied("Only students can update learning progress.")

        lecture = get_object_or_404(
            Lecture.objects.select_related( 'module__course'),
            id=lecture_id,
            module__course__status=Course.Status.APPROVED
        )

        enrollment = get_object_or_404( Enrollment, student=request.user, course=lecture.module.course)

        if enrollment.status == Enrollment.Status.COMPLETED:
            raise ValidationError("This course has already been completed.")

        serializer = LectureProgressSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        progress, created = LectureProgress.objects.get_or_create( enrollment=enrollment, lecture=lecture,
        defaults={
            **serializer.validated_data,
            'completed_at': ( timezone.now() if serializer.validated_data.get('is_completed', False) else None)
        }
        )

        if not created:
            new_watched_seconds = serializer.validated_data.get('watched_seconds', progress.watched_seconds)
            new_is_completed = serializer.validated_data.get('is_completed', progress.is_completed)
            progress.watched_seconds = max( progress.watched_seconds, new_watched_seconds)

            progress.is_completed = new_is_completed

            progress.completed_at = ( timezone.now() if new_is_completed else None)

            progress.save()

        if progress.is_completed:
            award_points(
                student=request.user,
                activity_type=PointTransaction.ActivityType.LECTURE,
                points=10,
                description=f"Completed lecture: {lecture.title}",
                source_id=lecture.id
            )

            update_learning_streak(request.user)

        # Update the overall enrollment status.
        total_lectures = Lecture.objects.filter( module__course=lecture.module.course).count()

        completed_lectures = LectureProgress.objects.filter( enrollment=enrollment, is_completed=True).count()

        if ( total_lectures > 0 and completed_lectures == total_lectures):
            enrollment.status = Enrollment.Status.COMPLETED
            enrollment.completed_at = timezone.now()
            enrollment.save( update_fields=['status', 'completed_at'])

        response_serializer = LectureProgressSerializer(progress)

        return Response( response_serializer.data, status=status.HTTP_200_OK)






