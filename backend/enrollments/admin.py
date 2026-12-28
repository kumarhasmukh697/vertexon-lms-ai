from django.contrib import admin
from .models import Enrollment, LectureProgress, Payment





@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ( 'student', 'course', 'status', 'enrolled_at', 'completed_at',)
    list_filter = ('status', 'enrolled_at')
    search_fields = ( 'student__email', 'course__title',)




@admin.register(LectureProgress)
class LectureProgressAdmin(admin.ModelAdmin):
    list_display = ( 'enrollment', 'lecture', 'watched_seconds', 'is_completed','updated_at',)
    list_filter = ('is_completed',)




@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        'id', 'student',   'course',   'amount',
        'currency','status','razorpay_order_id','razorpay_payment_id',
        'created_at', 'paid_at',
    )

    list_filter = ('status', 'currency', 'created_at')

    search_fields = (
        'student__email', 'course__title', 'razorpay_order_id',
        'razorpay_payment_id',
    )

    readonly_fields = ('id', 'created_at', 'paid_at')