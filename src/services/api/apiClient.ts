import axios from "axios";
import { env } from "../../config/env.ts";
import type { AccessTokenResponse } from "../../interface/auth.ts";
import { ApiError, toApiError } from "./ApiError.ts";
import {
  showErrorToast,
  showSessionEndedToast,
  showSuccessToast,
} from "./apiToasts.ts";
import { branchStore } from "./branchStore.ts";
import { tokenStore } from "./tokenStore.ts";

declare module "axios" {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _retried?: boolean;
    silent?: boolean;
    successMessage?: string;
  }
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
});

const REFRESHABLE_CODES = new Set(["AUTH_TOKEN_EXPIRED", "AUTH_TOKEN_MISSING"]);
const SESSION_ENDING_CODES = new Set([
  "AUTH_ACCOUNT_INACTIVE",
  "AUTH_ACCOUNT_SUSPENDED",
]);
const BRANCH_REJECTED_CODES = new Set([
  "BRANCH_INACTIVE",
  "BRANCH_ACCESS_DENIED",
  "BRANCH_NOT_FOUND",
]);
const REFRESH_CONFLICT_RETRY_MS = 300;

let sessionEndedHandler: (() => void) | null = null;

export const onSessionEnded = (handler: () => void): (() => void) => {
  sessionEndedHandler = handler;
  return () => {
    if (sessionEndedHandler === handler) sessionEndedHandler = null;
  };
};

let branchRejectedHandler: (() => void) | null = null;

export const onBranchRejected = (handler: () => void): (() => void) => {
  branchRejectedHandler = handler;
  return () => {
    if (branchRejectedHandler === handler) branchRejectedHandler = null;
  };
};

const endSession = (message?: string) => {
  tokenStore.clear();
  showSessionEndedToast(message);
  sessionEndedHandler?.();
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const requestAccessToken = async (): Promise<string> => {
  const { data } = await apiClient.post<AccessTokenResponse>(
    "/auth/refresh",
    undefined,
    {
      skipAuthRefresh: true,
      silent: true,
    },
  );
  tokenStore.set(data.accessToken);
  return data.accessToken;
};

let refreshInFlight: Promise<string> | null = null;

export const refreshAccessToken = (): Promise<string> => {
  refreshInFlight ??= (async () => {
    try {
      return await requestAccessToken();
    } catch (err) {
      if (err instanceof ApiError && err.code === "AUTH_REFRESH_CONFLICT") {
        await delay(REFRESH_CONFLICT_RETRY_MS);
        return requestAccessToken();
      }
      throw err;
    }
  })()
    .catch((err: unknown) => {
      tokenStore.clear();
      throw err;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
};

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const branchId = branchStore.get();
  if (branchId) config.headers["X-Branch-Id"] = branchId;
  return config;
});

const messageOf = (data: unknown): string | undefined =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : undefined;

apiClient.interceptors.response.use(
  (response) => {
    // A read's body can carry a `message` that is data (the period check's
    // "The books are locked…"), so only writes toast the server's message.
    const isRead = (response.config.method ?? "get").toLowerCase() === "get";
    const message =
      response.config.successMessage ??
      (isRead ? undefined : messageOf(response.data));
    if (message && !response.config.silent) showSuccessToast(message);
    return response;
  },
  async (err: unknown) => {
    // A download (responseType "blob") gets its JSON error body as a Blob too.
    if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
      const body = err.response.data;
      if (body.type.includes("json")) {
        try {
          err.response.data = JSON.parse(await body.text());
        } catch {
          // Not JSON after all: the generic message below.
        }
      }
    }
    const error = toApiError(err);
    const config = axios.isAxiosError(err) ? err.config : undefined;

    if (config && !config.skipAuthRefresh) {
      if (
        error.status === 401 &&
        REFRESHABLE_CODES.has(error.code) &&
        !config._retried
      ) {
        config._retried = true;
        try {
          await refreshAccessToken();
        } catch (refreshErr) {
          if (refreshErr instanceof ApiError && refreshErr.status === 0) {
            if (!config.silent) showErrorToast(refreshErr);
            throw refreshErr;
          }
          endSession();
          throw error;
        }
        return apiClient(config);
      }

      if (error.status === 401) {
        endSession();
        throw error;
      }
      if (SESSION_ENDING_CODES.has(error.code)) {
        endSession(error.message);
        throw error;
      }
    }

    if (BRANCH_REJECTED_CODES.has(error.code)) branchRejectedHandler?.();

    if (!config?.silent) showErrorToast(error);
    throw error;
  },
);
