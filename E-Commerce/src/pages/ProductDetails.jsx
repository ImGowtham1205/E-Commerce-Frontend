import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axiosConfig";
import "../styles/Welcome.css";
import "../styles/ProductDetails.css";
import { toast } from "react-toastify";
import { getErrorMessage, getSuccessMessage, notifyError } from "../api/apiMessage";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [welcomeText, setWelcomeText] = useState("");
  const [userId, setUserId] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");

  const [loadError, setLoadError] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [reviewText, setReviewText] = useState("");
  const [reviews, setReviews] = useState([]);
  const [commentCount, setCommentCount] = useState(0);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");

  /* ================= HELPERS ================= */

  const closePaymentModal = () => {
    setShowPayment(false);
    setPaymentMethod("");
    setIsProcessing(false);
  };

  /* ================= LOGOUT ================= */

  const handleLogout = async () => {
    try {
      await api.post("/authservice/auth/api/user/logout");
    } finally {
      localStorage.removeItem("token");
      navigate("/login");
    }
  };

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadError("");

        const welcomeRes = await api.get("/authservice/auth/api/user/home");
        setWelcomeText(welcomeRes.data);

        const productRes = await api.get(
          `/product-service/api/products/details/${id}`,
        );
        setProduct(productRes.data);

        const userRes = await api.get("/comment/api/user/getuserid");
        setUserId(userRes.data);
      } catch (err) {
        console.error("Failed to load product page", err);
        const msg = getErrorMessage(err, "Failed to load product");
        setLoadError(msg);
        toast.error(msg, { toastId: msg });
      }
    };

    fetchData();
  }, [id]);

  /* ================= REVIEWS ================= */

  useEffect(() => {
    if (product) {
      fetchComments();
      fetchCommentCount();
    }
  }, [product]);

  const fetchComments = async () => {
    const res = await api.get(`/comment/api/user/getcomments/${product.id}`);
    setReviews(res.data);
  };

  const fetchCommentCount = async () => {
    const res = await api.get(`/comment/api/user/commentcount/${product.id}`);
    setCommentCount(res.data);
  };

  /* ================= ADD TO CART ================= */

  const handleAddToCart = async () => {
    if (product.stock === 0) {
      toast.error("Out of stock", { toastId: "out-of-stock" });
      return;
    }

    try {
      const res = await api.post("/cart-service/api/user/addtocart", {
        productId: product.id,
        quantity: 1,
      });

      toast.success(getSuccessMessage(res.data, "Product Added To Cart Successfully"));
    } catch (err) {
      notifyError(err, "Failed to add product to cart");
    }
  };

  /* ================= BUY ================= */

  const handleBuyNow = () => {
    if (product.stock === 0) {
      toast.error("Out of stock", { toastId: "out-of-stock" });
      return;
    }
    setShowPayment(true);
  };

  /* ================= COD ================= */

  const handleCOD = async () => {
    try {
      setIsProcessing(true);

      const res = await api.post(
        `/order-service/api/user/purchase/${product.id}`,
        {
          paymentMethod: "COD",
        },
      );

      toast.success(getSuccessMessage(res.data, "Product Purchased Successfully"));

      closePaymentModal(); // ✅ CLOSE FIRST
      navigate("/orders"); // ✅ THEN NAVIGATE
    } catch (err) {
      notifyError(err, "Order failed");
      setIsProcessing(false);
    }
  };

  /* ================= RAZORPAY ================= */

  const handleRazorpayPayment = async () => {
    try {
      setIsProcessing(true);

      const orderRes = await api.post("/order-service/api/user/create", {
        productid: Number(product.id)
      });

      const order = orderRes.data;

      // order created -> remove the payment-method selection, Razorpay checkout takes over
      setShowPayment(false);
      setPaymentMethod("");

      const options = {
        key: import.meta.env.VITE_RAZORPAY_CLIENT_ID,
        amount: order.amount,
        currency: "INR",
        name: "AZCart",
        description: product.productname,
        order_id: order.id,

        handler: async function (response) {
          try {
            setIsVerifying(true); // show "payment verification in process"

            const verifyRes = await api.post("/order-service/api/user/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              productid: String(product.id),
              amount: String(product.price)
            }); 

            if (verifyRes.data === "Payment successful") {
              toast.success(getSuccessMessage(verifyRes.data, "Payment successful"));

              setIsVerifying(false);
              closePaymentModal(); // ✅ FIX
              navigate("/orders");
            } else {
              toast.error(getSuccessMessage(verifyRes.data, "Payment verification failed"));
              setIsVerifying(false);
              setIsProcessing(false);
            }
          } catch (err) {
            // 402 -> "Payment verification failed" / "Payment failed" from order-service
            const msg = getErrorMessage(err, "Payment verification failed");

            // this message tells the user to check their email -> keep it on screen for 10 seconds
            const isLongMessage = msg.includes(
              "Unable to verify payment at this moment",
            );

            toast.error(msg, {
              toastId: msg,
              ...(isLongMessage && { autoClose: 10000 }),
            });

            setIsVerifying(false);
            setIsProcessing(false);
          }
        },

        modal: {
          ondismiss: function () {
            toast.info("Payment cancelled");
            setIsProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      notifyError(err, "Payment initialization failed");
      setIsProcessing(false);
    }
  };

  /* ================= REVIEWS ================= */

  const handleAddReview = async () => {
    if (!reviewText.trim()) return;

    try {
      const res = await api.post("/comment/api/user/addcomment", {
        userid: userId,
        productid: product.id,
        review: reviewText,
      });

      toast.success(getSuccessMessage(res.data, "Comment Added Successfully"));
      setReviewText("");

      fetchComments();
      fetchCommentCount();
    } catch (err) {
      notifyError(err, "Failed to add comment");
    }
  };

  const handleDeleteReview = async (commentId) => {
    try {
      const res = await api.delete(
        `/comment/api/user/deletecomment/${commentId}`,
      );
      toast.success(getSuccessMessage(res.data, "Comment Deleted Successfully"));

      fetchComments();
      fetchCommentCount();
    } catch (err) {
      notifyError(err, "Failed to delete comment");
      // comment may already be gone (404) -> refresh the list
      fetchComments();
      fetchCommentCount();
    }
  };

  const handleEditReview = (comment) => {
    setEditingId(comment.id);
    setEditText(comment.review);
  };

  const handleUpdateReview = async () => {
    try {
      const res = await api.put("/comment/api/user/updatecomment", {
        id: editingId,
        userid: userId,
        productid: product.id,
        review: editText,
      });

      toast.success(getSuccessMessage(res.data, "Comment Updated Successfully"));
      setEditingId(null);

      fetchComments();
    } catch (err) {
      notifyError(err, "Failed to update comment");
    }
  };

  if (!product) {
    return (
      <p style={{ padding: 24 }}>{loadError || "Loading..."}</p>
    );
  }

  return (
    <div className="app-container">
      <header className="navbar">
        <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
          ☰
        </button>
        <h1 className="logo">{welcomeText}</h1>
      </header>

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <ul>
          <li onClick={() => navigate("/welcome")}>🏠 Home</li>
          <li onClick={() => navigate("/userinfo")}>👤 Personal Info</li>
          <li onClick={() => navigate("/cart")}>🛒 Cart</li>
          <li onClick={() => navigate("/orders")}>📦 Orders</li>
          <li onClick={() => navigate("/changepassword")}>
            🔑 Change Password
          </li>
          <li className="danger" onClick={() => navigate("/delete-account")}>
            🗑 Delete Account
          </li>
          <li className="logout" onClick={handleLogout}>
            🚪 Logout
          </li>
        </ul>
      </aside>

      {menuOpen && (
        <div className="overlay" onClick={() => setMenuOpen(false)} />
      )}

      <main className="content">
        <div className="product-details-card">
          <div className="product-image-section">
            <img
              src={`http://localhost:8765/product-service/api/products/image/${product.id}`}
              alt={product.productname}
            />
          </div>

          <div className="product-info-section">
            <h2>{product.productname}</h2>
            <p className="product-description">{product.description}</p>
            <p className="product-price">₹ {product.price}</p>

            <div className="product-actions">
              <button
                className="buy-btn"
                onClick={handleBuyNow}
                disabled={isProcessing}
              >
                Buy Now
              </button>
              <button
                className="cart-btn"
                onClick={handleAddToCart}
                disabled={isProcessing}
              >
                Add to Cart
              </button>
            </div>

            {/* ================= REVIEW SECTION ================= */}

            <div className="review-section">
              <h3>Write a Review</h3>

              <textarea
                placeholder="Share your experience with this product"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />

              <button
                className="review-btn"
                disabled={!reviewText.trim()}
                onClick={handleAddReview}
              >
                Submit Review
              </button>
            </div>

            <div className="review-list">
              <h3>Customer Reviews ({commentCount})</h3>

              {reviews.length === 0 && <p>No reviews yet</p>}

              {reviews.map((cmt) => (
                <div key={cmt.id} className="review-card">
                  <div className="review-header">
                    <div className="review-avatar">
                      {cmt.username.charAt(0).toUpperCase()}
                    </div>

                    <div className="review-meta">
                      <span>{cmt.username}</span>
                    </div>

                    {cmt.userid === userId && editingId !== cmt.id && (
                      <div className="review-actions">
                        <button onClick={() => handleEditReview(cmt)}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteReview(cmt.id)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  {editingId === cmt.id ? (
                    <div className="edit-box">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                      />

                      <div className="edit-actions">
                        <button onClick={handleUpdateReview}>Save</button>
                        <button onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="review-text">{cmt.review}</p>
                  )}
                </div>
              ))}
            </div>

            {/* PAYMENT VERIFICATION IN PROGRESS */}
            {isVerifying && (
              <div className="payment-modal">
                <div className="payment-container verifying-container">
                  <div className="verify-spinner" />
                  <h2>Verifying Payment</h2>
                  <p>
                    Payment verification is in process. Please don't refresh or
                    close this page.
                  </p>
                </div>
              </div>
            )}

            {/* PAYMENT MODAL */}
            {showPayment && (
              <div className="payment-modal">
                <div className="payment-container">
                  <h2>Select Payment Method</h2>

                  <div className="payment-options">
                    <div
                      className={`payment-card ${paymentMethod === "COD" ? "active" : ""}`}
                      onClick={() => !isProcessing && setPaymentMethod("COD")}
                    >
                      Cash on Delivery
                    </div>

                    <div
                      className={`payment-card ${paymentMethod === "RAZORPAY" ? "active" : ""}`}
                      onClick={() =>
                        !isProcessing && setPaymentMethod("RAZORPAY")
                      }
                    >
                      Razorpay
                    </div>
                  </div>

                  {paymentMethod === "COD" && (
                    <button
                      className="confirm-btn"
                      onClick={handleCOD}
                      disabled={isProcessing}
                    >
                      {isProcessing ? "Processing..." : "Confirm Order"}
                    </button>
                  )}

                  {paymentMethod === "RAZORPAY" && (
                    <button
                      className="confirm-btn"
                      onClick={handleRazorpayPayment}
                      disabled={isProcessing}
                    >
                      {isProcessing ? "Processing..." : "Pay Now"}
                    </button>
                  )}

                  <button
                    className="cancel-btn"
                    disabled={isProcessing}
                    onClick={closePaymentModal}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default ProductDetails;