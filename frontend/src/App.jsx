
import { Routes, Route, Navigate } from "react-router-dom";

import Welcome from "./pages/Welcome";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/student/Dashboard";

import "./styles/dashboard.css";

function App() {
  return (
    <Routes>

      {/* Public welcome page */}
      <Route path="/" element={<Welcome />} />

      {/* Student dashboard */}
      <Route path="/student" element={<DashboardLayout />}>
        <Route
          index
          element={<Navigate to="dashboard" replace />}
        />

        <Route path="dashboard" element={<Dashboard />} />
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
}

export default App;
