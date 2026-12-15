import type {
  CreateUserRequest,
  ListUsersParams,
  ManagedUser,
  RoleAssignmentInput,
  UpdateUserRequest,
  UsersResponse,
} from "../interface/user.ts";
import { apiClient } from "./api/apiClient.ts";

class UserService {
  async listUsers(params: ListUsersParams) {
    const response = await apiClient.get<UsersResponse>("/users", { params });
    return response.data;
  }

  async createUser(input: CreateUserRequest) {
    const response = await apiClient.post<ManagedUser>("/users", input, {
      successMessage: "User created",
    });
    return response.data;
  }

  async updateUser(
    userId: string,
    input: UpdateUserRequest,
    successMessage = "User updated",
  ) {
    const response = await apiClient.patch<ManagedUser>(
      `/users/${userId}`,
      input,
      { successMessage },
    );
    return response.data;
  }

  // replaces every role the user holds
  async setUserRoles(userId: string, assignments: RoleAssignmentInput[]) {
    const response = await apiClient.put<ManagedUser>(
      `/users/${userId}/roles`,
      { assignments },
      { successMessage: "Roles updated" },
    );
    return response.data;
  }
}

const userService = new UserService();

export default userService;
