
import { Routes, Route, Navigate } from "react-router-dom";

import Welcome from "./pages/Welcome";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/student/Dashboard";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import ProtectedRoute from "./routes/ProtectedRoute";
import MyCourses from "./pages/student/MyCourses";
import CourseCatalog from "./pages/student/CourseCatalog";
import CourseDetails from "./pages/student/CourseDetails";
import LectureLearning from "./pages/student/LectureLearning";
import Quizzes from "./pages/student/Quizzes";
import QuizDetails from "./pages/student/QuizDetails";
import QuizAttempt from "./pages/student/QuizAttempt";
import Assignments from "./pages/student/Assignments";
import AssignmentDetails from "./pages/student/AssignmentDetails";
import InstructorDashboardLayout from "./layouts/InstructorDashboardLayout";
import InstructorDashboard from "./pages/instructor/InstructorDashboard";
import InstructorCourses from "./pages/instructor/InstructorCourses";
import CourseForm from "./pages/instructor/CourseForm";
import InstructorAssignments from "./pages/instructor/InstructorAssignments";
import InstructorAssignmentForm from "./pages/instructor/InstructorAssignmentForm";
import InstructorAssignmentSubmissions from "./pages/instructor/InstructorAssignmentSubmissions";
import CourseCurriculum from "./pages/instructor/CourseCurriculum";
import ModuleLectures from "./pages/instructor/ModuleLectures";
import AITutor from "./pages/student/AITutor";

import "./styles/dashboard.css";



function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Welcome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student protected pages */}
      <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
        <Route path="/student" element={<DashboardLayout />}>
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="courses" element={<MyCourses />} />
          <Route path="courses/:courseId" element={<CourseDetails />} />
          <Route path="lectures/:lectureId" element={<LectureLearning />}/>
          <Route path="catalog" element={<CourseCatalog />} />
          <Route path="quizzes" element={<Quizzes />} />
          <Route path="quizzes/:quizId" element={<QuizDetails />} />
          <Route path="quizzes/:quizId/attempt/:attemptId" element={<QuizAttempt />}/>
          <Route path="assignments" element={<Assignments />} />
          <Route path="assignments/:assignmentId" element={<AssignmentDetails />}/>
          <Route path="ai-tutor" element={<AITutor />} />
        </Route>
      </Route>


      {/* Instructor protected pages */}
      <Route element={<ProtectedRoute allowedRoles={["INSTRUCTOR"]} />}>
        <Route path="/instructor" element={<InstructorDashboardLayout />}>
          <Route index  element={<Navigate to="dashboard" replace />}/>
          <Route path="dashboard" element={<InstructorDashboard />}/>
          <Route path="courses" element={<InstructorCourses />}/>
          <Route path="courses/create" element={<CourseForm />}/>
          <Route path="courses/:courseId/edit" element={<CourseForm />}/>
          <Route path="assignments" element={<InstructorAssignments />} />
          <Route path="assignments/create" element={<InstructorAssignmentForm />}/>
          <Route path="assignments/:assignmentId/edit"  element={<InstructorAssignmentForm />}/>
          <Route path="assignments/:assignmentId/submissions" element={<InstructorAssignmentSubmissions />}/>
          <Route path="courses/:courseId/curriculum" element={<CourseCurriculum />}/>
          <Route  path="courses/:courseId/modules/:moduleId/lectures"  element={<ModuleLectures />}/>
        </Route>
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;