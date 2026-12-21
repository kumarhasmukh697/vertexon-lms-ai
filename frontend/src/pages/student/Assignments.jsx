
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ClipboardList,
  BookOpen,
  CalendarClock,
  FileText,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Clock,
} from "lucide-react";

import { getMyEnrollments } from "../../services/enrollmentService";
import { getCourseAssignments } from "../../services/assignmentService";

import "../../styles/assignment.css";

function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError("");

      const enrollmentData = await getMyEnrollments();

      const enrollmentList = Array.isArray(enrollmentData)
        ? enrollmentData
        : enrollmentData.results || [];

      const activeEnrollments = enrollmentList.filter(
        (enrollment) => enrollment.status === "active"
      );

      const assignmentResponses = await Promise.all(
        activeEnrollments.map(async (enrollment) => {
          const courseId =
            typeof enrollment.course === "object"
              ? enrollment.course.id
              : enrollment.course;

          const courseAssignments =
            await getCourseAssignments(courseId);

          const assignmentList = Array.isArray(courseAssignments)
            ? courseAssignments
            : courseAssignments.results || [];

          return assignmentList.map((assignment) => ({
            ...assignment,
            courseTitle: enrollment.course_title,
            courseId,
          }));
        })
      );

      const allAssignments = assignmentResponses.flat();

      // Sort assignments by nearest deadline.
      allAssignments.sort(
        (a, b) => new Date(a.deadline) - new Date(b.deadline)
      );

      setAssignments(allAssignments);
    } catch (err) {
      console.error("Assignment fetching error:", err);

      setError(
        "Unable to load assignments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const formatDeadline = (deadline) => {
    if (!deadline) return "No deadline available";

    return new Date(deadline).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isOverdue = (deadline) => {
    return deadline && new Date(deadline).getTime() < Date.now();
  };

  const getDeadlineLabel = (deadline) => {
    if (!deadline) return "Deadline unavailable";

    return isOverdue(deadline) ? "Deadline passed" : "Upcoming deadline";
  };

  if (loading) {
    return (
      <div className="assignment-loading">
        <RefreshCw size={25} className="assignment-spin" />
        <p>Loading your assignments...</p>
      </div>
    );
  }

  return (
    <div className="student-dashboard assignments-page">

      <div className="assignment-page-header">
        <div>
          <span className="assignment-page-label">
            <ClipboardList size={16} />
            Coursework
          </span>

          <h1>My Assignments</h1>

          <p>
            View your coursework, complete assignments, and
            submit your work before the deadlines.
          </p>
        </div>

        <button
          className="assignment-refresh-button"
          onClick={fetchAssignments}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="assignment-overview-grid">

        <div className="assignment-overview-card">
          <ClipboardList size={23} />

          <div>
            <h3>{assignments.length}</h3>
            <p>Available Assignments</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <BookOpen size={23} />

          <div>
            <h3>
              {
                new Set(
                  assignments.map((assignment) => assignment.courseId)
                ).size
              }
            </h3>

            <p>Courses with Assignments</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <CalendarClock size={23} />

          <div>
            <h3>
              {
                assignments.filter(
                  (assignment) => !isOverdue(assignment.deadline)
                ).length
              }
            </h3>

            <p>Upcoming Deadlines</p>
          </div>
        </div>

      </div>

      {error ? (

        <div className="assignment-empty-state">
          <AlertCircle size={35} />

          <h3>Something went wrong</h3>

          <p>{error}</p>

          <button
            className="assignment-primary-button"
            onClick={fetchAssignments}
          >
            Try Again
          </button>
        </div>

      ) : assignments.length === 0 ? (

        <div className="assignment-empty-state">
          <ClipboardList size={42} />

          <h3>No assignments available</h3>

          <p>
            Assignments will appear here when instructors publish
            coursework for your enrolled courses.
          </p>

          <Link
            to="/student/courses"
            className="assignment-primary-button"
          >
            View My Courses
          </Link>
        </div>

      ) : (

        <div className="assignment-list-grid">

          {assignments.map((assignment) => (

            <div
              className="assignment-card"
              key={assignment.id}
            >

              <div className="assignment-card-top">
                <div className="assignment-card-icon">
                  <FileText size={23} />
                </div>

                <span
                  className={`assignment-deadline-badge ${
                    isOverdue(assignment.deadline)
                      ? "overdue"
                      : "upcoming"
                  }`}
                >
                  {getDeadlineLabel(assignment.deadline)}
                </span>
              </div>

              <span className="assignment-course-name">
                {assignment.courseTitle}
              </span>

              <h3>{assignment.title}</h3>

              <p className="assignment-description">
                {assignment.description ||
                  "Complete this assignment to demonstrate your understanding."}
              </p>

              <div className="assignment-card-meta">

                <span>
                  <Clock size={15} />
                  {formatDeadline(assignment.deadline)}
                </span>

                <span>
                  <AwardIcon />
                  {assignment.max_marks} marks
                </span>

              </div>

              {assignment.attachment && (
                <div className="assignment-material-note">
                  <FileText size={15} />
                  Reference material available
                </div>
              )}

              <Link
                to={`/student/assignments/${assignment.id}`}
                className="assignment-primary-button"
              >
                View Assignment
                <ArrowRight size={16} />
              </Link>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

function AwardIcon() {
  return <ClipboardList size={15} />;
}

export default Assignments;
