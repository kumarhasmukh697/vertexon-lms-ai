
import api from "./api";

// Fetch all courses enrolled by the logged-in student.
export const getMyEnrollments = async () => {
  const response = await api.get("enrollments/me/");
  return response.data;
};


