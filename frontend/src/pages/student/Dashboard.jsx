
import {
  BookOpen,
  Clock,
  Trophy,
  Flame,
  ArrowRight,
  PlayCircle
} from "lucide-react";

function Dashboard() {
  const statistics = [
    {
      label: "Enrolled Courses",
      value: "04",
      icon: BookOpen,
      color: "blue"
    },
    {
      label: "Hours Learned",
      value: "28.5",
      icon: Clock,
      color: "purple"
    },
    {
      label: "Points Earned",
      value: "450",
      icon: Trophy,
      color: "green"
    },
    {
      label: "Learning Streak",
      value: "07 Days",
      icon: Flame,
      color: "orange"
    }
  ];

  return (
    <div className="student-dashboard">

      <section className="dashboard-welcome">
        <div>
          <span className="welcome-label">
            YOUR LEARNING SPACE
          </span>

          <h1>Welcome back, Student!</h1>

          <p>
            Keep learning, stay consistent and achieve your goals.
          </p>
        </div>

        <div className="welcome-illustration">
          <BookOpen size={65} />
        </div>
      </section>

      <section className="statistics-grid">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.label}>

              <div className={`stat-icon ${item.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{item.label}</p>
                <h2>{item.value}</h2>
              </div>

            </div>
          );
        })}

      </section>

      <section className="dashboard-section">

        <div className="section-heading">
          <div>
            <h2>Continue Learning</h2>
            <p>Pick up where you left off.</p>
          </div>

          <button className="text-link" disabled>
            View all <ArrowRight size={16} />
          </button>
        </div>

        <div className="empty-courses">

          <div className="empty-icon">
            <BookOpen size={30} />
          </div>

          <h3>Your learning journey starts here</h3>

          <p>
            Your enrolled courses will appear here once
            you start learning.
          </p>

          <button className="primary-button" disabled>
            <PlayCircle size={18} />
            Explore Courses
          </button>

        </div>

      </section>

    </div>
  );
}

export default Dashboard;
