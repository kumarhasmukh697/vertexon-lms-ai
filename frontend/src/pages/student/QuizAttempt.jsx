
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Circle,
} from "lucide-react";


import {
  getQuizDetails,
  getQuizAttempt,
  submitQuizAttempt,
  saveQuizAnswer,
} from "../../services/quizService";

import "../../styles/quiz.css";

function QuizAttempt() {
  const { quizId, attemptId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [saveError, setSaveError] = useState("");

  const submittedRef = useRef(false);

  // Load quiz and retrieve the existing in-progress attempt.
  useEffect(() => {
    const loadAttempt = async () => {
      try {
        setLoading(true);
        setError("");

        const [quizData, attemptData] = await Promise.all([
            getQuizDetails(quizId),
            getQuizAttempt(attemptId),
        ]);

        if (attemptData.id !== attemptId) {
          setError(
            "This attempt is no longer the active attempt for this quiz."
          );
          return;
        }

        if (attemptData.status !== "in_progress") {
          setError("This quiz attempt has already been submitted or expired.");
          return;
        }

        setQuiz(quizData);
        setAttempt(attemptData);

        const restoredAnswers = {};

        (attemptData.answers || []).forEach((answer) => {
          if (answer.selected_option) {
            restoredAnswers[answer.question] = answer.selected_option;
          }
        });

        setAnswers(restoredAnswers);

        const startedAt = new Date(attemptData.started_at).getTime();
        const deadline =
          startedAt + quizData.duration_minutes * 60 * 1000;

        const secondsLeft = Math.max(
          0,
          Math.ceil((deadline - Date.now()) / 1000)
        );

        setRemainingSeconds(secondsLeft);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load your quiz attempt."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAttempt();
  }, [quizId, attemptId]);

  const questions = quiz?.questions || [];
  const question = questions[currentQuestion];

  const answeredCount = Object.keys(answers).length;

  // Countdown timer.
  useEffect(() => {
    if (
      loading ||
      !attempt ||
      result ||
      remainingSeconds === null ||
      remainingSeconds <= 0
    ) {
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((previous) =>
        previous === null ? 0 : Math.max(0, previous - 1)
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attempt, result, remainingSeconds === null]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };


  const handleSelectOption = async (questionId, optionId) => {
  // Update the interface immediately.
  setAnswers((previous) => ({
    ...previous,
    [questionId]: optionId,
  }));

  setSaveError("");
  setPendingSaves((previous) => previous + 1);

  try {
    await saveQuizAnswer(attemptId, questionId, optionId);
  } catch (err) {
    setSaveError(
      err.response?.data?.detail ||
      "Unable to save your answer. Please select the option again."
    );
  } finally {
    setPendingSaves((previous) => Math.max(0, previous - 1));
  }
  };


  const handleSubmit = async (automatic = false) => {
    if (submittedRef.current || submitting) return;

    if (pendingSaves > 0) {
      setError("Please wait while your answers are being saved.");
      return;
    }

    if (saveError) {
      setError("Some answers could not be saved. Please select those answers again before submitting.");
      return;
    }

    if (!automatic) {
      const confirmed = window.confirm(
        "Are you sure you want to submit your quiz? You cannot change your answers after submission."
      );

      if (!confirmed) return;
    }

    try {
      submittedRef.current = true;
      setSubmitting(true);
      setError("");
      setShowSubmitConfirmation(false);

      const formattedAnswers = Object.entries(answers).map(
        ([questionId, optionId]) => ({
          question: questionId,
          selected_option: optionId,
        })
      );

      const response = await submitQuizAttempt(
        attemptId,
        formattedAnswers
      );

      setResult(response);
    } catch (err) {
      submittedRef.current = false;

      const responseData = err.response?.data;

      setError(
        responseData?.detail ||
        "Unable to submit your quiz. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Automatically submit when the countdown reaches zero.
  useEffect(() => {
    if (
      remainingSeconds === 0 &&
      attempt &&
      !result &&
      !loading &&
      !submittedRef.current
    ) {
      handleSubmit(true);
    }
  }, [remainingSeconds, attempt, result, loading]);

  if (loading) {
    return (
      <div className="quiz-loading">
        <LoaderCircle className="spin" size={28} />
        <p>Preparing your quiz...</p>
      </div>
    );
  }

  if (error && !quiz) {
    return (
      <div className="quiz-error">
        <AlertCircle size={22} />
        <p>{error}</p>
        <button
          className="quiz-secondary-button"
          onClick={() => navigate("/student/quizzes")}
        >
          Back to Quizzes
        </button>
      </div>
    );
  }

  // Result screen.
  if (result) {
    const passed = result.passed;

    return (
      <div className="quiz-result-page">
        <div className="quiz-result-card">
          <div className="quiz-result-icon">
            {passed ? (
              <CheckCircle2 size={42} />
            ) : (
              <AlertCircle size={42} />
            )}
          </div>

          <h1>{passed ? "Congratulations!" : "Quiz Completed"}</h1>

          <p>
            {passed
              ? "You have successfully passed this quiz."
              : "You have completed the quiz. Keep practising and try to improve your score."}
          </p>

          <div className="quiz-result-score">
            <strong>{Number(result.percentage || 0).toFixed(2)}%</strong>
            <span>Your score</span>
          </div>

          <div className="quiz-result-details">
            <div>
              <span>Marks obtained</span>
              <strong>{result.score ?? 0}</strong>
            </div>
            <div>
              <span>Total marks</span>
              <strong>{result.total_marks ?? 0}</strong>
            </div>
            <div>
              <span>Passing percentage</span>
              <strong>{quiz.passing_percentage}%</strong>
            </div>
          </div>

          <button
            className="quiz-start-button"
            onClick={() => navigate("/student/quizzes")}
          >
            Back to My Quizzes
          </button>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="quiz-error">
        <p>No questions are available for this quiz.</p>
      </div>
    );
  }

  const progressPercentage =
    questions.length > 0
      ? ((currentQuestion + 1) / questions.length) * 100
      : 0;

  return (
    <div className="quiz-attempt-page">
      <div className="quiz-attempt-header">
        <div>
          <h1>{quiz.title}</h1>
          <p>
            Question {currentQuestion + 1} of {questions.length}
          </p>
        </div>

        <div
          className={`quiz-timer ${
            remainingSeconds <= 60 ? "quiz-timer-warning" : ""
          }`}
        >
          <Clock size={20} />
          <div>
            <span>Time remaining</span>
            <strong>{formatTime(remainingSeconds)}</strong>
          </div>
        </div>
      </div>

      <div className="quiz-progress-track">
        <div
          className="quiz-progress-fill"
          style={{ width: `${progressPercentage}%` }}
        />
      </div>

      <div className="quiz-attempt-layout">
        <main className="quiz-question-card">
          <div className="quiz-question-heading">
            <span>Question {currentQuestion + 1}</span>
            <span>{question.marks} marks</span>
          </div>

          <h2>{question.question_text}</h2>

          <div className="quiz-options">
            {question.options?.map((option, index) => {
              const selected =
                answers[question.id] === option.id;

              return (
                <button
                  type="button"
                  key={option.id}
                  className={`quiz-option ${
                    selected ? "quiz-option-selected" : ""
                  }`}
                  onClick={() =>
                    handleSelectOption(question.id, option.id)
                  }
                >
                  <span className="quiz-option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="quiz-option-text">
                    {option.option_text}
                  </span>

                  {selected && (
                    <CheckCircle2
                      size={19}
                      className="quiz-option-check"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {pendingSaves > 0 && (
            <p className="quiz-save-status">
              <LoaderCircle size={15} className="spin" />
              Saving your answer...
            </p>
          )}

          {pendingSaves === 0 && !saveError && answeredCount > 0 && (
            <p className="quiz-save-status quiz-save-success">
              <CheckCircle2 size={15} />
              Your answers are saved.
            </p>
          )}

          {saveError && (
            <div className="quiz-inline-error">
              <AlertCircle size={18} />
              {saveError}
            </div>
          )}

          {error && (
            <div className="quiz-inline-error">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="quiz-question-navigation">
            <button
              className="quiz-secondary-button"
              disabled={currentQuestion === 0 || submitting}
              onClick={() =>
                setCurrentQuestion((previous) => previous - 1)
              }
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            {currentQuestion < questions.length - 1 ? (
              <button
                className="quiz-next-button"
                disabled={submitting}
                onClick={() =>
                  setCurrentQuestion((previous) => previous + 1)
                }
              >
                Next
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                className="quiz-submit-button"
                disabled={submitting || pendingSaves > 0 || Boolean(saveError)}
                onClick={() => setShowSubmitConfirmation(true)}
                
              >
                <Send size={17} />
                Submit Quiz
              </button>
            )}
          </div>
        </main>

        <aside className="quiz-question-sidebar">
          <h3>Question Navigator</h3>

          <p>
            {answeredCount} of {questions.length} answered
          </p>

          <div className="quiz-question-number-grid">
            {questions.map((item, index) => {
              const answered = Boolean(answers[item.id]);

              return (
                <button
                  key={item.id}
                  className={`quiz-question-number ${
                    currentQuestion === index
                      ? "active"
                      : ""
                  } ${answered ? "answered" : ""}`}
                  onClick={() => setCurrentQuestion(index)}
                  aria-label={`Go to question ${index + 1}`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          <div className="quiz-question-legend">
            <span>
              <CheckCircle2 size={15} />
              Answered
            </span>
            <span>
              <Circle size={15} />
              Not answered
            </span>
          </div>

          <button
            className="quiz-sidebar-submit"
            onClick={() => setShowSubmitConfirmation(true)}
            disabled={submitting || pendingSaves > 0 || Boolean(saveError)}
          >
            Submit Quiz
          </button>
        </aside>
      </div>

      {showSubmitConfirmation && (
        <div className="quiz-modal-overlay">
          <div className="quiz-confirm-modal">
            <h2>Submit your quiz?</h2>

            <p>
              You have answered {answeredCount} out of{" "}
              {questions.length} questions.
            </p>

            {answeredCount < questions.length && (
              <p className="quiz-unanswered-warning">
                Some questions are still unanswered.
              </p>
            )}

            <div className="quiz-modal-actions">
              <button
                className="quiz-secondary-button"
                onClick={() => setShowSubmitConfirmation(false)}
              >
                Continue Quiz
              </button>

              <button
                className="quiz-submit-button"
                onClick={() => handleSubmit(true)}
                disabled={submitting || pendingSaves > 0 || Boolean(saveError)}
              >
                {submitting ? (
                  <LoaderCircle size={18} className="spin" />
                ) : (
                  "Confirm Submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {submitting && (
        <div className="quiz-submitting-overlay">
          <LoaderCircle size={30} className="spin" />
          <p>Submitting your answers...</p>
        </div>
      )}
    </div>
  );
}

export default QuizAttempt;
