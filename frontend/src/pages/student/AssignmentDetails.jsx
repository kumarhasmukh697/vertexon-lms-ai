
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  FileText,
  Download,
  Clock,
  Award,
  CalendarClock,
  Upload,
  Send,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  MessageSquare,
} from "lucide-react";

import {
  getAssignmentDetails,
  getMyAssignmentResults,
  submitAssignment,
} from "../../services/assignmentService";

import "../../styles/assignment.css";

function AssignmentDetails() {
  const { assignmentId } = useParams();

  const [assignment, setAssignment] = useState(null);
  const [submission, setSubmission] = useState(null);

  const [submissionText, setSubmissionText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchAssignmentData = async () => {
      try {
        setLoading(true);
        setError("");

        const [assignmentData, resultsData] = await Promise.all([
          getAssignmentDetails(assignmentId),
          getMyAssignmentResults(),
        ]);

        setAssignment(assignmentData);

        const results = Array.isArray(resultsData)
          ? resultsData
          : resultsData.results || [];

        const existingSubmission = results.find(
          (result) => result.assignment === assignmentId
        );

        setSubmission(existingSubmission || null);
      } catch (err) {
        console.error("Assignment details error:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load assignment details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAssignmentData();
  }, [assignmentId]);

  const deadlinePassed =
    assignment &&
    new Date(assignment.deadline).getTime() < Date.now();

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getErrorMessage = (data) => {
    if (!data) return "Something went wrong. Please try again.";

    if (typeof data === "string") return data;

    if (data.detail) return data.detail;

    return Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(" ")
          : String(messages);

        return `${field}: ${message}`;
      })
      .join(" ");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!submissionText.trim() && !selectedFile) {
      setError("Please enter your answer or select a file to upload.");
      return;
    }

    if (deadlinePassed) {
      setError("The assignment deadline has passed.");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();

      if (submissionText.trim()) {
        formData.append("submission_text", submissionText);
      }

      if (selectedFile) {
        formData.append("submitted_file", selectedFile);
      }

      await submitAssignment(assignmentId, formData);

      // Refresh the student's grading result after submission.
      const resultsData = await getMyAssignmentResults();

      const results = Array.isArray(resultsData)
        ? resultsData
        : resultsData.results || [];

      const updatedSubmission = results.find(
        (result) => result.assignment === assignmentId
      );

      setSubmission(updatedSubmission || {
        assignment: assignmentId,
        status: "submitted",
        marks_obtained: null,
        feedback: "",
      });

      setSuccess(
        "Your assignment has been submitted successfully."
      );

      setSelectedFile(null);
      setSubmissionText("");
    } catch (err) {
      console.error("Assignment submission error:", err);

      setError(
        getErrorMessage(err.response?.data) ||
        "Unable to submit your assignment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="assignment-loading">
        <LoaderCircle size={27} className="assignment-spin" />
        <p>Loading assignment details...</p>
      </div>
    );
  }

  if (error && !assignment) {
    return (
      <div className="assignment-empty-state">
        <AlertCircle size={35} />
        <h3>Unable to load assignment</h3>
        <p>{error}</p>

        <Link
          to="/student/assignments"
          className="assignment-primary-button"
        >
          Back to Assignments
        </Link>
      </div>
    );
  }

  if (!assignment) return null;

  return (
    <div className="student-dashboard assignment-details-page">

      <Link
        to="/student/assignments"
        className="assignment-back-link"
      >
        <ArrowLeft size={17} />
        Back to Assignments
      </Link>

      <div className="assignment-details-layout">

        <main className="assignment-details-main">

          <div className="assignment-details-card">

            <span className="assignment-page-label">
              <FileText size={16} />
              Assignment Details
            </span>

            <h1>{assignment.title}</h1>

            <p className="assignment-details-description">
              {assignment.description}
            </p>

            <div className="assignment-details-stats">

              <div>
                <Award size={20} />
                <section>
                  <strong>{assignment.max_marks}</strong>
                  <span>Maximum Marks</span>
                </section>
              </div>

              <div>
                <CalendarClock size={20} />
                <section>
                  <strong>{formatDate(assignment.deadline)}</strong>
                  <span>Submission Deadline</span>
                </section>
              </div>

            </div>

            <div className="assignment-instructions">
              <h3>Instructions</h3>

              <p>
                {assignment.instructions ||
                  "No additional instructions have been provided."}
              </p>
            </div>

            {assignment.attachment && (
              <div className="assignment-attachment">
                <div className="assignment-attachment-icon">
                  <FileText size={21} />
                </div>

                <div>
                  <strong>Reference Material</strong>
                  <span>Attachment provided by the instructor</span>
                </div>

                <a
                  href={assignment.attachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Download reference material"
                >
                  <Download size={19} />
                </a>
              </div>
            )}

          </div>

          <div className="assignment-submission-card">

            <h2>Your Submission</h2>

            <p>
              Write your answer below or upload your completed
              assignment file.
            </p>

            {submission && (
              <div className="assignment-existing-submission">
                <CheckCircle2 size={19} />

                <div>
                  <strong>
                    {submission.status === "graded"
                      ? "Assignment graded"
                      : "Assignment submitted"}
                  </strong>

                  <span>
                    {submission.status === "graded"
                      ? "Your instructor has evaluated your work."
                      : "You can update your submission before the deadline."}
                  </span>
                </div>
              </div>
            )}

            {deadlinePassed ? (
              <div className="assignment-deadline-warning">
                <AlertCircle size={20} />
                <div>
                  <strong>Submission deadline passed</strong>
                  <p>
                    You can no longer submit or update this assignment.
                  </p>
                </div>
              </div>
            ) : (

              <form
                className="assignment-submit-form"
                onSubmit={handleSubmit}
              >

                <label htmlFor="submission-text">
                  Your Answer
                </label>

                <textarea
                  id="submission-text"
                  rows="8"
                  placeholder="Write your assignment answer here..."
                  value={submissionText}
                  onChange={(event) =>
                    setSubmissionText(event.target.value)
                  }
                />

                <label htmlFor="submission-file">
                  Upload Assignment File
                </label>

                <div className="assignment-file-input">
                  <input
                    id="submission-file"
                    type="file"
                    onChange={(event) =>
                      setSelectedFile(event.target.files?.[0] || null)
                    }
                  />

                  <Upload size={20} />
                  <span>
                    {selectedFile
                      ? selectedFile.name
                      : "Choose a file from your computer"}
                  </span>
                </div>

                <p className="assignment-file-hint">
                  You can submit written text, a file, or both.
                </p>

                {error && (
                  <div className="assignment-form-error">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}

                {success && (
                  <div className="assignment-form-success">
                    <CheckCircle2 size={18} />
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  className="assignment-primary-button assignment-submit-button"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={18} className="assignment-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      {submission ? "Update Submission" : "Submit Assignment"}
                    </>
                  )}
                </button>

              </form>

            )}

          </div>

        </main>

        <aside className="assignment-details-sidebar">

          <div className="assignment-status-card">
            <h3>Submission Status</h3>

            {submission ? (
              <>
                <span
                  className={`assignment-status-badge ${
                    submission.status === "graded"
                      ? "graded"
                      : "submitted"
                  }`}
                >
                  {submission.status === "graded"
                    ? "Graded"
                    : "Submitted"}
                </span>

                {submission.status === "graded" && (
                  <div className="assignment-grade-details">
                    <strong>
                      {submission.marks_obtained} / {submission.max_marks}
                    </strong>
                    <span>Marks obtained</span>
                  </div>
                )}

                {submission.status === "graded" && submission.feedback && (
                  <div className="assignment-feedback">
                    <h4>
                      <MessageSquare size={16} />
                      Instructor Feedback
                    </h4>

                    <p>{submission.feedback}</p>
                  </div>
                )}
              </>
            ) : (
              <span className="assignment-status-badge pending">
                Not Submitted
              </span>
            )}
          </div>

          <div className="assignment-status-card">
            <h3>Important Information</h3>

            <div className="assignment-sidebar-info">
              <Clock size={18} />

              <div>
                <strong>Deadline</strong>
                <span>{formatDate(assignment.deadline)}</span>
              </div>
            </div>

            <div className="assignment-sidebar-info">
              <Award size={18} />

              <div>
                <strong>Maximum Marks</strong>
                <span>{assignment.max_marks} marks</span>
              </div>
            </div>

          </div>

        </aside>

      </div>

    </div>
  );
}

export default AssignmentDetails;
