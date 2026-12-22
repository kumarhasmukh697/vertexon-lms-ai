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




// Create an assignment for a specific course.
export const createAssignment = async (courseId, formData) => {
  const response = await api.post(
    `courses/${courseId}/assignments/`,
    formData
  );

  return response.data;
};



// Update an existing assignment.
export const updateAssignment = async (assignmentId, formData) => {
  const response = await api.patch(
    `assignments/${assignmentId}/`,
    formData
  );

  return response.data;
};

// Delete an assignment.
export const deleteAssignment = async (assignmentId) => {
  const response = await api.delete(
    `assignments/${assignmentId}/`
  );

  return response.data;
};




// Fetch all student submissions for an assignment.
export const getAssignmentSubmissions = async (assignmentId) => {
  const response = await api.get(
    `assignments/${assignmentId}/submissions/`
  );

  return response.data;
};

// Grade a student's assignment submission.
export const gradeAssignmentSubmission = async (
  submissionId,
  marksObtained,
  feedback
) => {
  const response = await api.patch(
    `submissions/${submissionId}/grade/`,
    {
      marks_obtained: marksObtained,
      feedback,
    }
  );

  return response.data;
};