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

class AuthService {
  async login(input: LoginRequest) {
    const response = await apiClient.post<LoginResponse>("/auth/login", input, {
      skipAuthRefresh: true,
      successMessage: "Logged in successfully",
    });
    tokenStore.set(response.data.accessToken);
    return response.data;
  }

  async getMe() {
    const response = await apiClient.get<MeResponse>("/auth/me");
    return response.data;
  }

  async restoreSession() {
    try {
      await refreshAccessToken();
    } catch {
      return null;
    }
    return this.getMe();
  }

  async logout() {
    try {
      await apiClient.post<MessageResponse>("/auth/logout", undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      // the local token is cleared below either way
    } finally {
      tokenStore.clear();
    }
  }

  async logoutAll() {
    const response =
      await apiClient.post<LogoutAllResponse>("/auth/logout-all");
    tokenStore.clear();
    return response.data;
  }

  async changePassword(input: ChangePasswordRequest) {
    const response = await apiClient.post<MessageResponse>(
      "/auth/change-password",
      input,
    );
    tokenStore.clear();
    return response.data;
  }
}

const authService = new AuthService();

export default authService;
