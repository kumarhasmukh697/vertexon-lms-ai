import { Outlet } from "react-router-dom";

import InstructorSidebar from "../components/layout/InstructorSidebar";
import Topbar from "../components/layout/Topbar";

function InstructorDashboardLayout() {
  return (
    <div className="dashboard-layout">
      <InstructorSidebar />

      <div className="dashboard-main">
        <Topbar title="Instructor Dashboard" />

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default InstructorDashboardLayout;