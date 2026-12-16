
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  BookOpen,
  Clock,
  Trophy,
  Flame,
  ArrowRight,
  PlayCircle,
} from "lucide-react";

import { getMyEnrollments } from "../../services/enrollmentService";
import { useAuth } from "../../context/AuthContext";

function Dashboard() {
  const { user } = useAuth();

  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch the logged-in student's enrollments.
  useEffect(() => {
    const fetchEnrollments = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getMyEnrollments();

        // Support both normal and paginated DRF responses.
        const enrollmentList = Array.isArray(data)
          ? data
          : data.results || [];

        setEnrollments(enrollmentList);
      } catch (error) {
        console.error("Enrollment fetching error:", error);

        setError(
          "Unable to load your courses. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEnrollments();
  }, []);

  // Calculate statistics from actual enrollment data.
  const completedCourses = enrollments.filter(
    (item) => item.status?.toUpperCase() === "COMPLETED"
  ).length;

  const statistics = [
    {
      label: "Enrolled Courses",
      value: enrollments.length.toString().padStart(2, "0"),
      icon: BookOpen,
      color: "blue",
    },
    {
      label: "Completed Courses",
      value: completedCourses.toString().padStart(2, "0"),
      icon: Trophy,
      color: "green",
    },
    {
      label: "Hours Learned",
      value: "—",
      icon: Clock,
      color: "purple",
    },
    {
      label: "Learning Streak",
      value: "—",
      icon: Flame,
      color: "orange",
    },
  ];

  const studentName =
    user?.full_name || user?.username || "Student";

  return (
    <div className="student-dashboard">

      {/* Welcome section */}
      <section className="dashboard-welcome">
        <div>
          <span className="welcome-label">
            YOUR LEARNING SPACE
          </span>

          <h1>Welcome back, {studentName}!</h1>

          <p>
            Keep learning, stay consistent and achieve your goals.
          </p>
        </div>

        <div className="welcome-illustration">
          <BookOpen size={65} />
        </div>
      </section>

      {/* Statistics section */}
      <section className="statistics-grid">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.label}>
              <div className={`stat-icon ${item.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{item.label}</p>
                <h2>{item.value}</h2>
              </div>
            </div>
          );
        })}

      </section>

      {/* My courses section */}
      <section className="dashboard-section">

        <div className="section-heading">
          <div>
            <h2>Continue Learning</h2>
            <p>Pick up where you left off.</p>
          </div>

          <Link to="/student/courses" className="text-link">
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="empty-courses">
            <p>Loading your courses...</p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="empty-courses">
            <h3>Something went wrong</h3>
            <p>{error}</p>

            <button
              className="primary-button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && enrollments.length === 0 && (
          <div className="empty-courses">
            <div className="empty-icon">
              <BookOpen size={30} />
            </div>

            <h3>Your learning journey starts here</h3>

            <p>
              Your enrolled courses will appear here once
              you start learning.
            </p>

            <Link
              to="/student/catalog"
              className="primary-button"
            >
              <PlayCircle size={18} />
              Explore Courses
            </Link>
          </div>
        )}

        {/* Enrolled courses */}
        {!loading && !error && enrollments.length > 0 && (
          <div className="enrolled-courses-list">

            {enrollments.map((enrollment) => (
              <div
                className="enrolled-course-card"
                key={enrollment.id}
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
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            Number(enrollment.progress_percentage) || 0
                          )
                        )}%`,
                      }}
                    />
                  </div>

                  <span className="course-progress-label">
                    {enrollment.progress_percentage}% completed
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
            ))}

          </div>
        )}

      </section>

    </div>
  );
}

export default Dashboard;
