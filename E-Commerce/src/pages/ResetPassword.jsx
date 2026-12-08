import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { FiEye, FiEyeOff } from "react-icons/fi";
import "../styles/ResetPassword.css";
import logo from "../assets/azcart-logo.jpeg";
import { getErrorMessage, getSuccessMessage, getResponseErrorMessage } from "../api/apiMessage";
import useToastMessage from "../api/useToastMessage";

function ResetPassword() {
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordValid, setPasswordValid] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useToastMessage(message, "success");
  useToastMessage(error, "error");
  const [loading, setLoading] = useState(false);

  // Password pattern
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

  // Live password validation
  useEffect(() => {
    setPasswordValid(passwordRegex.test(password));
  }, [password]);

  // Auto clear messages
  useEffect(() => {
    if (message || error) {
      const timer = setTimeout(() => {
        setMessage("");
        setError("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message, error]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedOtp = otp.trim();

    if (!trimmedOtp || !password || !confirmPassword) {
      setError("All fields are required");
      return;
    }

    if (!passwordValid) {
      setError("Password does not meet security requirements");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.put(
        "http://localhost:8765/authservice/auth/reset-password",
        {
          otp: trimmedOtp,
          password: password
        },
        {
          headers: {
            "Content-Type": "application/json"
          },
          validateStatus: () => true
        }
      );

      if (response.status === 200) {
        setMessage(getSuccessMessage(response.data, "Password reset successfully"));
        setOtp("");
        setPassword("");
        setConfirmPassword("");
      } else {
        setError(getResponseErrorMessage(response, "Reset failed"));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Reset failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-container">
      <form className="reset-card" onSubmit={handleSubmit} noValidate>
        <img src={logo} alt="AZCART Logo" className="reset-logo" />

        <h2>Reset Password</h2>

        {/* Password Rules */}
        <div className="password-rules">
          <p>Password must contain:</p>
          <ul>
            <li>Minimum 8 characters</li>
            <li>1 uppercase letter (A–Z)</li>
            <li>1 lowercase letter (a–z)</li>
            <li>1 number (0–9)</li>
            <li>1 special character (@#$%!)</li>
          </ul>
        </div>

        <div className="input-group">
          <label>OTP</label>
          <input
            type="text"
            value={otp}
            placeholder="Enter the OTP sent to you"
            onChange={(e) => setOtp(e.target.value)}
            autoComplete="one-time-code"
            inputMode="numeric"
          />
        </div>

        <div className="input-group">
          <label>New Password</label>
          <div className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              placeholder="Enter new password"
              onChange={(e) => setPassword(e.target.value)}
              className={
                password
                  ? passwordValid
                    ? "valid-input"
                    : "invalid-input"
                  : ""
              }
            />
            <button
              type="button"
              className="toggle-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </div>

        <div className="input-group">
          <label>Confirm Password</label>
          <div className="password-field">
            <input
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              placeholder="Re-enter new password"
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={
                confirmPassword
                  ? password === confirmPassword
                    ? "valid-input"
                    : "invalid-input"
                  : ""
              }
            />
            <button
              type="button"
              className="toggle-eye-btn"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="reset-btn"
          disabled={loading || !otp.trim() || !passwordValid}
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>


        <div className="back-login">
          <Link to="/login">Back to Login</Link>
        </div>
      </form>
    </div>
  );
}

export default ResetPassword;