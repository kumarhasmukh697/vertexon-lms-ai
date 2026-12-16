import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail ,GraduationCap} from "lucide-react";

import { loginUser, getUserProfile } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

import "../../styles/auth.css";

function Login() {
  const navigate = useNavigate();

  const {
    setUser,
    setAccessToken,
    setLoading,
    loading,
  } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrors({});
    setLoading(true);

    try {
      // Step 1: Authenticate the user.
      const tokenData = await loginUser(formData);

      // Step 2: Fetch the user's profile using the access token.
      const profile = await getUserProfile(tokenData.access);

      // Step 3: Store authentication data in AuthContext.
      setAccessToken(tokenData.access);
      setUser(profile);

      // Step 4: Redirect according to the user's role.
      const role = profile.role?.toUpperCase();

      if (role === "STUDENT") {
        navigate("/student/dashboard");
      } else if (role === "INSTRUCTOR") {
        navigate("/instructor/dashboard");
      } else if (role === "ADMIN") {
        navigate("/admin/dashboard");
      } else {
        setErrors({
          general: "Your account has an unrecognized role.",
        });
      }
    } catch (error) {
      const responseData = error.response?.data;

      if (responseData) {
        setErrors({
          general:
            responseData.detail ||
            responseData.non_field_errors?.[0] ||
            "Login failed. Please check your credentials.",
        });
      } else {
        setErrors({
          general:
            "Unable to connect to the server. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
          <div className="auth-brand">
      <div className="auth-logo">
        <GraduationCap size={27} />
      </div>

      <div>
        <h2>Vertexon</h2>
        <span>Learning Technologies</span>
      </div>
    </div>

      <div className="auth-container">
        <div className="auth-heading">
          <h1>Welcome back</h1>
          <p>Sign in to continue your learning journey.</p>
        </div>

        {errors.general && (
          <div className="auth-error">
            {errors.general}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="email">Email address</label>

            <div className="auth-input-wrapper">
              <Mail size={18} />

              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <div className="auth-input-wrapper">
              <LockKeyhole size={18} />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
