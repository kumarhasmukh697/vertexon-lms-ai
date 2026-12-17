
import api from "./api";

// Fetch all approved courses.
export const getAllCourses = async () => {
  const response = await api.get("courses/");
  return response.data;
};

// Fetch all available course categories.
export const getCourseCategories = async () => {
  const response = await api.get("courses/categories/");
  return response.data;
};

// Fetch details of a particular course.
export const getCourseDetails = async (courseId) => {
  const response = await api.get(`courses/${courseId}/`);
  return response.data;
};

// Enroll the logged-in student in a course.
export const enrollInCourse = async (courseId) => {
  const response = await api.post(
    `courses/${courseId}/enroll/`
  );

  return response.data;
};
