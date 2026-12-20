import api from "./api";

// Fetch quizzes belonging to a course.
export const getCourseQuizzes = async (courseId) => {
  const response = await api.get(
    `courses/${courseId}/quizzes/`
  );

  return response.data;
};

// Fetch details of a particular quiz.
export const getQuizDetails = async (quizId) => {
  const response = await api.get(
    `quizzes/${quizId}/`
  );

  return response.data;
};

// Start a quiz attempt.
export const startQuizAttempt = async (quizId) => {
  const response = await api.post(
    `quizzes/${quizId}/start/`
  );

  return response.data;
};

// Submit quiz answers.
export const submitQuizAttempt = async (attemptId, answers) => {
  const response = await api.post(
    `attempts/${attemptId}/submit/`,
    { answers }
  );

  return response.data;
};

// Fetch the student's quiz history.
export const getMyQuizAttempts = async () => {
  const response = await api.get(
    "attempts/me/"
  );

  return response.data;
};



export const getQuizAttempt = async (attemptId) =>
  (await api.get(`attempts/${attemptId}/`)).data;



export const saveQuizAnswer = async (
  attemptId,
  questionId,
  optionId
) =>
  (
    await api.post(`attempts/${attemptId}/answers/`, {
      question: questionId,
      selected_option: optionId,
    })
  ).data;