
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Save,
  LoaderCircle,
  AlertCircle,
  BookOpen,
  ImagePlus,
} from "lucide-react";

import {
  createCourse,
  updateCourse,
  getCourseDetails,
  getCourseCategories,
} from "../../services/courseService";

import "../../styles/assignment.css";

function CourseForm() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(courseId);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [thumbnail, setThumbnail] = useState(null);
  const [existingThumbnail, setExistingThumbnail] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    difficulty: "beginner",
    price: "0",
  });

  useEffect(() => {
    const fetchFormData = async () => {
      try {
        setLoading(true);
        setError("");

        const categoryData = await getCourseCategories();

        const categoryList = Array.isArray(categoryData)
          ? categoryData
          : categoryData.results || [];

        setCategories(categoryList);

        if (isEditing) {
          const course = await getCourseDetails(courseId);

          setForm({
            title: course.title || "",
            description: course.description || "",
            category: course.category || "",
            difficulty: course.difficulty || "beginner",
            price: String(course.price ?? "0"),
          });

          setExistingThumbnail(course.thumbnail || "");
        }
      } catch (err) {
        console.error("Course form loading error:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load course information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFormData();
  }, [courseId, isEditing]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const getErrorMessage = (data) => {
    if (!data) {
      return "Something went wrong. Please try again.";
    }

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

    if (!form.title.trim() || !form.description.trim()) {
      setError("Course title and description are required.");
      return;
    }

    if (!form.category) {
      setError("Please select a course category.");
      return;
    }

    if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
      setError("Please enter a valid course price.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("title", form.title.trim());
      formData.append("description", form.description.trim());
      formData.append("category", form.category);
      formData.append("difficulty", form.difficulty);
      formData.append("price", form.price);

      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      if (isEditing) {
        await updateCourse(courseId, formData);
      } else {
        await createCourse(formData);
      }

      navigate("/instructor/courses", {
        replace: true,
        state: {
          message: isEditing
            ? "Course updated successfully."
            : "Course created successfully. It is now awaiting approval.",
        },
      });
    } catch (err) {
      console.error("Course saving error:", err);

      setError(
        getErrorMessage(err.response?.data) ||
        "Unable to save your course. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="assignment-loading">
        <LoaderCircle size={27} className="assignment-spin" />
        <p>Loading course information...</p>
      </div>
    );
  }

  return (
    <div className="student-dashboard course-form-page">

      <Link
        to="/instructor/courses"
        className="assignment-back-link"
      >
        <ArrowLeft size={17} />
        Back to My Courses
      </Link>

      <div className="course-form-card">

        <div className="course-form-heading">
          <div className="course-form-icon">
            <BookOpen size={25} />
          </div>

          <div>
            <h1>
              {isEditing ? "Edit Course" : "Create New Course"}
            </h1>

            <p>
              {isEditing
                ? "Update your course information."
                : "Provide the information needed to create your course."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="course-form">

          <div className="course-form-field">
            <label htmlFor="course-title">
              Course Title *
            </label>

            <input
              id="course-title"
              name="title"
              type="text"
              placeholder="Example: Complete Python Programming"
              value={form.title}
              onChange={handleChange}
              maxLength={200}
              required
            />
          </div>

          <div className="course-form-field">
            <label htmlFor="course-description">
              Course Description *
            </label>

            <textarea
              id="course-description"
              name="description"
              rows="6"
              placeholder="Describe what students will learn in this course..."
              value={form.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="course-form-row">

            <div className="course-form-field">
              <label htmlFor="course-category">
                Category *
              </label>

              <select
                id="course-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="course-form-field">
              <label htmlFor="course-difficulty">
                Difficulty *
              </label>

              <select
                id="course-difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

          </div>

          <div className="course-form-field">
            <label htmlFor="course-price">
              Course Price (₹) *
            </label>

            <input
              id="course-price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              required
            />

            <span className="course-form-hint">
              Enter 0 if this is a free course.
            </span>
          </div>

          <div className="course-form-field">
            <label htmlFor="course-thumbnail">
              Course Thumbnail
            </label>

            {existingThumbnail && !thumbnail && (
              <div className="course-existing-thumbnail">
                <img
                  src={existingThumbnail}
                  alt="Current course thumbnail"
                />

                <span>Current course thumbnail</span>
              </div>
            )}

            <div className="course-thumbnail-input">
              <ImagePlus size={22} />

              <input
                id="course-thumbnail"
                type="file"
                accept="image/*"
                onChange={(event) =>
                  setThumbnail(event.target.files?.[0] || null)
                }
              />

              <span>
                {thumbnail
                  ? thumbnail.name
                  : "Choose a course thumbnail"}
              </span>
            </div>

            <span className="course-form-hint">
              Upload an image for your course. Leave empty to keep the existing thumbnail when editing.
            </span>
          </div>

          {error && (
            <div className="assignment-form-error">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="course-form-actions">

            <Link
              to="/instructor/courses"
              className="course-cancel-button"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="assignment-primary-button"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="assignment-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  {isEditing ? "Save Changes" : "Create Course"}
                </>
              )}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default CourseForm;
