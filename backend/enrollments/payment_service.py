
from django.db import transaction
from django.utils import timezone

from .models import Payment, Enrollment


def complete_course_payment(payment_id, razorpay_payment_data):
    """
    Complete a verified and captured Razorpay payment.

    This function is shared by frontend verification
    and Razorpay webhook processing.
    """

    with transaction.atomic():

        payment = Payment.objects.select_for_update().get(
            id=payment_id
        )

        # Validate the Razorpay order.
        if (
            razorpay_payment_data.get("order_id")
            != payment.razorpay_order_id
        ):
            raise ValueError("Razorpay order ID mismatch.")

        # Validate the amount.
        expected_amount = int(payment.amount * 100)

        if (
            razorpay_payment_data.get("amount")
            != expected_amount
        ):
            raise ValueError("Payment amount mismatch.")

        # Validate the currency.
        if (
            razorpay_payment_data.get("currency")
            != payment.currency
        ):
            raise ValueError("Payment currency mismatch.")

        # Only captured payments can grant course access.
        if razorpay_payment_data.get("status") != "captured":
            raise ValueError("Payment has not been captured.")

        razorpay_payment_id = razorpay_payment_data.get("id")

        if not razorpay_payment_id:
            raise ValueError("Razorpay payment ID is missing.")

        # Prevent replacing an already verified payment.
        if payment.status == Payment.Status.PAID:
            if payment.razorpay_payment_id != razorpay_payment_id:
                raise ValueError(
                    "This order is already associated with another payment."
                )

        else:
            payment.razorpay_payment_id = razorpay_payment_id
            payment.status = Payment.Status.PAID
            payment.paid_at = timezone.now()

            payment.save(
                update_fields=[
                    "razorpay_payment_id",
                    "status",
                    "paid_at",
                ]
            )

        # Create enrollment if it does not already exist.
        enrollment, created = Enrollment.objects.get_or_create(
            student=payment.student,
            course=payment.course,
        )

        return payment, enrollment
