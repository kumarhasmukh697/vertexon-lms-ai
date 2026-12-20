import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  BookOpen,
  FileText,
  PlayCircle,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  getLectureDetails,
  getLectureMediaAccess,
} from "../../services/courseService";

import { updateLectureProgress } from "../../services/enrollmentService";

import "../../styles/lecture-learning.css";


function LectureLearning() {

  const { lectureId } = useParams();

  const videoRef = useRef(null);
  // const lastSavedTime = useRef(0);
  const progressRequestInProgress = useRef(false);
  const progressUnavailable = useRef(false);

  const [lecture, setLecture] = useState(null);
  const [media, setMedia] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");

  // Fetch lecture information and protected media URLs.
  useEffect(() => {

    const fetchLectureData = async () => {

      try {

        setLoading(true);
        setError("");

        const lectureData = await getLectureDetails(lectureId);

        const mediaData = await getLectureMediaAccess(lectureId);

        setLecture(lectureData);
        setMedia(mediaData);

      } catch (err) {

        console.error("Lecture loading error:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load this lecture. Please try again."
        );

      } finally {

        setLoading(false);

      }

    };

    fetchLectureData();

  }, [lectureId]);


  // Save watched time to the backend.
  const saveProgress = async (watchedSeconds, isCompleted = false) => {

    if (progressUnavailable.current || progressRequestInProgress.current) {
      return;
    }

    try {

      progressRequestInProgress.current = true;

      await updateLectureProgress(
        lectureId,
        watchedSeconds,
        isCompleted
      );

      // lastSavedTime.current = watchedSeconds;

      if (isCompleted) {
        setCompleted(true);
        setProgressMessage("Lecture completed successfully!");
      }

    } catch (err) {

      console.error("Lecture progress error:", err);

      // Preview-only students may watch without being enrolled.
      // They cannot save enrollment progress.
      progressUnavailable.current = true;

    } finally {

      progressRequestInProgress.current = false;

    }

  };


  // Save progress periodically while the video is playing.
  // const handleTimeUpdate = () => {

  //   const video = videoRef.current;

  //   if (!video || !video.duration) {
  //     return;
  //   }

  //   const currentTime = Math.floor(video.currentTime);

  //   if (currentTime - lastSavedTime.current >= 10) {
  //     saveProgress(currentTime);
  //   }

  // };


  // Save progress when the student pauses the video.
  // const handleVideoPause = () => {

  //   const video = videoRef.current;

  //   if (!video || video.ended) {
  //     return;
  //   }

  //   const currentTime = Math.floor(video.currentTime);

  //   if (currentTime > lastSavedTime.current) {
  //     saveProgress(currentTime);
  //   }

  // };


  // Mark the lecture complete when the video finishes.
  const handleVideoEnded = () => {

    const video = videoRef.current;

    if (!video) {
      return;
    }

    saveProgress(
      Math.floor(video.duration),
      true
    );

  };


  // Manually mark the lecture as completed.
  const handleMarkCompleted = async () => {

    const video = videoRef.current;

    const watchedSeconds = video
      ? Math.floor(video.currentTime)
      : 0;

    await saveProgress(watchedSeconds, true);

  };


  if (loading) {

    return (
      <div className="lecture-loading">
        <LoaderCircle className="lecture-loading-icon" size={30} />
        <p>Loading lecture...</p>
      </div>
    );

  }


  if (error || !lecture) {

    return (
      <div className="lecture-error">

        <AlertCircle size={35} />

        <h2>Unable to open lecture</h2>

        <p>{error || "Lecture not found."}</p>

        <Link to="/student/courses" className="lecture-back-button">
          Back to My Courses
        </Link>

      </div>

    );

  }


  return (

    <div className="student-dashboard lecture-learning-page">

      <Link
        to="/student/courses"
        className="lecture-back-link"
      >
        <ArrowLeft size={17} />
        Back to My Courses
      </Link>


      {/* Lecture heading */}
      <section className="lecture-page-header">

        <div>
          <span className="lecture-page-label">
            <BookOpen size={15} />
            Course Lecture
          </span>

          <h1>{lecture.title}</h1>

          <p>
            {lecture.description || "Start learning this lecture."}
          </p>
        </div>

        {lecture.is_preview && (
          <span className="lecture-preview-badge">
            Preview Lecture
          </span>
        )}

      </section>


      {/* Video player */}
      {media?.video_url && (

        <section className="lecture-video-section">

          <div className="lecture-video-container">

            <video
              ref={videoRef}
              controls
              preload="metadata"
              // onTimeUpdate={handleTimeUpdate}
              // onPause={handleVideoPause}
              onEnded={handleVideoEnded}
            >
              <source
                src={media.video_url}
                type="video/mp4"
              />

              Your browser does not support video playback.
            </video>

          </div>

        </section>

      )}


      {/* Lecture information */}
      <div className="lecture-content-grid">

        <section className="lecture-description-card">

          <h2>About this lecture</h2>

          <p>
            {lecture.description || "No description available."}
          </p>

          {lecture.transcript && (

            <div className="lecture-transcript">

              <h3>Lecture Transcript</h3>

              <p>{lecture.transcript}</p>

            </div>

          )}

          {lecture.duration_seconds > 0 && (

            <div className="lecture-duration">

              <PlayCircle size={17} />

              {Math.ceil(lecture.duration_seconds / 60)} minutes

            </div>

          )}

        </section>


        {/* PDF material */}
        {media?.pdf_url && (

          <section className="lecture-material-card">

            <div className="lecture-material-heading">

              <FileText size={21} />

              <div>
                <h2>Study Material</h2>
                <p>Additional PDF material for this lecture.</p>
              </div>

            </div>

            <a
              href={media.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="lecture-pdf-link"
            >
              <FileText size={18} />
              Open Lecture PDF
            </a>

          </section>

        )}

      </div>


      {/* Completion section */}
      <section className="lecture-completion-card">

        <div>

          <h2>Your Learning Progress</h2>

          <p>
            {completed
              ? "You have completed this lecture."
              : "Finish this lecture and mark it as completed."}
          </p>

          {progressMessage && (
            <p className="lecture-progress-message">
              {progressMessage}
            </p>
          )}

        </div>

        <button
          className="lecture-complete-button"
          onClick={handleMarkCompleted}
          disabled={completed}
        >
          <CheckCircle size={18} />

          {completed ? "Completed" : "Mark as Completed"}

        </button>

      </section>

    </div>

  );

}

export default LectureLearning;