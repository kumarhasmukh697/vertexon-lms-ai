
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BookOpen,
  Search,
  GraduationCap,
  Clock,
  User,
  CheckCircle,
  RefreshCw,
  Star,
} from "lucide-react";

import {
  getAllCourses,
  getCourseCategories,
  enrollInCourse,
} from "../../services/courseService";

import { getMyEnrollments,createPaymentOrder,verifyPayment } from "../../services/enrollmentService";



const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};


function CourseCatalog() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState("ALL");

  const [enrollingCourse, setEnrollingCourse] = useState(null);
  const [enrollmentError, setEnrollmentError] = useState("");
  const [enrollmentSuccess, setEnrollmentSuccess] = useState("");

  // Fetch courses, categories and existing enrollments.
  const fetchCatalogData = async () => {
    try {
      setLoading(true);
      setError("");

      const [courseData, categoryData, enrollmentData] =
        await Promise.all([
          getAllCourses(),
          getCourseCategories(),
          getMyEnrollments(),
        ]);

      setCourses(
        Array.isArray(courseData)
          ? courseData
          : courseData.results || []
      );

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData.results || []
      );

      setEnrollments(
        Array.isArray(enrollmentData)
          ? enrollmentData
          : enrollmentData.results || []
      );
    } catch (error) {
      console.error("Course catalog error:", error);
      setError("Unable to load the course catalog. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalogData();
  }, []);

  // Identify already enrolled courses.
  const enrolledCourseIds = useMemo(() => {
    return new Set(
      enrollments.map((item) => item.course)
    );
  }, [enrollments]);

  // Search and filter courses.
  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.instructor_name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "ALL" ||
        course.category === selectedCategory;

      const matchesDifficulty =
        selectedDifficulty === "ALL" ||
        course.difficulty === selectedDifficulty;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesDifficulty
      );
    });
  }, [
    courses,
    searchTerm,
    selectedCategory,
    selectedDifficulty,
  ]);

  // Enroll in a course.
  const handleEnrollment = async (courseId) => {
    try {
      setEnrollingCourse(courseId);
      setEnrollmentError("");
      setEnrollmentSuccess("");

      const enrollment = await enrollInCourse(courseId);

      setEnrollments((previous) => [
        ...previous,
        enrollment,
      ]);

      setEnrollmentSuccess("Successfully enrolled in the course!");
    } catch (error) {
      console.error("Course enrollment error:", error);

      const responseData = error.response?.data;

      const errorMessage =
        typeof responseData === "string"
          ? responseData
          : responseData?.detail ||
            responseData?.non_field_errors?.[0] ||
            "Unable to enroll in this course. Please try again.";

      setEnrollmentError(errorMessage);
    } finally {
      setEnrollingCourse(null);
    }
  };



