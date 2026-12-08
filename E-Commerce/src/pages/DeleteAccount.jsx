import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../api/axiosConfig";
import "../styles/Welcome.css";
import { getErrorMessage, getSuccessMessage } from "../api/apiMessage";
import useToastMessage from "../api/useToastMessage";

function DeleteAccount() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [welcomeText, setWelcomeText] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useToastMessage(error, "error");
  useToastMessage(success, "success");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  // Clear pending redirect timer on unmount
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  // Logout handler
  const handleLogout = async () => {
    try {
      await api.post("/authservice/auth/api/user/logout");
    } catch (err) {
      console.error("Logout API failed", err);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      navigate("/login");
    }
  };

  // Fetch welcome text
  useEffect(() => {
    const fetchWelcome = async () => {
      try {
        const res = await api.get("/authservice/auth/api/user/home");
        setWelcomeText(res.data);
      } catch (err) {
        console.error("Failed to load welcome message", err);
      }
    };

    fetchWelcome();
  }, []);


  // Delete account handler
  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password.trim()) {
      setError("Password is required");
      return;
    }

    try {
      setLoading(true);

      const res = await api.delete(
        "/authservice/auth/api/user/accountdeletion",
        {
          data: { password },
        }
      );

      setSuccess(
        getSuccessMessage(res.data, "Account deleted successfully")
      );

      localStorage.removeItem("token");
      localStorage.removeItem("role");

      // Hard redirect instead of navigate() to avoid racing with the
      // axios interceptor's redirect if a stray 401 fires meanwhile.
      redirectTimerRef.current = setTimeout(() => {
        window.location.href = "/login";
      }, 1500);
    } catch (err) {
      console.error("Account deletion failed", err);
      setError(getErrorMessage(err, "Failed to delete account"));
      setPassword(""); // clear the wrong password
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <header className="navbar">
        <button
          className="hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>
        <h1 className="logo">{welcomeText}</h1>
      </header>

      {/* Sidebar */}
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <ul>
          <li onClick={() => navigate("/welcome")}>🏠 Home</li>
          <li onClick={() => navigate("/userinfo")}>👤 Personal Info</li>
          <li onClick={() => navigate("/cart")}>🛒 Cart</li>
          <li onClick={() => navigate("/orders")}>📦 Orders</li>
          <li onClick={() => navigate("/changepassword")}>🔑 Change Password</li>
          <li className="logout" onClick={handleLogout}>🚪 Logout</li>
        </ul>
      </aside>

      {menuOpen && (
        <div
          className="overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="content">
        <div className="modern-card">
          <h2 style={{ textAlign: "center", color: "#dc2626" }}>
            Confirm Account Deletion
          </h2>

          <p style={{ margin: "14px 0", color: "#475569", fontSize: "14px" }}>
            This action is <strong>permanent</strong>.
            Please enter your password to confirm deletion.
          </p>


          <form onSubmit={handleDeleteAccount} className="modern-form">
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            <button
              type="submit"
              className="password-btn"
              style={{ background: "#dc2626" }}
              disabled={loading}
            >
              {loading ? "Deleting..." : "Delete My Account"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default DeleteAccount;