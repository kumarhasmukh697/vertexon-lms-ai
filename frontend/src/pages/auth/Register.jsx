
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import { registerUser } from "../../services/authService";
import "../../styles/auth.css";

function Register() {

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    confirm_password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: ""
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrors({});
    setSuccessMessage("");

    setLoading(true);

    try {

      await registerUser(formData);

      setSuccessMessage(
        "Your account has been created successfully. You can now log in."
      );

      setFormData({
        username: "",
        full_name: "",
        email: "",
        password: "",
        confirm_password: ""
      });

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (error) {

      const responseData = error.response?.data;

      if (responseData && typeof responseData === "object") {
        setErrors(responseData);
      } else {
        setErrors({
          general: "Unable to register. Please try again."
        });
      }

    } finally {
      setLoading(false);
    }
  };

  const getFieldError = (field) => {
    const error = errors[field];

    if (!error) return null;

    return Array.isArray(error) ? error.join(" ") : error;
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
          <span className="auth-eyebrow">START YOUR JOURNEY</span>

          <h1>Create your account</h1>

          <p>
            Join Vertexon and take the next step in your learning journey.
          </p>
        </div>

        {successMessage && (
          <div className="auth-success">
            {successMessage}
          </div>
        )}

        {errors.general && (
          <div className="auth-error">
            {errors.general}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className="auth-field">
            <label htmlFor="full_name">Full name</label>

            <div className="auth-input-wrapper">
              <User size={18} />

              <input
                id="full_name"
                name="full_name"
                type="text"
                placeholder="Enter your full name"
                value={formData.full_name}
                onChange={handleChange}
                required
              />
            </div>

            {getFieldError("full_name") && (
              <span className="field-error">
                {getFieldError("full_name")}
              </span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="username">Username</label>

            <div className="auth-input-wrapper">
              <User size={18} />

              <input
                id="username"
                name="username"
                type="text"
                placeholder="Choose a username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>

            {getFieldError("username") && (
              <span className="field-error">
                {getFieldError("username")}
              </span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email address</label>

            <div className="auth-input-wrapper">
              <Mail size={18} />

              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            {getFieldError("email") && (
              <span className="field-error">
                {getFieldError("email")}
              </span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <div className="auth-input-wrapper">
              <Lock size={18} />

              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {getFieldError("password") && (
              <span className="field-error">
                {getFieldError("password")}
              </span>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="confirm_password">Confirm password</label>

            <div className="auth-input-wrapper">
              <Lock size={18} />

              <input
                id="confirm_password"
                name="confirm_password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Enter your password again"
                value={formData.confirm_password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            {getFieldError("confirm_password") && (
              <span className="field-error">
                {getFieldError("confirm_password")}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account"}
            {!loading && <ArrowRight size={18} />}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account?
          <Link to="/login"> Sign in</Link>
        </p>

      </div>

      <p className="auth-footer">
        © {new Date().getFullYear()} Vertexon Learning Technologies
      </p>

    </div>
  );
}

export default Register;
