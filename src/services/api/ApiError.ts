import axios from "axios";
import type { ApiErrorBody, FieldErrors } from "../../interface/api.ts";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldErrors;

  constructor(
    status: number,
    code: string,
    message: string,
    fields: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const isErrorBody = (data: unknown): data is ApiErrorBody =>
  typeof data === "object" &&
  data !== null &&
  "error" in data &&
  typeof (data as ApiErrorBody).error?.code === "string";

export const toApiError = (err: unknown): ApiError => {
  if (err instanceof ApiError) return err;

  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return new ApiError(
        0,
        "NETWORK_ERROR",
        "Cannot reach the server. Check your connection and try again.",
      );
    }
    const { status, data } = err.response;
    if (isErrorBody(data)) {
      return new ApiError(
        status,
        data.error.code,
        data.error.message,
        data.error.fields ?? {},
      );
    }
    return new ApiError(
      status,
      "UNKNOWN_ERROR",
      "Something went wrong. Please try again.",
    );
  }

  return new ApiError(
    0,
    "UNKNOWN_ERROR",
    "Something went wrong. Please try again.",
  );
};
