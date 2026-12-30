
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BookOpen,
  Search,
  Trophy,
  GraduationCap,
  RefreshCw,
} from "lucide-react";

import { getMyEnrollments } from "../../services/enrollmentService";

function MyCourses() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  // Fetch the student's enrollments.
  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyEnrollments();

      const enrollmentList = Array.isArray(data)
        ? data
        : data.results || [];

      setEnrollments(enrollmentList);
    } catch (error) {
      console.error("My courses error:", error);
      setError("Unable to load your courses. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnrollments();
  }, []);

  // Calculate course statistics.
  const completedCount = enrollments.filter(
    (item) => item.status?.toUpperCase() === "COMPLETED"
  ).length;

  const activeCount = enrollments.filter(
    (item) => item.status?.toUpperCase() === "ACTIVE"
  ).length;

  // Search and filter courses.
  const filteredCourses = useMemo(() => {
    return enrollments.filter((item) => {
      const matchesSearch = item.course_title
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesFilter =
        activeFilter === "ALL" ||
        item.status?.toUpperCase() === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [enrollments, searchTerm, activeFilter]);

  const filters = [
    { label: "All Courses", value: "ALL", count: enrollments.length },
    { label: "Active", value: "ACTIVE", count: activeCount },
    { label: "Completed", value: "COMPLETED", count: completedCount },
  ];

  return (
    <div className="student-dashboard my-courses-page">

      {/* Page heading */}
      <section className="my-courses-heading">
        <div>
          <span className="welcome-label">
            YOUR LEARNING SPACE
          </span>

          <h1>My Courses</h1>

          <p>
            Manage your enrolled courses and track your learning progress.
          </p>
        </div>
      </section>

      {/* Course statistics */}
      <section className="statistics-grid my-courses-stats">

        <div className="stat-card">
          <div className="stat-icon blue">
            <BookOpen size={22} />
          </div>

          <div>
            <p>Total Courses</p>
            <h2>{loading ? "—" : enrollments.length.toString().padStart(2, "0")}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <GraduationCap size={22} />
          </div>

          <div>
            <p>Active Courses</p>
            <h2>{loading ? "—" : activeCount.toString().padStart(2, "0")}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <Trophy size={22} />
          </div>

          <div>
            <p>Completed Courses</p>
            <h2>{loading ? "—" : completedCount.toString().padStart(2, "0")}</h2>
          </div>
        </div>

      </section>

      {/* Courses section */}
      <section className="dashboard-section">

        <div className="section-heading">
          <div>
            <h2>Your Learning Journey</h2>
            <p>All your enrolled courses in one place.</p>
          </div>
        </div>

        {/* Search */}
        <div className="my-courses-toolbar">

          <div className="my-courses-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search your courses..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <button
            className="refresh-courses-button"
            onClick={fetchEnrollments}
            disabled={loading}
            title="Refresh courses"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {/* Filters */}
        <div className="course-filter-tabs">

          {filters.map((filter) => (
            <button
              key={filter.value}
              className={`course-filter-tab ${
                activeFilter === filter.value ? "active" : ""
              }`}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
              <span>{filter.count}</span>
            </button>
          ))}

        </div>

        {/* Loading */}
        {loading && (
          <div className="empty-courses">
            <p>Loading your enrolled courses...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="empty-courses">
            <h3>Unable to load courses</h3>
            <p>{error}</p>

            <button
              className="primary-button"
              onClick={fetchEnrollments}
            >
              Try Again
            </button>
          </div>
        )}

        {/* No courses */}
        {!loading && !error && enrollments.length === 0 && (
          <div className="empty-courses">
            <div className="empty-icon">
              <BookOpen size={30} />
            </div>

            <h3>You haven't enrolled in any courses yet</h3>

            <p>
              Explore our course catalog and start your learning journey.
            </p>
          </div>
        )}

        {/* No search/filter results */}
        {!loading && !error && enrollments.length > 0 &&
          filteredCourses.length === 0 && (
            <div className="empty-courses">
              <div className="empty-icon">
                <Search size={28} />
              </div>

              <h3>No matching courses found</h3>

              <p>
                Try changing your search or selecting another filter.
              </p>
            </div>
          )}

        {/* Course list */}
        {/* Course list */}
{!loading && !error && filteredCourses.length > 0 && (
  <div className="enrolled-courses-list">

    {filteredCourses.map((enrollment) => {
      const progress = Math.min(
        100,
        Math.max(0, Number(enrollment.progress_percentage) || 0)
      );

      // Support common DRF representations of the course relationship.
      const courseId =
        enrollment.course_id ||
        (typeof enrollment.course === "object"
          ? enrollment.course?.id
          : enrollment.course);

      return (
        <div
          className="enrolled-course-card"
          key={enrollment.id}
          role="link"
          tabIndex={courseId ? 0 : -1}
          onClick={() => {
            if (courseId) {
              navigate(`/student/courses/${courseId}`);
            }
          }}
          onKeyDown={(event) => {
            if (
              courseId &&
              (event.key === "Enter" || event.key === " ")
            ) {
              event.preventDefault();
              navigate(`/student/courses/${courseId}`);
            }
          }}
          style={{
            cursor: courseId ? "pointer" : "default",
          }}
        >
          <div className="course-card-icon">
            <BookOpen size={27} />
          </div>

          <div className="course-card-content">

            <h3>{enrollment.course_title}</h3>

            <p>
              {enrollment.completed_lectures} of{" "}
              {enrollment.total_lectures} lectures completed
            </p>

            <div className="course-progress">
              <div
                className="course-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <span className="course-progress-label">
              {progress}% completed
            </span>

          </div>

          <span
            className={`course-status ${
              enrollment.status?.toLowerCase()
            }`}
          >
            {enrollment.status}
          </span>

        </div>
      );
    })}

  </div>
)}

      </section>

    </div>
  );
}

export default MyCourses;
