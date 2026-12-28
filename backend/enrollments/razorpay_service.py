
import os
import razorpay

from decimal import Decimal, ROUND_HALF_UP
from django.core.exceptions import ImproperlyConfigured


def get_razorpay_client():
    """
    Initialize and return the Razorpay client.
    """

    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET")

    if not key_id or not key_secret:
        raise ImproperlyConfigured(
            "Razorpay API credentials are missing from the environment."
        )

    return razorpay.Client(auth=(key_id, key_secret))


def convert_amount_to_paise(amount):
    """
    Convert INR to paise.
    Example: ₹499.00 becomes 49900 paise.
    """

    amount = Decimal(str(amount))

    paise = (amount * 100).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP
    )

    return int(paise)


def create_razorpay_order(payment):
    """
    Create a Razorpay order for a Payment record.
    """

    client = get_razorpay_client()

    amount_in_paise = convert_amount_to_paise(payment.amount)

    order_data = {
        "amount": amount_in_paise,
        "currency": payment.currency,
        "receipt": str(payment.id),
        "notes": {
            "payment_id": str(payment.id),
            "course_id": str(payment.course.id),
            "student_id": str(payment.student.id),
        }
    }

    razorpay_order = client.order.create(data=order_data)

    return razorpay_order


def verify_razorpay_payment_signature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
):
    """
    Verify the payment signature returned by Razorpay Checkout.
    """

    client = get_razorpay_client()

    payment_data = {
        "razorpay_order_id": razorpay_order_id,
        "razorpay_payment_id": razorpay_payment_id,
        "razorpay_signature": razorpay_signature,
    }

    client.utility.verify_payment_signature(payment_data)

    return True






def fetch_razorpay_payment(razorpay_payment_id):
    """
    Fetch payment details directly from Razorpay.
    """

    client = get_razorpay_client()

    return client.payment.fetch(razorpay_payment_id)






def verify_razorpay_webhook_signature(
    webhook_body,
    webhook_signature
):
    """
    Verify the authenticity of a Razorpay webhook.
    """

    webhook_secret = os.getenv("RAZORPAY_WEBHOOK_SECRET")

    if not webhook_secret:
        raise ImproperlyConfigured(
            "Razorpay webhook secret is missing."
        )

    client = get_razorpay_client()

    # Razorpay SDK expects the webhook body as a string.
    if isinstance(webhook_body, bytes):
        webhook_body = webhook_body.decode("utf-8")

    client.utility.verify_webhook_signature(
        webhook_body,
        webhook_signature,
        webhook_secret
    )

    return True
