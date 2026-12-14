import type {
  CreateUserRequest,
  ListUsersParams,
  ManagedUser,
  RoleAssignmentInput,
  UpdateUserRequest,
  UsersResponse,
} from "../interface/user.ts";
import { apiClient } from "./api/apiClient.ts";

export const listUsers = async (
  params: ListUsersParams,
): Promise<UsersResponse> => {
  const { data } = await apiClient.get<UsersResponse>("/users", { params });
  return data;
};

export const createUser = async (
  input: CreateUserRequest,
): Promise<ManagedUser> => {
  const { data } = await apiClient.post<ManagedUser>("/users", input, {
    successMessage: "User created",
  });
  return data;
};

export const updateUser = async (
  userId: string,
  input: UpdateUserRequest,
  successMessage = "User updated",
): Promise<ManagedUser> => {
  const { data } = await apiClient.patch<ManagedUser>(
    `/users/${userId}`,
    input,
    { successMessage },
  );
  return data;
};

/** Replaces every role the user holds with `assignments`. */
export const setUserRoles = async (
  userId: string,
  assignments: RoleAssignmentInput[],
): Promise<ManagedUser> => {
  const { data } = await apiClient.put<ManagedUser>(
    `/users/${userId}/roles`,
    { assignments },
    { successMessage: "Roles updated" },
  );
  return data;
};
