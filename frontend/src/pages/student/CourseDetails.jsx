
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import {
  BookOpen,
  GraduationCap,
  User,
  Clock,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  FileText,
  CheckCircle,
  ArrowLeft,
} from "lucide-react";

import {
  getCourseDetails,
  getCourseModules,
  getModuleLectures,
  enrollInCourse,
} from "../../services/courseService";


import { getMyEnrollments ,createPaymentOrder,verifyPayment} from "../../services/enrollmentService";
import { useAuth } from "../../context/AuthContext";
import CourseReviews from "../../components/CourseReviews";



const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    // Reuse the script if it has already been loaded.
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


function CourseDetails() {
  const { courseId } = useParams();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [lectures, setLectures] = useState({});

  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedModules, setExpandedModules] = useState({});
  const [loadingModules, setLoadingModules] = useState({});

  const [enrolling, setEnrolling] = useState(false);
  const [message, setMessage] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  // Load course details and modules.
  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        setLoading(true);
        setError("");

        const [courseData, moduleData, enrollmentData] =
          await Promise.all([
            getCourseDetails(courseId),
            getCourseModules(courseId),
            getMyEnrollments(),
          ]);

        const moduleList = Array.isArray(moduleData)
          ? moduleData
          : moduleData.results || [];

        const enrollmentList = Array.isArray(enrollmentData)
          ? enrollmentData
          : enrollmentData.results || [];

        setCourse(courseData);
        setModules(moduleList);

        setEnrolled(
          enrollmentList.some(
            (item) => item.course === courseId
          )
        );
      } catch (error) {
        console.error("Course details error:", error);
        setError(
          "Unable to load course information. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [courseId]);

  // Expand or collapse a module and load its lectures.
  const toggleModule = async (moduleId) => {
    const isExpanded = Boolean(expandedModules[moduleId]);

    setExpandedModules((previous) => ({
      ...previous,
      [moduleId]: !isExpanded,
    }));

    // Fetch lectures only when opening a module for the first time.
    if (!isExpanded && !lectures[moduleId]) {
      try {
        setLoadingModules((previous) => ({
          ...previous,
          [moduleId]: true,
        }));

        const data = await getModuleLectures(moduleId);

        const lectureList = Array.isArray(data)
          ? data
          : data.results || [];

        setLectures((previous) => ({
          ...previous,
          [moduleId]: lectureList,
        }));
      } catch (error) {
        console.error("Lecture fetching error:", error);

        setLectures((previous) => ({
          ...previous,
          [moduleId]: [],
        }));

        setMessage("Unable to load lectures for this module.");
      } finally {
        setLoadingModules((previous) => ({
          ...previous,
          [moduleId]: false,
        }));
      }
    }
  };

  // Enroll in a free course.
  const handleEnrollment = async () => {
    try {
      setEnrolling(true);
      setMessage("");

      await enrollInCourse(courseId);

      setEnrolled(true);
      setMessage("You have successfully enrolled in this course!");
    } catch (error) {
      console.error("Enrollment error:", error);

      const responseData = error.response?.data;

      setMessage(
        typeof responseData === "string"
          ? responseData
          : responseData?.detail ||
            "Unable to enroll in this course."
      );
    } finally {
      setEnrolling(false);
    }
  };


const handlePaidEnrollment = async () => {
  try {
    setPaymentProcessing(true);
    setMessage("");

    // Step 1: Load Razorpay Checkout.
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      setMessage(
        "Unable to load Razorpay. Please check your internet connection and try again."
      );
      return;
    }

    // Step 2: Ask Django to create a Razorpay order.
    const order = await createPaymentOrder(courseId);

    // Step 3: Configure Razorpay Checkout.
    const options = {
      key: order.razorpay_key_id,
      amount: order.amount,
      currency: order.currency,
      name: "Vertexon Learning Technologies",
      description: order.course_title,
      order_id: order.razorpay_order_id,

      handler: async function (response) {
        try {
          setMessage("Verifying your payment...");

          // Step 4: Verify payment through Django.
          const result = await verifyPayment({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });

          // Step 5: Grant access only after backend verification.
          setEnrolled(true);

          setMessage(
            result.message ||
              "Payment successful! You are now enrolled in this course."
          );
        } catch (error) {
          console.error("Payment verification error:", error);

          const responseData = error.response?.data;

          setMessage(
            responseData?.detail ||
              "Payment was received, but verification failed. Please contact support before attempting another payment."
          );
        } finally {
          setPaymentProcessing(false);
        }
      },

      modal: {
        ondismiss: function () {
          setPaymentProcessing(false);
          setMessage(
            "Payment window closed. You have not been enrolled."
          );
        },
      },

      theme: {
        color: "#1D4ED8",
      },
    };

    // Step 6: Open Razorpay Checkout.
    const razorpay = new window.Razorpay(options);

    razorpay.on("payment.failed", function (response) {
      console.error("Razorpay payment failed:", response.error);

      setPaymentProcessing(false);

      setMessage(
        response.error?.description ||
          "Payment failed. Please try again."
      );
    });

    razorpay.open();

  } catch (error) {
    console.error("Payment initiation error:", error);

    const responseData = error.response?.data;

    setMessage(
      responseData?.detail ||
        "Unable to initiate payment. Please try again."
    );

    setPaymentProcessing(false);
  }
};


  if (loading) {
    return (
      <div className="course-details-loading">
        Loading course information...
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="empty-courses">
        <h3>Course unavailable</h3>
        <p>{error || "We could not find this course."}</p>

        <Link to="/student/catalog" className="primary-button">
          Back to Course Catalog
        </Link>
      </div>
    );
  }

  const isFree = Number(course.price) === 0;

  return (
    <div className="student-dashboard course-details-page">

      <Link to="/student/catalog" className="course-back-link">
        <ArrowLeft size={17} />
        Back to Course Catalog
      </Link>

      {/* Course information */}
      <section className="course-details-hero">

        <div className="course-details-information">

          <span className="catalog-category">
            {course.category_name || "Uncategorized"}
          </span>

          <h1>{course.title}</h1>

          <p>{course.description}</p>

          <div className="course-details-meta">

            <span>
              <User size={16} />
              {course.instructor_name}
            </span>

            <span>
              <GraduationCap size={17} />
              {course.difficulty}
            </span>

            <span>
              <BookOpen size={17} />
              {modules.length} modules
            </span>

          </div>

          <div className="course-details-price">
            {isFree
              ? "Free"
              : `₹${Number(course.price).toLocaleString("en-IN")}`}
          </div>

          {enrolled ? (
            <button className="catalog-enrolled-button" disabled>
              <CheckCircle size={17} />
              Already Enrolled
            </button>
          ) : isFree ? (
            <button
              className="catalog-enroll-button"
              onClick={handleEnrollment}
              disabled={enrolling}
            >
              {enrolling ? "Enrolling..." : "Enroll Now"}
            </button>
          ) : (
            <button
              className="catalog-enroll-button"
              onClick={handlePaidEnrollment}
              disabled={paymentProcessing}
            >
              {paymentProcessing
                ? "Processing Payment..."
                : `Pay ₹${Number(course.price).toLocaleString("en-IN")} to Enroll`}
            </button>
          )}

          {message && (
            <p className="course-details-message">
              {message}
            </p>
          )}

        </div>

        <div className="course-details-image">
          {course.thumbnail ? (
            <img src={course.thumbnail} alt={course.title} />
          ) : (
            <div className="catalog-thumbnail-placeholder">
              <BookOpen size={65} />
            </div>
          )}
        </div>

      </section>

      {/* Course curriculum */}
      <section className="course-curriculum">

        <div className="section-heading">
          <div>
            <h2>Course Curriculum</h2>
            <p>
              Explore the modules and lectures included in this course.
            </p>
          </div>
        </div>

        {modules.length === 0 ? (
          <div className="empty-courses">
            <BookOpen size={30} />
            <h3>No modules available yet</h3>
            <p>The instructor hasn't added course content.</p>
          </div>
        ) : (

          
          <div className="course-modules-list">

            {modules.map((module, index) => (
              <div className="course-module-card" key={module.id}>

                <button
                  className="course-module-header"
                  onClick={() => toggleModule(module.id)}
                >

                  <div className="module-number">
                    {index + 1}
                  </div>

                  <div className="module-information">
                    <h3>{module.title}</h3>
                    <p>
                      {module.description || "Course module"}
                    </p>
                  </div>

                  {expandedModules[module.id] ? (
                    <ChevronUp size={20} />
                  ) : (
                    <ChevronDown size={20} />
                  )}

                </button>

                {expandedModules[module.id] && (
                  <div className="module-lectures">

                    {loadingModules[module.id] ? (
                      <p>Loading lectures...</p>
                    ) : lectures[module.id]?.length > 0 ? (

                      lectures[module.id].map((lecture, lectureIndex) => (
                        <Link
                            to={`/student/lectures/${lecture.id}`}
                            className="module-lecture"
                            key={lecture.id}
                          >

                          <div className="lecture-icon">
                            {lecture.has_video ? (
                              <PlayCircle size={18} />
                            ) : (
                              <FileText size={18} />
                            )}
                          </div>

                          <div className="lecture-information">
                            <h4>{lecture.title}</h4>

                            <p>
                              {lecture.description || "Lecture"}
                            </p>
                          </div>

                          <div className="lecture-meta">

                            {lecture.is_preview && (
                              <span className="lecture-preview">
                                Preview
                              </span>
                            )}

                            {lecture.duration_seconds > 0 && (
                              <span>
                                <Clock size={14} />
                                {Math.ceil(
                                  lecture.duration_seconds / 60
                                )} min
                              </span>
                            )}

                          </div>

                        </Link>
                      ))

                    ) : (
                      <p>No lectures available in this module.</p>
                    )}

                  </div>
                )}

              </div>
            ))}

          </div>
        )}

      </section>

      {/* Course Reviews and Ratings */}
      <CourseReviews
        courseId={courseId}
        enrolled={enrolled}
        user={user}
      />

    </div>
  );
}

export default CourseDetails;
