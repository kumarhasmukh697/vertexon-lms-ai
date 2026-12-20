import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  BookOpen,
  Clock,
  ClipboardList,
  ArrowRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { getMyEnrollments } from "../../services/enrollmentService";
import { getCourseQuizzes } from "../../services/quizService";


function Quizzes() {

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchQuizzes = async () => {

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

      const quizResponses = await Promise.all(
        activeEnrollments.map(async (enrollment) => {

          const courseId =
            typeof enrollment.course === "object"
              ? enrollment.course.id
              : enrollment.course;

          const courseQuizzes = await getCourseQuizzes(courseId);

          const quizList = Array.isArray(courseQuizzes)
            ? courseQuizzes
            : courseQuizzes.results || [];

          return quizList.map((quiz) => ({
            ...quiz,
            courseTitle: enrollment.course_title,
            courseId,
          }));

        })
      );

      const allQuizzes = quizResponses.flat();

      setQuizzes(allQuizzes);

    } catch (err) {

      console.error("Quiz fetching error:", err);

      setError(
        "Unable to load quizzes. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };


  useEffect(() => {
    fetchQuizzes();
  }, []);


  if (loading) {

    return (
      <div className="quiz-loading">
        Loading your quizzes...
      </div>
    );

  }


  return (

    <div className="student-dashboard quizzes-page">

      <div className="quiz-page-header">

        <div>
          <span className="quiz-page-label">
            <ClipboardList size={16} />
            Assessments
          </span>

          <h1>My Quizzes</h1>

          <p>
            Test your knowledge and track your learning progress.
          </p>
        </div>

        <button
          className="quiz-refresh-button"
          onClick={fetchQuizzes}
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>


      <div className="quiz-overview-grid">

        <div className="quiz-overview-card">
          <ClipboardList size={23} />
          <div>
            <h3>{quizzes.length}</h3>
            <p>Available Quizzes</p>
          </div>
        </div>

        <div className="quiz-overview-card">
          <BookOpen size={23} />
          <div>
            <h3>
              {new Set(quizzes.map((quiz) => quiz.courseId)).size}
            </h3>
            <p>Courses with Quizzes</p>
          </div>
        </div>

      </div>


      {error ? (

        <div className="quiz-empty-state">

          <AlertCircle size={32} />

          <h3>Something went wrong</h3>

          <p>{error}</p>

          <button
            className="quiz-start-button"
            onClick={fetchQuizzes}
          >
            Try Again
          </button>

        </div>

      ) : quizzes.length === 0 ? (

        <div className="quiz-empty-state">

          <ClipboardList size={40} />

          <h3>No quizzes available</h3>

          <p>
            Quizzes will appear here when instructors publish
            assessments for your enrolled courses.
          </p>

          <Link
            to="/student/courses"
            className="quiz-start-button"
          >
            View My Courses
          </Link>

        </div>

      ) : (

        <div className="quiz-list-grid">

          {quizzes.map((quiz) => (

            <div className="quiz-card" key={quiz.id}>

              <div className="quiz-card-icon">
                <ClipboardList size={24} />
              </div>

              <span className="quiz-course-name">
                {quiz.courseTitle}
              </span>

              <h3>{quiz.title}</h3>

              <p>
                {quiz.description || "Test your knowledge with this quiz."}
              </p>

              <div className="quiz-card-meta">

                <span>
                  <Clock size={15} />
                  {quiz.duration_minutes} minutes
                </span>

                <span>
                  Passing: {quiz.passing_percentage}%
                </span>

              </div>

              <Link
                to={`/student/quizzes/${quiz.id}`}
                className="quiz-start-button"
              >
                View Quiz
                <ArrowRight size={16} />
              </Link>

            </div>

          ))}

        </div>

      )}

    </div>

  );

}

export default Quizzes;