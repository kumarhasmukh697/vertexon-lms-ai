import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  BookOpen,
  RefreshCw,
  AlertCircle,
  GraduationCap,
  IndianRupee,
  Layers3,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";

import { getInstructorCourses, deleteCourse, } from "../../services/courseService";
import "../../styles/assignment.css";

function InstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getInstructorCourses();

      const courseList = Array.isArray(data)
        ? data
        : data.results || [];

      setCourses(courseList);
    } catch (err) {
      console.error("Instructor courses error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load your courses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);


  const handleDeleteCourse = async (courseId, courseTitle) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${courseTitle}"? This action cannot be undone.`
  );

  if (!confirmed) return;

  try {
    setError("");

    await deleteCourse(courseId);

    setCourses((previous) =>
      previous.filter((course) => course.id !== courseId)
    );
  } catch (err) {
    console.error("Course deletion error:", err);

    setError(
      err.response?.data?.detail ||
      "Unable to delete this course. Please try again."
    );
  }
};

  const getStatusLabel = (status) => {
    const labels = {
      draft: "Draft",
      pending: "Pending Approval",
      approved: "Approved",
      rejected: "Rejected",
    };

    return labels[status] || status;
  };

  const formatPrice = (price) => {
    const amount = Number(price);

    if (amount === 0) return "Free";

    return `₹${amount.toLocaleString("en-IN")}`;
  };

  if (loading) {
    return (
      <div className="instructor-courses-loading">
        <RefreshCw size={25} className="instructor-spin" />
        <p>Loading your courses...</p>
      </div>
    );
  }

  return (
    <div className="student-dashboard instructor-courses-page">

      <div className="instructor-courses-header">
        <div>
            <span className="assignment-page-label">
            <GraduationCap size={17} />
            Instructor Workspace
            </span>

            <h1>My Courses</h1>

            <p>
            View and manage the courses you have created.
            </p>
        </div>

        <div className="instructor-course-header-actions">
            <button
            className="assignment-refresh-button"
            onClick={fetchCourses}
            >
            <RefreshCw size={16} />
            Refresh
            </button>

            <Link
            to="/instructor/courses/create"
            className="assignment-primary-button"
            >
            <Plus size={17} />
            Create Course
            </Link>
        </div>
      </div>

      <div className="assignment-overview-grid">

        <div className="assignment-overview-card">
          <BookOpen size={23} />

          <div>
            <h3>{courses.length}</h3>
            <p>Total Courses</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <GraduationCap size={23} />

          <div>
            <h3>
              {courses.filter(
                (course) => course.status === "approved"
              ).length}
            </h3>
            <p>Approved Courses</p>
          </div>
        </div>

        <div className="assignment-overview-card">
          <Layers3 size={23} />

          <div>
            <h3>
              {courses.filter(
                (course) => course.status === "pending"
              ).length}
            </h3>
            <p>Pending Approval</p>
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
            onClick={fetchCourses}
          >
            Try Again
          </button>
        </div>

      ) : courses.length === 0 ? (

        <div className="assignment-empty-state">
          <BookOpen size={42} />

          <h3>You haven't created any courses yet</h3>

          <p>
            Your courses will appear here once you create them.
          </p>
        </div>

      ) : (

        <div className="instructor-course-grid">

          {courses.map((course) => (

            <div className="instructor-course-card" key={course.id}>

              <div className="instructor-course-thumbnail">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                  />
                ) : (
                  <div className="instructor-course-placeholder">
                    <BookOpen size={36} />
                  </div>
                )}
              </div>

              <div className="instructor-course-content">

                <div className="instructor-course-card-top">

                  <span className="instructor-course-category">
                    {course.category_name || "Uncategorized"}
                  </span>

                  <span
                    className={`instructor-course-status ${course.status}`}
                  >
                    {getStatusLabel(course.status)}
                  </span>

                </div>

                <h3>{course.title}</h3>

                <p className="instructor-course-description">
                  {course.description ||
                    "No course description available."}
                </p>

                <div className="instructor-course-meta">

                  <span>
                    <GraduationCap size={15} />
                    {course.difficulty}
                  </span>

                  <span>
                    <IndianRupee size={15} />
                    {formatPrice(course.price)}
                  </span>

                </div>


                <div className="instructor-course-actions">
                  <Link
                    to={`/instructor/courses/${course.id}/edit`}
                    className="instructor-course-edit-button"
                  >
                    <Pencil size={15} />
                    Edit
                  </Link>

                  <button
                    type="button"
                    className="instructor-course-delete-button"
                    onClick={() =>
                      handleDeleteCourse(course.id, course.title)
                    }
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>

                <div className="instructor-course-curriculum-action">
                  {course.status === "approved" ? (
                    <Link
                      to={`/instructor/courses/${course.id}/curriculum`}
                      className="instructor-manage-curriculum-button"
                    >
                      <Layers3 size={16} />
                      Manage Curriculum
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="instructor-manage-curriculum-button disabled"
                      disabled
                      title="Course approval is required before managing curriculum"
                    >
                      <Layers3 size={16} />
                      Available after approval
                    </button>
                  )}
                </div>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default InstructorCourses;
