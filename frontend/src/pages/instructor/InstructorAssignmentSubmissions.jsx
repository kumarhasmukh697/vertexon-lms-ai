import { useEffect, useState } from "react";
import {useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Download,
  User,
  CalendarDays,
  Award,
  ClipboardCheck,
} from "lucide-react";

import {
  getAssignmentDetails,
  getAssignmentSubmissions,
  gradeAssignmentSubmission,
} from "../../services/assignmentService";

import "../../styles/assignment.css";

function SubmissionCard({ submission, maxMarks, onGraded }) {
  const [marks, setMarks] = useState(
    submission.marks_obtained ?? ""
  );
  const [feedback, setFeedback] = useState(
    submission.feedback || ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleGrade = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (marks === "" || marks === null) {
      setError("Please enter the marks obtained.");
      return;
    }

    const numericMarks = Number(marks);

    if (
      !Number.isFinite(numericMarks) ||
      numericMarks < 0 ||
      numericMarks > maxMarks
    ) {
      setError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }

    try {
      setSaving(true);

      const updatedSubmission = await gradeAssignmentSubmission(
        submission.id,
        numericMarks,
        feedback
      );

      onGraded(updatedSubmission);

      setSuccess("Grade saved successfully.");
    } catch (err) {
      console.error("Unable to grade submission:", err);

      const responseData = err.response?.data;

      if (responseData && typeof responseData === "object") {
        const messages = Object.entries(responseData)
          .map(([field, value]) => {
            const message = Array.isArray(value)
              ? value.join(" ")
              : typeof value === "string"
                ? value
                : JSON.stringify(value);

            return `${field}: ${message}`;
          })
          .join(" | ");

        setError(messages || "Unable to save grade.");
      } else {
        setError("Unable to save grade. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="instructor-submission-card">
      <div className="instructor-submission-header">
        <div className="instructor-submission-student">
          <div className="instructor-submission-avatar">
            <User size={20} />
          </div>

          <div>
            <h3>{submission.student_name || "Student"}</h3>
            <p>{submission.student_email || "Email unavailable"}</p>
          </div>
        </div>

        <span
          className={`instructor-submission-status ${
            submission.status === "graded" ? "graded" : "submitted"
          }`}
        >
          {submission.status === "graded" ? "Graded" : "Submitted"}
        </span>
      </div>

      <div className="instructor-submission-date">
        <CalendarDays size={16} />
        <span>
          Submitted: {formatDate(submission.submitted_at)}
        </span>
      </div>

      <div className="instructor-submission-content">
        <h4>Student's Answer</h4>

        {submission.submission_text ? (
          <p className="instructor-submission-text">
            {submission.submission_text}
          </p>
        ) : (
          <p className="instructor-submission-no-text">
            No written answer provided.
          </p>
        )}
      </div>

      {submission.submitted_file && (
        <div className="instructor-submission-file">
          <div>
            <FileText size={19} />
            <span>Student attachment</span>
          </div>

          <a
            href={submission.submitted_file}
            target="_blank"
            rel="noreferrer"
            download
          >
            <Download size={16} />
            Open file
          </a>
        </div>
      )}

      <form
        className="instructor-grading-form"
        onSubmit={handleGrade}
      >
        <div className="instructor-grading-heading">
          <Award size={19} />
          <h4>Grade Submission</h4>
        </div>

        <div className="instructor-grading-marks">
          <label htmlFor={`marks-${submission.id}`}>
            Marks Obtained (Maximum: {maxMarks})
          </label>

          <input
            id={`marks-${submission.id}`}
            type="number"
            min="0"
            max={maxMarks}
            step="any"
            value={marks}
            onChange={(event) => setMarks(event.target.value)}
            required
          />
        </div>

        <div className="instructor-grading-feedback">
          <label htmlFor={`feedback-${submission.id}`}>
            Feedback for Student
          </label>

          <textarea
            id={`feedback-${submission.id}`}
            rows="3"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Write feedback about the student's work..."
          />
        </div>

        {error && (
          <div className="instructor-grading-error">
            {error}
          </div>
        )}

        {success && (
          <div className="instructor-grading-success">
            {success}
          </div>
        )}

        <button
          type="submit"
          className="instructor-grading-submit"
          disabled={saving}
        >
          <ClipboardCheck size={17} />
          {saving
            ? "Saving Grade..."
            : submission.status === "graded"
              ? "Update Grade"
              : "Save Grade"}
        </button>
      </form>
    </div>
  );
}

function InstructorAssignmentSubmissions() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [assignmentResponse, submissionsResponse] =
          await Promise.all([
            getAssignmentDetails(assignmentId),
            getAssignmentSubmissions(assignmentId),
          ]);

        setAssignment(assignmentResponse);

        const submissionList = Array.isArray(submissionsResponse)
          ? submissionsResponse
          : submissionsResponse.results || [];

        setSubmissions(submissionList);
      } catch (err) {
        console.error("Unable to load assignment submissions:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load submissions. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [assignmentId]);

  const handleGraded = (updatedSubmission) => {
    setSubmissions((previous) =>
      previous.map((submission) =>
        submission.id === updatedSubmission.id
          ? { ...submission, ...updatedSubmission }
          : submission
      )
    );
  };

  if (loading) {
    return (
      <div className="instructor-assignment-loading">
        Loading student submissions...
      </div>
    );
  }

  if (error) {
    return (
      <div className="instructor-submissions-page">
        <button
          className="instructor-assignment-back"
          onClick={() => navigate("/instructor/assignments")}
        >
          <ArrowLeft size={18} />
          Back to Assignments
        </button>

        <div className="instructor-assignment-form-error">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="instructor-submissions-page">
      <button
        className="instructor-assignment-back"
        onClick={() => navigate("/instructor/assignments")}
      >
        <ArrowLeft size={18} />
        Back to Assignments
      </button>

      <div className="instructor-submissions-heading">
        <div>
          <h1>Student Submissions</h1>
          <p>{assignment?.title}</p>
          <span>
            Maximum Marks: {assignment?.max_marks}
          </span>
        </div>

        <div className="instructor-submission-count">
          <ClipboardCheck size={20} />
          <span>
            {submissions.length} Submission
            {submissions.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {submissions.length === 0 ? (
        <div className="instructor-assignment-empty">
          <div className="instructor-assignment-empty-icon">
            <ClipboardCheck size={32} />
          </div>

          <h3>No submissions yet</h3>

          <p>
            Student submissions for this assignment will appear here.
          </p>
        </div>
      ) : (
        <div className="instructor-submissions-list">
          {submissions.map((submission) => (
            <SubmissionCard
              key={submission.id}
              submission={submission}
              maxMarks={assignment.max_marks}
              onGraded={handleGraded}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default InstructorAssignmentSubmissions;
