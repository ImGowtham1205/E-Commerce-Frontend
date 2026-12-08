import { toast } from "react-toastify";

/**
 * Helpers to turn whatever the backend sends into a plain string for the UI.
 *
 * The backend answers in three shapes:
 *   1. Plain text body   -> "Product Added To Cart Successfully", "Invalid Or Expiry OTP"
 *   2. ErrorResponse     -> { timestamp, status, error, message, path }   (@RestControllerAdvice)
 *   3. Map               -> { message: "Invalid email or password" }      (LoginController)
 * The API gateway also rejects some requests with an EMPTY body
 * (401 bad/expired token, 429 rate limit, 502/503/504 service down),
 * so those fall back to a status based message.
 */

const GATEWAY_STATUS_MESSAGES = {
  401: "Your session has expired. Please log in again.",
  403: "You don't have permission to perform this action.",
  429: "Too many requests. Please wait a moment and try again.",
  502: "The service is not responding properly. Please try again shortly.",
  503: "The service is temporarily unavailable. Please try again shortly.",
  504: "The server took too long to respond. Please try again.",
};

const GENERIC_ERROR = "Something went wrong. Please try again.";
const NETWORK_ERROR =
  "Unable to reach the server. Please check your connection and try again.";
const TIMEOUT_ERROR = "The request timed out. Please try again.";

/** Pull a displayable string out of a response body (string or JSON object). */
export const extractMessage = (data) => {
  if (typeof data === "string") {
    const text = data.trim();
    // ignore raw HTML error pages
    return text && !text.startsWith("<") ? text : "";
  }

  if (data && typeof data === "object") {
    const msg = data.message || data.Message || data.error || data.detail;
    return typeof msg === "string" ? msg.trim() : "";
  }

  return "";
};

/** Message for a response that carries { status, data } (axios response or error.response). */
export const getResponseErrorMessage = (response, fallback) => {
  const fromBackend = extractMessage(response?.data);
  if (fromBackend) return fromBackend;

  return (
    GATEWAY_STATUS_MESSAGES[response?.status] || fallback || GENERIC_ERROR
  );
};

/** Message for a caught axios error. Backend message first, then sensible fallbacks. */
export const getErrorMessage = (err, fallback) => {
  if (err?.response) return getResponseErrorMessage(err.response, fallback);
  if (err?.code === "ECONNABORTED") return TIMEOUT_ERROR;
  return NETWORK_ERROR;
};

/** Message for a successful response body (plain text from the backend). */
export const getSuccessMessage = (data, fallback = "Done") =>
  extractMessage(data) || fallback;

/** Toast helpers for pages that have no inline message area. */
export const notifyError = (err, fallback) => {
  const message = getErrorMessage(err, fallback);
  // toastId = message -> the same error is never stacked twice
  toast.error(message, { toastId: message });
  return message;
};

export const notifySuccess = (data, fallback) => {
  const message = getSuccessMessage(data, fallback);
  toast.success(message);
  return message;
};