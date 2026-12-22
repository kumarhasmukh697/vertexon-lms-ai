
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Upload, FileText } from "lucide-react";

import { getInstructorCourses } from "../../services/courseService";
import { createAssignment,getAssignmentDetails,updateAssignment } from "../../services/assignmentService";

import "../../styles/assignment.css";

function InstructorAssignmentForm() {
  const navigate = useNavigate();
  const { assignmentId } = useParams();
  const isEditMode = Boolean(assignmentId);
  const [existingAttachment, setExistingAttachment] = useState("");

  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attachment, setAttachment] = useState(null);

  const [formData, setFormData] = useState({
    course: "",
    title: "",
    description: "",
    instructions: "",
    max_marks: "100",
    deadline: "",
    is_published: false,
  });


useEffect(() => {
  const fetchFormData = async () => {
    try {
      setLoadingCourses(true);
      setError("");

      const coursesResponse = await getInstructorCourses();

      const allCourses = Array.isArray(coursesResponse)
        ? coursesResponse
        : coursesResponse.results || [];

      let assignment = null;

      if (isEditMode) {
        assignment = await getAssignmentDetails(assignmentId);
      }

      const approvedCourses = allCourses.filter(
        (course) =>
          course.status === "approved" ||
          course.id === assignment?.course
      );

      setCourses(approvedCourses);

      if (assignment) {
        const deadline = assignment.deadline
          ? new Date(assignment.deadline)
          : null;

        const localDeadline = deadline
          ? new Date(
              deadline.getTime() -
              deadline.getTimezoneOffset() * 60000
            ).toISOString().slice(0, 16)
          : "";

        setFormData({
          course: assignment.course,
          title: assignment.title || "",
          description: assignment.description || "",
          instructions: assignment.instructions || "",
          max_marks: String(assignment.max_marks ?? 100),
          deadline: localDeadline,
          is_published: assignment.is_published,
        });

        setExistingAttachment(assignment.attachment || "");
      }
    } catch (err) {
      console.error("Unable to load assignment form:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load the required information."
      );
    } finally {
      setLoadingCourses(false);
    }
  };

  fetchFormData();
}, [assignmentId, isEditMode]);


  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setAttachment(selectedFile);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.course) {
      setError("Please select a course.");
      return;
    }

    if (!formData.title.trim()) {
      setError("Please enter an assignment title.");
      return;
    }

    if (!formData.deadline) {
      setError("Please select an assignment deadline.");
      return;
    }

    if (Number(formData.max_marks) <= 0) {
      setError("Maximum marks must be greater than zero.");
      return;
    }

    const selectedDeadline = new Date(formData.deadline);

    if (selectedDeadline <= new Date()) {
      setError("Please select a future deadline.");
      return;
    }

    try {
      setSaving(true);

      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description);
      data.append("instructions", formData.instructions);
      data.append("max_marks", formData.max_marks);
      data.append("deadline", selectedDeadline.toISOString());
      data.append("is_published", String(formData.is_published));

      if (attachment) {
        data.append("attachment", attachment);
      }

      if (isEditMode) {
        await updateAssignment(assignmentId, data);
      } else {
        await createAssignment(formData.course, data);
     }


      navigate("/instructor/assignments", {
        replace: true,
        state: {
          message: formData.is_published
            ? "Assignment published successfully."
            : "Assignment saved as draft successfully.",
        },
      });
    } catch (err) {
      console.error("Assignment creation failed:", err);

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

        setError(messages || "Unable to create assignment.");
      } else {
        setError("Unable to create assignment. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loadingCourses) {
    return (
      <div className="instructor-assignment-loading">
        Loading your approved courses...
      </div>
    );
  }

  return (
    <div className="instructor-assignment-form-page">
      <button
        type="button"
        className="instructor-assignment-back"
        onClick={() => navigate("/instructor/assignments")}
      >
        <ArrowLeft size={18} />
        Back to Assignments
      </button>

      <div className="instructor-assignment-form-heading">
        <h1>{isEditMode ? "Edit Assignment" : "Create Assignment"}</h1>
        <p>
        {isEditMode
            ? "Update the details of your assignment."
            : "Create an assignment for one of your approved courses."}
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="instructor-assignment-empty">
          <h3>No approved courses available</h3>
          <p>
            You can create assignments after your course has been approved.
          </p>
        </div>
      ) : (
        <form
          className="instructor-assignment-form"
          onSubmit={handleSubmit}
        >
          {error && (
            <div className="instructor-assignment-form-error">
              {error}
            </div>
          )}

          <div className="instructor-assignment-field">
            <label htmlFor="course">Select Course *</label>

            <select
              id="course"
              name="course"
              value={formData.course}
              onChange={handleChange}
              required
              disabled={isEditMode}
            >
              <option value="">Choose an approved course</option>

              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <div className="instructor-assignment-field">
            <label htmlFor="title">Assignment Title *</label>

            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Python Functions Assignment"
              required
            />
          </div>

          <div className="instructor-assignment-field">
            <label htmlFor="description">Description</label>

            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
              placeholder="Briefly describe this assignment..."
            />
          </div>

          <div className="instructor-assignment-field">
            <label htmlFor="instructions">Instructions</label>

            <textarea
              id="instructions"
              name="instructions"
              value={formData.instructions}
              onChange={handleChange}
              rows="5"
              placeholder="Explain what students need to do..."
            />
          </div>

          <div className="instructor-assignment-form-row">
            <div className="instructor-assignment-field">
              <label htmlFor="max_marks">Maximum Marks *</label>

              <input
                id="max_marks"
                type="number"
                name="max_marks"
                min="1"
                value={formData.max_marks}
                onChange={handleChange}
                required
              />
            </div>

            <div className="instructor-assignment-field">
              <label htmlFor="deadline">Submission Deadline *</label>

              <input
                id="deadline"
                type="datetime-local"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)}
                required
              />
            </div>
          </div>

          <div className="instructor-assignment-field">
            <label htmlFor="attachment">
              Assignment Attachment (Optional)
            </label>

            <label
              className="instructor-assignment-upload"
              htmlFor="attachment"
            >
              <Upload size={21} />

              <span>
                {attachment
                  ? attachment.name
                  : "Choose a file to attach"}
              </span>

              <small>PDF, DOCX or other supported files</small>
            </label>

            <input
              id="attachment"
              type="file"
              onChange={handleFileChange}
              hidden
            />

            {existingAttachment && !attachment && (
                <div className="instructor-assignment-selected-file">
                    <FileText size={16} />
                    <a
                    href={existingAttachment}
                    target="_blank"
                    rel="noreferrer"
                    >
                    View current attachment
                    </a>
                </div>
            )}

            {attachment && (
              <div className="instructor-assignment-selected-file">
                <FileText size={16} />
                {attachment.name}
                <button
                  type="button"
                  onClick={() => {
                    setAttachment(null);
                    document.getElementById("attachment").value = "";
                  }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="instructor-assignment-publish-option">
            <label>
              <input
                type="checkbox"
                name="is_published"
                checked={formData.is_published}
                onChange={handleChange}
              />

              <span>
                <strong>Publish this assignment immediately</strong>
                <small>
                  If unchecked, the assignment will be saved as a draft.
                </small>
              </span>
            </label>
          </div>

          <div className="instructor-assignment-form-actions">
            <button
              type="button"
              className="instructor-assignment-cancel"
              onClick={() => navigate("/instructor/assignments")}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="instructor-assignment-submit"
              disabled={saving}
            >
              {saving ? "Saving..." : isEditMode ? "Save Changes" : "Create Assignment"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default InstructorAssignmentForm;
