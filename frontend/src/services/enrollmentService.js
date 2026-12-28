
import api from "./api";

// Fetch all courses enrolled by the logged-in student.
export const getMyEnrollments = async () => {
  const response = await api.get("enrollments/me/");
  return response.data;
};




// Update progress for a lecture.
export const updateLectureProgress = async (
  lectureId,
  watchedSeconds,
  isCompleted = false
) => {
  const response = await api.post(
    `lectures/${lectureId}/progress/`,
    {
      watched_seconds: Math.floor(watchedSeconds),
      is_completed: isCompleted,
    }
  );

  return response.data;
};





// Create a Razorpay order for a paid course.
export const createPaymentOrder = async (courseId) => {
  const response = await api.post(
    `courses/${courseId}/create-payment-order/`
  );

  return response.data;
};


// Verify Razorpay payment and activate course enrollment.
export const verifyPayment = async (paymentData) => {
  const response = await api.post(
    "payments/verify/",
    paymentData
  );

  return response.data;
};

