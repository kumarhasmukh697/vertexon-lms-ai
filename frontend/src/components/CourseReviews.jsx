
import { useEffect, useState } from "react";
import { Star, MessageSquare, Pencil, Trash2, Send, X } from "lucide-react";

import {
  getCourseReviews,
  createCourseReview,
  updateCourseReview,
  deleteCourseReview,
} from "../services/courseService";

import "../styles/course-reviews.css";


function CourseReviews({ courseId, enrolled, user }) {

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const [editingReview, setEditingReview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const isStudent = user?.role?.toLowerCase() === "student";

  const myReview = reviews.find(
    (review) => review.student === user?.id
  );

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) /
      reviews.length
    : 0;


  const fetchReviews = async () => {

    try {

      setLoading(true);
      setError("");

      const data = await getCourseReviews(courseId);

      const reviewList = Array.isArray(data)
        ? data
        : data.results || [];

      setReviews(reviewList);

    } catch (err) {

      console.error("Reviews loading error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load course reviews."
      );

    } finally {

      setLoading(false);

    }

  };


  useEffect(() => {

    fetchReviews();

  }, [courseId]);


  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      setSaving(true);
      setError("");
      setMessage("");

      const reviewData = {
        rating,
        comment: comment.trim(),
      };

      if (editingReview) {

        await updateCourseReview(
          editingReview.id,
          reviewData
        );

        setMessage("Your review has been updated.");

      } else {

        await createCourseReview(
          courseId,
          reviewData
        );

        setMessage("Your review has been submitted.");

      }

      setEditingReview(null);
      setRating(5);
      setComment("");

      await fetchReviews();

    } catch (err) {

      console.error("Review submission error:", err);

      const responseData = err.response?.data;

      setError(
        responseData?.detail ||
        responseData?.rating?.[0] ||
        responseData?.non_field_errors?.[0] ||
        "Unable to save your review."
      );

    } finally {

      setSaving(false);

    }

  };


  const handleEdit = (review) => {

    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment || "");

    setMessage("");
    setError("");

    document.getElementById("course-review-form")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

  };


  const handleDelete = async (reviewId) => {

    const confirmed = window.confirm(
      "Are you sure you want to delete your review?"
    );

    if (!confirmed) return;

    try {

      setDeletingId(reviewId);
      setError("");
      setMessage("");

      await deleteCourseReview(reviewId);

      setReviews((previous) =>
        previous.filter((review) => review.id !== reviewId)
      );

      setMessage("Your review has been deleted.");

      if (editingReview?.id === reviewId) {
        setEditingReview(null);
        setRating(5);
        setComment("");
      }

    } catch (err) {

      console.error("Review deletion error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to delete your review."
      );

    } finally {

      setDeletingId(null);

    }

  };


  const cancelEdit = () => {

    setEditingReview(null);
    setRating(5);
    setComment("");

    setError("");
    setMessage("");

  };


  const renderStars = (value, interactive = false) => {

    return (
      <div className="course-review-stars">

        {[1, 2, 3, 4, 5].map((star) => (

          <button
            key={star}
            type="button"
            className={`course-review-star ${
              star <= value ? "active" : ""
            }`}
            onClick={
              interactive
                ? () => setRating(star)
                : undefined
            }
            disabled={!interactive}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
          >

            <Star
              size={interactive ? 28 : 17}
              fill={star <= value ? "currentColor" : "none"}
            />

          </button>

        ))}

      </div>
    );

  };


  return (

    <section className="course-reviews-section">

      <div className="course-reviews-heading">

        <div>
          <span className="course-reviews-label">
            <MessageSquare size={16} />
            Student Feedback
          </span>

          <h2>Course Reviews</h2>

          <p>See what students think about this course.</p>
        </div>

      </div>


      {/* Rating summary */}

      <div className="course-rating-summary">

        <div className="course-rating-main">

          <h3>{averageRating.toFixed(1)}</h3>

          {renderStars(Math.round(averageRating))}

          <p>
            {reviews.length}{" "}
            {reviews.length === 1 ? "Review" : "Reviews"}
          </p>

        </div>


        <div className="course-rating-breakdown">

          {[5, 4, 3, 2, 1].map((star) => {

            const count = reviews.filter(
              (review) => review.rating === star
            ).length;

            const percentage = reviews.length
              ? (count / reviews.length) * 100
              : 0;

            return (

              <div className="course-rating-row" key={star}>

                <span>{star} <Star size={13} fill="currentColor" /></span>

                <div className="course-rating-track">
                  <div
                    className="course-rating-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <span>{count}</span>

              </div>

            );

          })}

        </div>

      </div>


      {/* Review form */}

      {isStudent && enrolled && !myReview && !editingReview && (

        <form
          id="course-review-form"
          className="course-review-form"
          onSubmit={handleSubmit}
        >

          <h3>Share your experience</h3>

          <p>How would you rate this course?</p>

          {renderStars(rating, true)}

          <label htmlFor="course-review-comment">
            Your Review
          </label>

          <textarea
            id="course-review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell other students about your learning experience..."
            maxLength={2000}
            rows={4}
          />

          <div className="course-review-form-footer">

            <span>{comment.length}/2000 characters</span>

            <button type="submit" disabled={saving}>
              <Send size={16} />
              {saving ? "Submitting..." : "Submit Review"}
            </button>

          </div>

        </form>

      )}


      {/* Edit form */}

      {editingReview && (

        <form
          id="course-review-form"
          className="course-review-form"
          onSubmit={handleSubmit}
        >

          <h3>Edit your review</h3>

          <p>Update your rating and feedback.</p>

          {renderStars(rating, true)}

          <label htmlFor="course-review-comment">
            Your Review
          </label>

          <textarea
            id="course-review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={2000}
            rows={4}
          />

          <div className="course-review-form-footer">

            <span>{comment.length}/2000 characters</span>

            <div className="course-review-form-actions">

              <button
                type="button"
                className="course-review-cancel"
                onClick={cancelEdit}
              >
                <X size={16} />
                Cancel
              </button>

              <button type="submit" disabled={saving}>
                <Pencil size={16} />
                {saving ? "Saving..." : "Update Review"}
              </button>

            </div>

          </div>

        </form>

      )}


      {message && (
        <div className="course-review-success">
          {message}
        </div>
      )}

      {error && (
        <div className="course-review-error">
          {error}
        </div>
      )}


      {/* Reviews list */}

      <div className="course-review-list">

        {loading ? (

          <p className="course-review-empty">
            Loading reviews...
          </p>

        ) : reviews.length === 0 ? (

          <div className="course-review-empty">
            <MessageSquare size={30} />
            <h3>No reviews yet</h3>
            <p>Be the first student to review this course.</p>
          </div>

        ) : (

          reviews.map((review) => {

            const isOwner = review.student === user?.id;

            return (

              <article
                className="course-review-card"
                key={review.id}
              >

                <div className="course-review-card-header">

                  <div className="course-review-avatar">
                    {(review.student_name || "S")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="course-review-author">

                    <h4>
                      {review.student_name || "Student"}
                    </h4>

                    <span>
                      {new Date(review.created_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </span>

                  </div>

                  <div className="course-review-card-rating">
                    {renderStars(review.rating)}
                  </div>

                </div>


                {review.comment && (
                  <p className="course-review-comment">
                    {review.comment}
                  </p>
                )}


                {isOwner && (

                  <div className="course-review-owner-actions">

                    <button
                      type="button"
                      onClick={() => handleEdit(review)}
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(review.id)}
                      disabled={deletingId === review.id}
                    >
                      <Trash2 size={14} />
                      {deletingId === review.id ? "Deleting..." : "Delete"}
                    </button>

                  </div>

                )}

              </article>

            );

          })

        )}

      </div>

    </section>

  );

}

export default CourseReviews;
