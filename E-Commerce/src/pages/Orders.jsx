import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";
import "../styles/Welcome.css";
import "../styles/Orders.css";
import { toast } from "react-toastify";
import { getErrorMessage, getSuccessMessage } from "../api/apiMessage";

// "NOT_DELIVERED" / "not delivered" / "NOT DELIVERED" -> "NOT DELIVERED"
const normalizeStatus = (status) =>
  (status || "").replace(/_/g, " ").trim().toUpperCase();

function Orders() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState({});
  const [welcomeText, setWelcomeText] = useState("");

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 6;

  const [showCancelPopup, setShowCancelPopup] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const navigate = useNavigate();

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

  // Fetch Welcome Text
  useEffect(() => {
    const fetchWelcome = async () => {
      try {
        const res = await api.get("/authservice/auth/api/user/home");
        setWelcomeText(res.data);
      } catch (err) {
        console.error("Welcome API error", err);
      }
    };
    fetchWelcome();
  }, []);

  // Fetch Orders + Products
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get(
          `/order-service/api/user/fetchorder?page=${currentPage}&size=${pageSize}`
        );

        const orderList = res.data.content;
        setOrders(orderList);
        setTotalPages(res.data.page.totalPages);
        setTotalElements(res.data.page.totalElements);

        // Fetch product details once per unique productId
        const uniqueProductIds = [
          ...new Set(orderList.map((order) => order.productId)),
        ];

        const results = await Promise.all(
          uniqueProductIds.map(async (productId) => {
            try {
              const productRes = await api.get(
                `/product-service/api/products/details/${productId}`
              );
              return [productId, productRes.data];
            } catch (err) {
              console.error("Product fetch error", err);
              return null;
            }
          })
        );

        setProducts((prev) => ({
          ...prev,
          ...Object.fromEntries(results.filter(Boolean)),
        }));
      } catch (err) {
        console.error("Orders fetch error", err);
        toast.error(getErrorMessage(err, "Failed to load orders"), { toastId: "orders-load-error" });
      }
    };

    fetchOrders();
  }, [currentPage]);

  const handlePrev = () => {
    if (currentPage > 0) setCurrentPage((prev) => prev - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages - 1) setCurrentPage((prev) => prev + 1);
  };

  const openCancelPopup = (orderId) => {
    setSelectedOrderId(orderId);
    setShowCancelPopup(true);
  };

  const confirmCancelOrder = async () => {
    const toastId = toast.loading("Cancelling order...");
    try {
      const res = await api.put(`/order-service/api/user/cancelorder/${selectedOrderId}`);

      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === selectedOrderId
            ? { ...o, order_Status: "CANCELLED" }
            : o
        )
      );

      toast.update(toastId, {
        render: getSuccessMessage(res.data, "Order cancelled successfully"),
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });

      setShowCancelPopup(false);
    } catch (err) {
      console.error("Cancel failed", err);
      toast.update(toastId, {
        render: getErrorMessage(err, "Failed to cancel order"),
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });
    }
  };

  return (
    <div className="app-container">
      {/* ===== NAVBAR ===== */}
      <header className="navbar">
        <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        <h1 className="welcome-text">{welcomeText || "Welcome"}</h1>
      </header>

      {/* ===== SIDEBAR ===== */}
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <ul>
          <li onClick={() => navigate("/welcome")}>🏠 Home</li>
          <li onClick={() => navigate("/userinfo")}>👤 Personal Info</li>
          <li onClick={() => navigate("/cart")}>🛒 Cart</li>
          <li onClick={() => navigate("/changepassword")}>🔑 Change Password</li>
          <li className="danger" onClick={() => navigate("/delete-account")}>🗑 Delete Account</li>
          <li className="logout" onClick={handleLogout}>🚪 Logout</li>
        </ul>
      </aside>

      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)} />}

      {/* ===== MAIN CONTENT ===== */}
      <main className="content">
        <h2 className="orders-title">My Orders</h2>

        {/* Results count */}
        {totalElements > 0 && (
          <p style={{ color: "#888", marginBottom: "16px" }}>
            Showing {currentPage * pageSize + 1}–
            {Math.min((currentPage + 1) * pageSize, totalElements)} of{" "}
            {totalElements} orders
          </p>
        )}

        {orders.length === 0 ? (
          <p className="no-orders">You have no orders yet.</p>
        ) : (
          <div className="orders-grid">
            {orders.map((order) => {
              const product = products[order.productId];
              const status = normalizeStatus(order.order_Status);

              return (
                <div key={order.orderId} className="order-card">
                  <img
                    src={`${api.defaults.baseURL}/product-service/api/products/image/${order.productId}`}
                    alt={product ? product.name : "Product"}
                  />
                  <div className="order-info">
                    <h3>{product ? product.name : "Loading..."}</h3>
                    <p>💰 Price: ₹{product ? product.price : "Loading..."}</p>
                    <p>🆔 Order ID: {order.orderId}</p>
                    <p>📅 Date: {order.orderDate}</p>
                    <p>⏰ Time: {order.orderTime}</p>
                    <p>💳 Payment Status: {order.payment_Status}</p>
                    <p
                      className={`status ${
                        status === "DELIVERED"
                          ? "delivered"
                          : status === "CANCELLED"
                          ? "cancelled"
                          : "not-delivered"
                      }`}
                    >
                      📦 Order Status: {order.order_Status}
                    </p>
                    {status === "NOT DELIVERED" && (
                      <button
                        className="cancel-btn"
                        onClick={() => openCancelPopup(order.orderId)}
                      >
                        ❌ Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ===== PAGINATION CONTROLS ===== */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "16px",
              marginTop: "30px",
            }}
          >
            <button
              onClick={handlePrev}
              disabled={currentPage === 0}
              style={{
                padding: "8px 20px",
                cursor: currentPage === 0 ? "not-allowed" : "pointer",
                opacity: currentPage === 0 ? 0.5 : 1,
              }}
            >
              ← Prev
            </button>
            <span>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              onClick={handleNext}
              disabled={currentPage === totalPages - 1}
              style={{
                padding: "8px 20px",
                cursor: currentPage === totalPages - 1 ? "not-allowed" : "pointer",
                opacity: currentPage === totalPages - 1 ? 0.5 : 1,
              }}
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* ===== CANCEL CONFIRM POPUP ===== */}
      {showCancelPopup && (
        <div className="cancel-popup-overlay">
          <div className="cancel-popup">
            <h3>Cancel Order?</h3>
            <p>Are you sure you want to cancel this order?</p>
            <div className="popup-buttons">
              <button className="btn-no" onClick={() => setShowCancelPopup(false)}>
                No
              </button>
              <button className="btn-yes" onClick={confirmCancelOrder}>
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Orders;