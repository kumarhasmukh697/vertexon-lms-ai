import {
  GraduationCap,
  BookOpen,
  ClipboardList,
} from "lucide-react";

function InstructorDashboard() {
  return (
    <div className="student-dashboard instructor-dashboard">
      <div className="assignment-page-header">
        <div>
          <span className="assignment-page-label">
            <GraduationCap size={17} />
            Instructor Workspace
          </span>

          <h1>Welcome to your Instructor Dashboard</h1>

          <p>
            Manage your courses, create assignments and evaluate
            student submissions from one place.
          </p>
        </div>
      </div>

      <div className="assignment-overview-grid">
        <div className="assignment-overview-card">
          <BookOpen size={23} />

          <div>
            <h3>Courses</h3>
            <p>Manage your courses</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <ClipboardList size={23} />

          <div>
            <h3>Assignments</h3>
            <p>Create and evaluate assignments</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <GraduationCap size={23} />

          <div>
            <h3>Students</h3>
            <p>Support your learners</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InstructorDashboard;