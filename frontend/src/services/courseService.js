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




// Fetch modules belonging to a particular course.
export const getCourseModules = async (courseId) => {
  const response = await api.get(`courses/${courseId}/modules/`);
  return response.data;
};




// Fetch lectures belonging to a particular module.
export const getModuleLectures = async (moduleId) => {
  const response = await api.get(`courses/modules/${moduleId}/lectures/`);
  return response.data;
};




// Request temporary protected URLs for lecture video and PDF.
export const getLectureMediaAccess = async (lectureId) => {
  const response = await api.post(
    `courses/lectures/${lectureId}/media-access/`
  );

  return response.data;
};


// Fetch details of an individual lecture.
export const getLectureDetails = async (lectureId) => {
  const response = await api.get(
    `courses/lectures/${lectureId}/`
  );

  return response.data;
};




// Fetch courses belonging to the logged-in instructor.
export const getInstructorCourses = async () => {
  const response = await api.get("courses/");
  return response.data;
};





// Create a new course.
export const createCourse = async (formData) => {
  const response = await api.post("courses/", formData);
  return response.data;
};

// Update an existing course.
export const updateCourse = async (courseId, formData) => {
  const response = await api.patch(
    `courses/${courseId}/`,
    formData
  );

  return response.data;
};

// Delete an existing course.
export const deleteCourse = async (courseId) => {
  const response = await api.delete(`courses/${courseId}/`);
  return response.data;
};



// Create a module inside a course.
export const createCourseModule = async (courseId, moduleData) => {
  const response = await api.post(
    `courses/${courseId}/modules/`,
    moduleData
  );

  return response.data;
};

// Update an existing module.
export const updateCourseModule = async (moduleId, moduleData) => {
  const response = await api.patch(
    `courses/modules/${moduleId}/`,
    moduleData
  );

  return response.data;
};

// Delete an existing module.
export const deleteCourseModule = async (moduleId) => {
  const response = await api.delete(
    `courses/modules/${moduleId}/`
  );

  return response.data;
};




// Fetch details of an individual module.
export const getCourseModule = async (moduleId) => {
  const response = await api.get(
    `courses/modules/${moduleId}/`
  );

  return response.data;
};

// Create a lecture inside a module.
export const createModuleLecture = async (moduleId, formData) => {
  const response = await api.post(
    `courses/modules/${moduleId}/lectures/`,
    formData
  );

  return response.data;
};

// Update an existing lecture.
export const updateModuleLecture = async (lectureId, formData) => {
  const response = await api.patch(
    `courses/lectures/${lectureId}/`,
    formData
  );

  return response.data;
};

// Delete an existing lecture.
export const deleteModuleLecture = async (lectureId) => {
  const response = await api.delete(
    `courses/lectures/${lectureId}/`
  );

  return response.data;
};





// --------------------------------------------------
// Course Reviews
// --------------------------------------------------

export const getCourseReviews = async (courseId) => {
  const response = await api.get(`courses/${courseId}/reviews/`);
  return response.data;
};

export const createCourseReview = async (courseId, reviewData) => {
  const response = await api.post(
    `courses/${courseId}/reviews/`,
    reviewData
  );
  return response.data;
};

export const updateCourseReview = async (reviewId, reviewData) => {
  const response = await api.patch(
    `courses/reviews/${reviewId}/`,
    reviewData
  );
  return response.data;
};

export const deleteCourseReview = async (reviewId) => {
  const response = await api.delete(
    `courses/reviews/${reviewId}/`
  );
  return response.data;
};
