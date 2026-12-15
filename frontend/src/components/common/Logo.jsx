
import { GraduationCap } from "lucide-react";

function Logo({ collapsed = false }) {
  return (
    <div className="brand">
      <div className="brand-icon">
        <GraduationCap size={26} />
      </div>

      {!collapsed && (
        <div className="brand-text">
          <h2>Vertexon</h2>
          <span>Learning Technologies</span>
        </div>
      )}
    </div>
  );
}

export default Logo;
