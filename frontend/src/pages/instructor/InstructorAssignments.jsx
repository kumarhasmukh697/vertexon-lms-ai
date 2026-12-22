import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, BookOpen, CalendarDays, Award, AlertCircle } from "lucide-react";

import { getInstructorCourses } from "../../services/courseService";
import { getCourseAssignments, deleteAssignment } from "../../services/assignmentService";


import "../../styles/assignment.css";

function InstructorAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        setError("");

        const coursesResponse = await getInstructorCourses();

        const courses = Array.isArray(coursesResponse)
          ? coursesResponse
          : coursesResponse.results || [];

        const assignmentResponses = await Promise.all(
          courses.map(async (course) => {
            const response = await getCourseAssignments(course.id);

            const courseAssignments = Array.isArray(response)
              ? response
              : response.results || [];

            return courseAssignments.map((assignment) => ({
              ...assignment,
              course_title: course.title,
              course_status: course.status,
            }));
          })
        );

        setAssignments(assignmentResponses.flat());
      } catch (err) {
        console.error("Error fetching instructor assignments:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load assignments. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, []);

  const formatDeadline = (deadline) => {
    if (!deadline) return "No deadline";

    return new Date(deadline).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };


  const handleDelete = async (assignmentId) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this assignment? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    setDeletingId(assignmentId);
    setError("");

    await deleteAssignment(assignmentId);

    setAssignments((previous) =>
      previous.filter((item) => item.id !== assignmentId)
    );
  } catch (err) {
    console.error("Unable to delete assignment:", err);

    setError(
      err.response?.data?.detail ||
      "Unable to delete this assignment. Please try again."
    );
  } finally {
    setDeletingId(null);
  }
};

  if (loading) {
    return (
      <div className="instructor-assignment-loading">
        Loading assignments...
      </div>
    );
  }

  return (
    <div className="instructor-assignments-page">

      <div className="instructor-assignment-header">
        <div>
            <h1>Assignments</h1>
            <p>
            Manage assignments across your courses.
            </p>
        </div>

        <div className="instructor-assignment-header-actions">
            <div className="instructor-assignment-total">
            <ClipboardList size={19} />
            <span>{assignments.length} Assignments</span>
            </div>

            <Link
            to="/instructor/assignments/create"
            className="instructor-assignment-create-button"
            >
            + Create Assignment
            </Link>
        </div>
    </div>

      {error && (
        <div className="instructor-assignment-error">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {!error && assignments.length === 0 && (
        <div className="instructor-assignment-empty">
          <div className="instructor-assignment-empty-icon">
            <ClipboardList size={32} />
          </div>

          <h3>No assignments yet</h3>

          <p>
            Assignments created for your courses will appear here.
          </p>
        </div>
      )}

      {assignments.length > 0 && (
        <div className="instructor-assignment-grid">
          {assignments.map((assignment) => (
            <div
              className="instructor-assignment-card"
              key={assignment.id}
            >
              <div className="instructor-assignment-card-top">
                <span className="instructor-assignment-course">
                  <BookOpen size={15} />
                  {assignment.course_title}
                </span>

                <span
                  className={`instructor-assignment-status ${
                    assignment.is_published
                      ? "published"
                      : "draft"
                  }`}
                >
                  {assignment.is_published ? "Published" : "Draft"}
                </span>
              </div>

              <h3>{assignment.title}</h3>

              <p className="instructor-assignment-description">
                {assignment.description || "No description provided."}
              </p>

              <div className="instructor-assignment-meta">
                <div>
                  <CalendarDays size={16} />
                  <span>{formatDeadline(assignment.deadline)}</span>
                </div>

                <div>
                  <Award size={16} />
                  <span>{assignment.max_marks} Marks</span>
                </div>
              </div>

              <div className="instructor-assignment-card-actions">
                <Link
                    to={`/instructor/assignments/${assignment.id}/submissions`}
                    className="instructor-assignment-view-button"
                >
                    View Submissions
                </Link>

                <Link
                    to={`/instructor/assignments/${assignment.id}/edit`}
                    className="instructor-assignment-edit-button"
                >
                    Edit
                </Link>

                <button
                    type="button"
                    className="instructor-assignment-delete-button"
                    onClick={() => handleDelete(assignment.id)}
                    disabled={deletingId === assignment.id}
                >
                    {deletingId === assignment.id ? "Deleting..." : "Delete"}
                </button>
            </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default InstructorAssignments;
