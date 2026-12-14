import { toast } from "react-toastify";
import { readableMessage } from "../../utils/readableMessage.ts";
import type { ApiError } from "./ApiError.ts";

export const showSuccessToast = (message: string): void => {
  toast.success(message, { toastId: `success:${message}` });
};

export const showErrorToast = (error: ApiError): void => {
  toast.error(readableMessage(error.message), {
    toastId: `error:${error.code}`,
  });
};

export const showSessionEndedToast = (
  message = "Your session has expired. Please log in again.",
): void => {
  toast.warning(message, { toastId: "session-ended" });
};
