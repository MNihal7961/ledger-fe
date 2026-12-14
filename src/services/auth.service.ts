import type { MessageResponse } from "../interface/api.ts";
import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  LogoutAllResponse,
  MeResponse,
} from "../interface/auth.ts";
import { apiClient, refreshAccessToken } from "./api/apiClient.ts";
import { tokenStore } from "./api/tokenStore.ts";

export const login = async (input: LoginRequest): Promise<LoginResponse> => {
  const { data } = await apiClient.post<LoginResponse>("/auth/login", input, {
    skipAuthRefresh: true,
    successMessage: "Logged in successfully",
  });
  tokenStore.set(data.accessToken);
  return data;
};

export const getMe = async (): Promise<MeResponse> => {
  const { data } = await apiClient.get<MeResponse>("/auth/me");
  return data;
};

export const restoreSession = async (): Promise<MeResponse | null> => {
  try {
    await refreshAccessToken();
  } catch {
    return null;
  }
  return getMe();
};

export const logout = async (): Promise<void> => {
  try {
    await apiClient.post<MessageResponse>("/auth/logout", undefined, {
      skipAuthRefresh: true,
    });
  } catch {
    // Nothing to do: the local token is cleared below either way.
  } finally {
    tokenStore.clear();
  }
};

export const logoutAll = async (): Promise<LogoutAllResponse> => {
  const { data } = await apiClient.post<LogoutAllResponse>("/auth/logout-all");
  tokenStore.clear();
  return data;
};

export const changePassword = async (
  input: ChangePasswordRequest,
): Promise<MessageResponse> => {
  const { data } = await apiClient.post<MessageResponse>(
    "/auth/change-password",
    input,
  );
  tokenStore.clear();
  return data;
};
