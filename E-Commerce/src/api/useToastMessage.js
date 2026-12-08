import { useEffect } from "react";
import { toast } from "react-toastify";

/**
 * Shows a toast whenever `message` becomes a non-empty string.
 * type: "error" | "success" | "info" | "warning"
 */
export default function useToastMessage(message, type = "error") {
  useEffect(() => {
    if (message && typeof message === "string") {
      toast[type](message, { toastId: `${type}:${message}` });
    }
  }, [message, type]);
}