const handlePaidEnrollment = async (courseId) => {
  try {
    setEnrollingCourse(courseId);
    setEnrollmentError("");
    setEnrollmentSuccess("");

    // Load Razorpay Checkout.
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      throw new Error("Unable to load Razorpay Checkout.");
    }

    // Create the order through Django.
    const order = await createPaymentOrder(courseId);

    const options = {
      key: order.razorpay_key_id,
      amount: order.amount,
      currency: order.currency,
      name: "Vertexon Learning Technologies",
      description: order.course_title,
      order_id: order.razorpay_order_id,

      handler: async function (response) {
        try {
          // Verify payment through Django.
          const result = await verifyPayment({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });

          // Fetch the updated enrollment list.
          const enrollmentData = await getMyEnrollments();

          const enrollmentList = Array.isArray(enrollmentData)
            ? enrollmentData
            : enrollmentData.results || [];

          setEnrollments(enrollmentList);

          setEnrollmentSuccess(
            result.message ||
              "Payment successful! You are now enrolled."
          );
        } catch (error) {
          console.error("Payment verification error:", error);

          setEnrollmentError(
            "Payment may have been received, but enrollment confirmation failed. Please check My Enrollments before attempting another payment."
          );
        } finally {
          setEnrollingCourse(null);
        }
      },

      modal: {
        ondismiss: function () {
          setEnrollingCourse(null);
          setEnrollmentError(
            "Payment window closed. No enrollment was created through this attempt."
          );
        },
      },

      theme: {
        color: "#1D4ED8",
      },
    };

    const razorpay = new window.Razorpay(options);

    razorpay.on("payment.failed", function (response) {
      console.error("Razorpay payment failed:", response.error);

      setEnrollingCourse(null);

      setEnrollmentError(
        response.error?.description ||
          "Payment failed. Please try again."
      );
    });

    razorpay.open();

  } catch (error) {
    console.error("Payment initiation error:", error);

    const responseData = error.response?.data;

    setEnrollmentError(
      responseData?.detail ||
        error.message ||
        "Unable to initiate payment. Please try again."
    );

    setEnrollingCourse(null);
  }
};


  return (
    <div className="student-dashboard course-catalog-page">

      {/* Page heading */}
      <section className="catalog-heading">
        <div>
          <span className="welcome-label">
            EXPLORE AND LEARN
          </span>

          <h1>Course Catalog</h1>

          <p>
            Discover courses, develop new skills and achieve your learning goals.
          </p>
        </div>

        <div className="catalog-heading-icon">
          <GraduationCap size={55} />
        </div>
      </section>

      {/* Search and filters */}
      <section className="catalog-controls">

        <div className="catalog-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search courses, topics or instructors..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="catalog-filter-row">

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
          >
            <option value="ALL">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(event) => setSelectedDifficulty(event.target.value)}
          >
            <option value="ALL">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <button
            className="refresh-courses-button"
            onClick={fetchCatalogData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>
      </section>

      {/* Enrollment messages */}
      {enrollmentSuccess && (
        <div className="catalog-message success">
          <CheckCircle size={18} />
          {enrollmentSuccess}
        </div>
      )}

      {enrollmentError && (
        <div className="catalog-message error">
          {enrollmentError}
        </div>
      )}

      {/* Course count */}
      <div className="catalog-results-heading">
        <div>
          <h2>Explore Courses</h2>
          <p>
            {loading
              ? "Loading courses..."
              : `${filteredCourses.length} courses found`}
          </p>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="empty-courses">
          <p>Loading available courses...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="empty-courses">
          <h3>Unable to load courses</h3>
          <p>{error}</p>

          <button
            className="primary-button"
            onClick={fetchCatalogData}
          >
            Try Again
          </button>
        </div>
      )}

      {/* No courses */}
      {!loading && !error && filteredCourses.length === 0 && (
        <div className="empty-courses">
          <div className="empty-icon">
            <Search size={28} />
          </div>

          <h3>No courses found</h3>

          <p>
            Try changing your search or filters to find courses.
          </p>
        </div>
      )}

      {/* Course cards */}
      {!loading && !error && filteredCourses.length > 0 && (
        <div className="catalog-courses-grid">

          {filteredCourses.map((course) => {
            const isEnrolled = enrolledCourseIds.has(course.id);

            return (
              <article className="catalog-course-card" key={course.id} onClick={() => navigate(`/student/courses/${course.id}`)}>

                {/* Course thumbnail */}
                <div className="catalog-course-thumbnail">

                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                    />
                  ) : (
                    <div className="catalog-thumbnail-placeholder">
                      <BookOpen size={45} />
                    </div>
                  )}

                  <span className="catalog-difficulty">
                    {course.difficulty}
                  </span>

                </div>

                {/* Course information */}
                <div className="catalog-course-content">

                  <span className="catalog-category">
                    {course.category_name || "Uncategorized"}
                  </span>

                  <h3>{course.title}</h3>

                  <p className="catalog-description">
                    {course.description}
                  </p>

                  <div className="catalog-instructor">
                    <User size={15} />
                    <span>{course.instructor_name}</span>
                  </div>

                  <div className="catalog-course-rating">
                    <Star
                      size={16}
                      fill="#FBBF24"
                      color="#FBBF24"
                    />

                    {course.average_rating !== null &&
                    course.average_rating !== undefined ? (
                      <>
                        <strong>{Number(course.average_rating).toFixed(1)}</strong>
                        <span>
                          ({course.total_reviews}{" "}
                          {course.total_reviews === 1 ? "review" : "reviews"})
                        </span>
                      </>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </div>

                  <div className="catalog-course-footer">

                    <div className="catalog-price">
                      {Number(course.price) === 0
                        ? "Free"
                        : `₹${Number(course.price).toLocaleString("en-IN")}`}
                    </div>

                    {isEnrolled ? (
                      <button
                        className="catalog-enrolled-button"
                        disabled
                      >
                        <CheckCircle size={16} />
                        Enrolled
                      </button>
                    ) : (
                      
                    <button
                      className="catalog-enroll-button"
                      onClick={(event) => {
                        event.stopPropagation();

                        if (Number(course.price) === 0) {
                          handleEnrollment(course.id);
                        } else {
                          handlePaidEnrollment(course.id);
                        }
                      }}
                      disabled={enrollingCourse === course.id}
                    >
                      {enrollingCourse === course.id
                        ? "Processing..."
                        : Number(course.price) === 0
                          ? "Enroll Now"
                          : `Pay ₹${Number(course.price).toLocaleString("en-IN")} to Enroll`}
                    </button>

                    )}

                  </div>

                </div>

              </article>
            );
          })}

        </div>
      )}

    </div>
  );
}

export default CourseCatalog;
