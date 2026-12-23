
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  BookOpen,
  Layers3,
  AlertCircle,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from "lucide-react";

import {
  getCourseDetails,
  getCourseModules,
  createCourseModule,
  updateCourseModule,
  deleteCourseModule,
} from "../../services/courseService";

import "../../styles/assignment.css";

function CourseCurriculum() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingModule, setEditingModule] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    order: "1",
  });

  const fetchCurriculum = async () => {
    try {
      setLoading(true);
      setError("");

      const [courseData, modulesData] = await Promise.all([
        getCourseDetails(courseId),
        getCourseModules(courseId),
      ]);

      setCourse(courseData);

      const moduleList = Array.isArray(modulesData)
        ? modulesData
        : modulesData.results || [];

      setModules(moduleList);
    } catch (err) {
      console.error("Curriculum loading error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load this course curriculum."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurriculum();
  }, [courseId]);

  const openCreateForm = () => {
    setEditingModule(null);
    setFormError("");

    setFormData({
      title: "",
      description: "",
      order: String(modules.length + 1),
    });

    setShowForm(true);
  };

  const openEditForm = (module) => {
    setEditingModule(module);
    setFormError("");

    setFormData({
      title: module.title || "",
      description: module.description || "",
      order: String(module.order || 1),
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingModule(null);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const title = formData.title.trim();
    const order = Number(formData.order);

    if (!title) {
      setFormError("Please enter a module title.");
      return;
    }

    if (
      !Number.isInteger(order) ||
      order < 1
    ) {
      setFormError("Module order must be a positive whole number.");
      return;
    }

    const moduleData = {
      title,
      description: formData.description.trim(),
      order,
    };

    try {
      setSaving(true);

      if (editingModule) {
        await updateCourseModule(
          editingModule.id,
          moduleData
        );
      } else {
        await createCourseModule(
          courseId,
          moduleData
        );
      }

      setShowForm(false);
      setEditingModule(null);

      await fetchCurriculum();
    } catch (err) {
      console.error("Module save error:", err);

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

        setFormError(messages || "Unable to save module.");
      } else {
        setFormError("Unable to save module. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (module) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${module.title}"? All lectures inside this module will also be deleted.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(module.id);
      setError("");

      await deleteCourseModule(module.id);

      setModules((previous) =>
        previous.filter((item) => item.id !== module.id)
      );
    } catch (err) {
      console.error("Module deletion error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to delete this module. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="instructor-courses-loading">
        <RefreshCw size={24} className="instructor-spin" />
        <p>Loading course curriculum...</p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="instructor-curriculum-page">
        <button
          className="instructor-assignment-back"
          onClick={() => navigate("/instructor/courses")}
        >
          <ArrowLeft size={18} />
          Back to My Courses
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
        onClick={() => navigate("/instructor/courses")}
      >
        <ArrowLeft size={18} />
        Back to My Courses
      </button>

      <div className="instructor-curriculum-header">
        <div>
          <span className="assignment-page-label">
            <Layers3 size={17} />
            Course Curriculum
          </span>

          <h1>{course?.title}</h1>

          <p>
            Organize your course into modules and lectures.
          </p>
        </div>

        <div className="instructor-curriculum-header-actions">
          <div className="instructor-curriculum-count">
            <BookOpen size={19} />
            {modules.length} Modules
          </div>

          <button
            type="button"
            className="instructor-curriculum-add-button"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Add Module
          </button>
        </div>
      </div>

      {error && (
        <div className="instructor-assignment-form-error">
          {error}
        </div>
      )}

      {modules.length === 0 ? (
        <div className="instructor-assignment-empty">
          <div className="instructor-assignment-empty-icon">
            <Layers3 size={32} />
          </div>

          <h3>No modules added yet</h3>

          <p>
            Start organizing your course by adding its first module.
          </p>

          <button
            type="button"
            className="instructor-curriculum-add-button"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Create First Module
          </button>
        </div>
      ) : (
        <div className="instructor-curriculum-module-list">

          {modules.map((module, index) => (
            <div
              className="instructor-curriculum-module-card"
              key={module.id}
            >
              <div className="instructor-curriculum-module-number">
                {index + 1}
              </div>

              <div className="instructor-curriculum-module-info">
                <h3>{module.title}</h3>

                <p>
                  {module.description || "No module description."}
                </p>

                <span>Module order: {module.order}</span>
              </div>

              <div className="instructor-curriculum-module-actions">
                
                <Link
                    to={`/instructor/courses/${courseId}/modules/${module.id}/lectures`}
                    className="instructor-module-lectures-button"
                >
                <BookOpen size={15} />
                Manage Lectures
                </Link>

                <button
                  type="button"
                  className="instructor-module-edit-button"
                  onClick={() => openEditForm(module)}
                  title="Edit module"
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  type="button"
                  className="instructor-module-delete-button"
                  onClick={() => handleDelete(module)}
                  disabled={deletingId === module.id}
                  title="Delete module"
                >
                  <Trash2 size={15} />
                  {deletingId === module.id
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
          <div className="instructor-module-modal">

            <div className="instructor-module-modal-header">
              <div>
                <h2>
                  {editingModule ? "Edit Module" : "Create Module"}
                </h2>

                <p>
                  Enter the module information below.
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
                <label htmlFor="module-title">
                  Module Title *
                </label>

                <input
                  id="module-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Introduction to Python"
                  required
                />
              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="module-description">
                  Module Description
                </label>

                <textarea
                  id="module-description"
                  name="description"
                  rows="4"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe what students will learn in this module..."
                />
              </div>

              <div className="instructor-assignment-field">
                <label htmlFor="module-order">
                  Module Order *
                </label>

                <input
                  id="module-order"
                  type="number"
                  name="order"
                  min="1"
                  step="1"
                  value={formData.order}
                  onChange={handleChange}
                  required
                />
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
                    : editingModule
                      ? "Save Changes"
                      : "Create Module"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default CourseCurriculum;
