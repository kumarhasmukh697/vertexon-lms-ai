
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  ClipboardList,
  Award,
  PlayCircle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  getQuizDetails,
  startQuizAttempt,
} from "../../services/quizService";

import "../../styles/quiz.css";

function QuizDetails() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getQuizDetails(quizId);
        setQuiz(data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load quiz details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId]);

  const handleStartQuiz = async () => {
    try {
      setStarting(true);
      setError("");

      const attempt = await startQuizAttempt(quizId);

      navigate(
        `/student/quizzes/${quizId}/attempt/${attempt.id}`
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to start the quiz. Please try again."
      );
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="quiz-loading">
        <LoaderCircle className="spin" size={28} />
        <p>Loading quiz details...</p>
      </div>
    );
  }

  if (error && !quiz) {
    return (
      <div className="quiz-error">
        <AlertCircle size={22} />
        <p>{error}</p>
        <Link to="/student/quizzes" className="quiz-back-link">
          Back to Quizzes
        </Link>
      </div>
    );
  }

  if (!quiz) return null;

  const questionCount = quiz.questions?.length || 0;

  return (
    <div className="quiz-details-page">
      <Link to="/student/quizzes" className="quiz-back-link">
        <ArrowLeft size={17} />
        Back to Quizzes
      </Link>

      <div className="quiz-details-card">
        <div className="quiz-details-header">
          <div className="quiz-details-icon">
            <ClipboardList size={30} />
          </div>

          <span className="quiz-status">Available</span>
        </div>

        <h1>{quiz.title}</h1>

        <p className="quiz-details-description">
          {quiz.description || "Complete this quiz to test your understanding."}
        </p>

        <div className="quiz-details-stats">
          <div className="quiz-stat">
            <Clock size={21} />
            <div>
              <strong>{quiz.duration_minutes} minutes</strong>
              <span>Time limit</span>
            </div>
          </div>

          <div className="quiz-stat">
            <ClipboardList size={21} />
            <div>
              <strong>{questionCount}</strong>
              <span>Questions</span>
            </div>
          </div>

          <div className="quiz-stat">
            <Award size={21} />
            <div>
              <strong>{quiz.passing_percentage}%</strong>
              <span>Passing score</span>
            </div>
          </div>
        </div>

        <div className="quiz-instructions">
          <h3>Before you begin</h3>

          <ul>
            <li>Make sure you have enough uninterrupted time.</li>
            <li>The quiz has a time limit of {quiz.duration_minutes} minutes.</li>
            <li>Answer the questions and submit your quiz before time runs out.</li>
            <li>You need at least {quiz.passing_percentage}% to pass.</li>
            <li>Once submitted, your answers cannot be changed.</li>
          </ul>
        </div>

        {error && (
          <div className="quiz-inline-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <button
          className="quiz-start-button"
          onClick={handleStartQuiz}
          disabled={starting || questionCount === 0}
        >
          {starting ? (
            <>
              <LoaderCircle size={19} className="spin" />
              Starting Quiz...
            </>
          ) : (
            <>
              <PlayCircle size={19} />
              Start Quiz
            </>
          )}
        </button>

        {questionCount === 0 && (
          <p className="quiz-empty-note">
            This quiz does not have any questions yet.
          </p>
        )}
      </div>
    </div>
  );
}

export default QuizDetails;
