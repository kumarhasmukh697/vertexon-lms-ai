from django.urls import path
from .views import ( CourseEnrollmentView, MyEnrollmentsView, LectureProgressView, CreatePaymentOrderView, VerifyPaymentView, RazorpayWebhookView )



urlpatterns = [

    path( 'courses/<uuid:course_id>/enroll/', CourseEnrollmentView.as_view(), name='course-enroll'),
    path( 'enrollments/me/', MyEnrollmentsView.as_view(), name='my-enrollments'),
    path( 'lectures/<uuid:lecture_id>/progress/', LectureProgressView.as_view(), name='lecture-progress'),
    path( 'courses/<uuid:course_id>/create-payment-order/', CreatePaymentOrderView.as_view(), name='create-payment-order'),
    path( 'payments/verify/', VerifyPaymentView.as_view(), name='verify-payment'),
    path( 'payments/razorpay-webhook/', RazorpayWebhookView.as_view(), name='razorpay-webhook'),
    
]
