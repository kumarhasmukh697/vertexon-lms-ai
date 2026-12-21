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