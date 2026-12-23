
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Video,
  FileText,
  Eye,
  X,
  Save,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  getCourseDetails,
  getCourseModule,
  getModuleLectures,
  createModuleLecture,
  updateModuleLecture,
  deleteModuleLecture,
} from "../../services/courseService";

import "../../styles/assignment.css";

function ModuleLectures() {
  const { courseId, moduleId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [module, setModule] = useState(null);
  const [lectures, setLectures] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);

  const [videoFile, setVideoFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    transcript: "",
    duration_seconds: "0",
    order: "1",
    is_preview: false,
  });

  const fetchLectures = async () => {
    try {
      setLoading(true);
      setError("");

      const [courseData, moduleData, lecturesData] =
        await Promise.all([
          getCourseDetails(courseId),
          getCourseModule(moduleId),
          getModuleLectures(moduleId),
        ]);

      if (moduleData.course !== courseId) {
        throw new Error("This module does not belong to the selected course.");
      }

      setCourse(courseData);
      setModule(moduleData);

      const lectureList = Array.isArray(lecturesData)
        ? lecturesData
        : lecturesData.results || [];

      setLectures(lectureList);
    } catch (err) {
      console.error("Lecture loading error:", err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load lectures. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLectures();
  }, [courseId, moduleId]);

  const resetForm = () => {
    setEditingLecture(null);
    setVideoFile(null);
    setPdfFile(null);
    setFormError("");

    setFormData({
      title: "",
      description: "",
      transcript: "",
      duration_seconds: "0",
      order: String(lectures.length + 1),
      is_preview: false,
    });
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (lecture) => {
    setEditingLecture(lecture);
    setVideoFile(null);
    setPdfFile(null);
    setFormError("");

    setFormData({
      title: lecture.title || "",
      description: lecture.description || "",
      transcript: lecture.transcript || "",
      duration_seconds: String(lecture.duration_seconds ?? 0),
      order: String(lecture.order || 1),
      is_preview: Boolean(lecture.is_preview),
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const title = formData.title.trim();
    const duration = Number(formData.duration_seconds);
    const order = Number(formData.order);

    if (!title) {
      setFormError("Please enter a lecture title.");
      return;
    }

    if (!Number.isInteger(duration) || duration < 0) {
      setFormError("Duration must be a whole number of seconds.");
      return;
    }

    if (!Number.isInteger(order) || order < 1) {
      setFormError("Lecture order must be a positive whole number.");
      return;
    }

    try {
      setSaving(true);

      const data = new FormData();

      data.append("title", title);
      data.append("description", formData.description.trim());
      data.append("transcript", formData.transcript);
      data.append("duration_seconds", String(duration));
      data.append("order", String(order));
      data.append("is_preview", String(formData.is_preview));

      if (videoFile) {
        data.append("video", videoFile);
      }

      if (pdfFile) {
        data.append("pdf_material", pdfFile);
      }

      if (editingLecture) {
        await updateModuleLecture(editingLecture.id, data);
      } else {
        await createModuleLecture(moduleId, data);
      }

      setShowForm(false);
      resetForm();

      await fetchLectures();
    } catch (err) {
      console.error("Lecture save error:", err);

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

        setFormError(messages || "Unable to save lecture.");
      } else {
        setFormError("Unable to save lecture. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lecture) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lecture.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(lecture.id);
      setError("");

      await deleteModuleLecture(lecture.id);

      setLectures((previous) =>
        previous.filter((item) => item.id !== lecture.id)
      );
    } catch (err) {
      console.error("Lecture deletion error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to delete this lecture. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDuration = (seconds) => {
    const total = Number(seconds) || 0;
    const minutes = Math.floor(total / 60);
    const remainingSeconds = total % 60;

    return `${minutes}m ${remainingSeconds}s`;
  };

  if (loading) {
    return (
      <div className="instructor-courses-loading">
        <RefreshCw size={24} className="instructor-spin" />
        <p>Loading module lectures...</p>
      </div>
    );
  }

  if (error && (!course || !module)) {
    return (
      <div className="instructor-curriculum-page">
        <button
          className="instructor-assignment-back"
          onClick={() =>
            navigate(`/instructor/courses/${courseId}/curriculum`)
          }
        >
          <ArrowLeft size={18} />
          Back to Curriculum
        </button>

        <div className="instructor-assignment-form-error">
          <AlertCircle size={18} />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="instructor-curriculum-page">

      <button
        className="instructor-assignment-back"
        onClick={() =>
          navigate(`/instructor/courses/${courseId}/curriculum`)
        }
      >
        <ArrowLeft size={18} />
        Back to Curriculum
      </button>

      <div className="instructor-curriculum-header">
        <div>
          <span className="assignment-page-label">
            <BookOpen size={17} />
            Lecture Management
          </span>

          <h1>{module?.title}</h1>

          <p>{course?.title}</p>
        </div>

        <div className="instructor-curriculum-header-actions">
          <div className="instructor-curriculum-count">
            <Video size={19} />
            {lectures.length} Lectures
          </div>

          <button
            type="button"
            className="instructor-curriculum-add-button"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Add Lecture
          </button>
        </div>
      </div>

      {error && (
        <div className="instructor-assignment-form-error">
          {error}
        </div>
      )}

      {lectures.length === 0 ? (
        <div className="instructor-assignment-empty">
          <div className="instructor-assignment-empty-icon">
            <Video size={32} />
          </div>

          <h3>No lectures added yet</h3>

          <p>
            Start adding lessons and learning materials to this module.
          </p>

          <button
            type="button"
            className="instructor-curriculum-add-button"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Add First Lecture
          </button>
        </div>
      ) : (
        <div className="instructor-lecture-list">

          {lectures.map((lecture, index) => (
            <div
              className="instructor-lecture-card"
              key={lecture.id}
            >
              <div className="instructor-curriculum-module-number">
                {index + 1}
              </div>

              <div className="instructor-lecture-info">
                <h3>{lecture.title}</h3>

                <p>
                  {lecture.description || "No lecture description."}
                </p>

                <div className="instructor-lecture-meta">
                  <span>{formatDuration(lecture.duration_seconds)}</span>

                  {lecture.has_video && (
                    <span className="instructor-lecture-file-badge">
                      <Video size={14} />
                      Video
                    </span>
                  )}

                  {lecture.has_pdf_material && (
                    <span className="instructor-lecture-file-badge">
                      <FileText size={14} />
                      PDF
                    </span>
                  )}

                  {lecture.is_preview && (
                    <span className="instructor-lecture-preview-badge">
                      <Eye size={14} />
                      Free Preview
                    </span>
                  )}
                </div>
              </div>

              <div className="instructor-curriculum-module-actions">
                <button
                  type="button"
                  className="instructor-module-edit-button"
                  onClick={() => openEditForm(lecture)}
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  type="button"
                  className="instructor-module-delete-button"
                  onClick={() => handleDelete(lecture)}
                  disabled={deletingId === lecture.id}
                >
                  <Trash2 size={15} />
                  {deletingId === lecture.id
                    ? "Deleting..."
                    : "Delete"}
                </button>
              </div>
            </div>
          ))}

        </div>
      )}

      {showForm && (
        <div className="instructor-module-modal-overlay">
          <div className="instructor-module-modal instructor-lecture-modal">

            <div className="instructor-module-modal-header">
              <div>
                <h2>
                  {editingLecture ? "Edit Lecture" : "Create Lecture"}
                </h2>

                <p>
                  Add lesson details and learning materials.
                </p>
              </div>

              <button
                type="button"
                className="instructor-module-modal-close"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              {formError && (
                <div className="instructor-assignment-form-error">
                  {formError}
                </div>
              )}

              <div className="instructor-assignment-field">
                <label htmlFor="lecture-title">
                  Lecture Title *
                </label>

                <input
                  id="lecture-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Introduction to Python Variables"
                  required
                />
              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="lecture-description">
                  Description
                </label>

                <textarea
                  id="lecture-description"
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe what students will learn..."
                />
              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="lecture-transcript">
                  Lecture Transcript
                </label>

                <textarea
                  id="lecture-transcript"
                  name="transcript"
                  rows="5"
                  value={formData.transcript}
                  onChange={handleChange}
                  placeholder="Enter the lecture transcript..."
                />
              </div>

              <div className="instructor-assignment-form-row">

                <div className="instructor-assignment-field">
                  <label htmlFor="lecture-duration">
                    Duration (seconds)
                  </label>

                  <input
                    id="lecture-duration"
                    type="number"
                    name="duration_seconds"
                    min="0"
                    step="1"
                    value={formData.duration_seconds}
                    onChange={handleChange}
                  />
                </div>

                <div className="instructor-assignment-field">
                  <label htmlFor="lecture-order">
                    Lecture Order *
                  </label>

                  <input
                    id="lecture-order"
                    type="number"
                    name="order"
                    min="1"
                    step="1"
                    value={formData.order}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="lecture-video">
                  Lecture Video
                </label>

                <input
                  id="lecture-video"
                  type="file"
                  accept="video/*"
                  onChange={(event) =>
                    setVideoFile(event.target.files?.[0] || null)
                  }
                />

                {editingLecture?.has_video && (
                  <small className="instructor-lecture-existing-file">
                    A video is already uploaded. Select a new file to replace it.
                  </small>
                )}

                {videoFile && (
                  <small className="instructor-lecture-selected-file">
                    Selected: {videoFile.name}
                  </small>
                )}
              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="lecture-pdf">
                  PDF Learning Material
                </label>

                <input
                  id="lecture-pdf"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(event) =>
                    setPdfFile(event.target.files?.[0] || null)
                  }
                />

                {editingLecture?.has_pdf_material && (
                  <small className="instructor-lecture-existing-file">
                    A PDF is already uploaded. Select a new file to replace it.
                  </small>
                )}

                {pdfFile && (
                  <small className="instructor-lecture-selected-file">
                    Selected: {pdfFile.name}
                  </small>
                )}
              </div>

              <div className="instructor-assignment-publish-option">
                <label>
                  <input
                    type="checkbox"
                    name="is_preview"
                    checked={formData.is_preview}
                    onChange={handleChange}
                  />

                  <span>
                    <strong>Make this lecture a free preview</strong>
                    <small>
                      Non-enrolled students can access this lecture when the course is approved.
                    </small>
                  </span>
                </label>
              </div>

              <div className="instructor-module-modal-actions">
                <button
                  type="button"
                  className="instructor-assignment-cancel"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="instructor-assignment-submit"
                  disabled={saving}
                >
                  <Save size={16} />

                  {saving
                    ? "Saving..."
                    : editingLecture
                      ? "Save Changes"
                      : "Create Lecture"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default ModuleLectures;
