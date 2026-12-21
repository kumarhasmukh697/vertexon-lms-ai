import api from "./api";

// Fetch assignments belonging to a course.
export const getCourseAssignments = async (courseId) => {
  const response = await api.get(
    `courses/${courseId}/assignments/`
  );

  return response.data;
};

// Fetch details of an individual assignment.
export const getAssignmentDetails = async (assignmentId) => {
  const response = await api.get(
    `assignments/${assignmentId}/`
  );

  return response.data;
};

// Fetch the logged-in student's assignment results.
export const getMyAssignmentResults = async () => {
  const response = await api.get(
    "submissions/me/"
  );

  return response.data;
};


// Submit a new assignment or update an existing submission.
export const submitAssignment = async (assignmentId, formData) => {
  const response = await api.post(
    `assignments/${assignmentId}/submit/`,
    formData
  );

  return response.data;
};