import {
  GraduationCap,
  BookOpen,
  BrainCircuit,
  ShieldCheck
} from "lucide-react";
import "../styles/welcome.css";

function Welcome() {
  return (
    <main className="welcome-page">

      <header className="welcome-header">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={26} />
          </div>

          <div>
            <h2>Vertexon</h2>
            <span>Learning Technologies</span>
          </div>
        </div>

        <span className="header-label">
          Learning Management System
        </span>
      </header>

      <section className="welcome-content">

        <div className="welcome-badge">
          <BrainCircuit size={16} />
          AI-Powered Learning Platform
        </div>

        <h1>
          Learn. Grow.
          <span> Achieve.</span>
        </h1>

        <p className="welcome-description">
          Welcome to Vertexon LMS, an intelligent
          learning platform designed to make education
          more accessible, engaging and effective.
        </p>

        <div className="feature-grid">

          <div className="feature-card">
            <div className="feature-icon blue">
              <BookOpen size={23} />
            </div>

            <h3>Structured Learning</h3>

            <p>
              Access courses, lectures, assignments
              and assessments in one place.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon purple">
              <BrainCircuit size={23} />
            </div>

            <h3>AI-Powered Tutor</h3>

            <p>
              Understand difficult concepts with
              assistance based on your course material.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon green">
              <ShieldCheck size={23} />
            </div>

            <h3>Personal Learning</h3>

            <p>
              Track your learning progress and
              achievements throughout your journey.
            </p>
          </div>

        </div>

        <div className="welcome-footer">
          <span>Vertexon Learning Technologies</span>
          <span>Learn something new every day.</span>
        </div>

      </section>

    </main>
  );
}

export default Welcome;
