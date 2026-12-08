import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../api/axiosConfig";
import "../styles/CompleteProfile.css";
import { toast } from "react-toastify";
import { notifyError, getSuccessMessage } from "../api/apiMessage";

function CompleteProfile() {

  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [phoneno, setPhoneno] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!passwordRegex.test(password)) {
      toast.error(
        "Password must contain 8 characters, 1 uppercase, 1 lowercase, 1 number and 1 special character.",
        { toastId: "profile-password-rule" }
      );
      return;
    }

    setLoading(true);

    try {

      const response = await api.put("/authservice/auth/api/user/complete-profile", {
        address: address.trim(),
        phoneno: phoneno.trim(),
        password: password.trim()
      });

      if (response.status === 200) {
        toast.success(getSuccessMessage(response.data, "Profile completed successfully!"));

        setTimeout(() => {
          navigate("/welcome", { replace: true });
        }, 1500);
      }

    } catch (err) {

      notifyError(err, "Failed to update profile.");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container">

      <form className="profile-card" onSubmit={handleSubmit}>

        <h2>Complete Your Profile</h2>

        <div className="input-group">
          <label>Phone Number</label>
          <input
            type="text"
            value={phoneno}
            placeholder="Enter phone number"
            onChange={(e) => setPhoneno(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <label>Address</label>
          <textarea
            value={address}
            placeholder="Enter your address"
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <label>Password</label>
          <div className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              placeholder="Create password"
              onChange={(e) => setPassword(e.target.value)}
              required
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

        {/* Password Rules */}
        <div className="password-rules">
          <p>Password must contain:</p>
          <ul>
            <li>Minimum 8 characters</li>
            <li>1 uppercase letter</li>
            <li>1 lowercase letter</li>
            <li>1 number</li>
            <li>1 special character (@$!%*?&)</li>
          </ul>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Complete Profile"}
        </button>


      </form>

    </div>
  );
}

export default CompleteProfile;