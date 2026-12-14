import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  CreateUserRequest,
  ListUsersParams,
  RoleAssignmentInput,
  UpdateUserRequest,
} from "../../interface/user.ts";
import * as userService from "../../services/user.service.ts";
import { queryKeys } from "./queryKeys.ts";

export const useUsersQuery = (params: ListUsersParams) =>
  useQuery({
    queryKey: queryKeys.userList(params),
    queryFn: () => userService.listUsers(params),
    placeholderData: keepPreviousData,
  });

const useInvalidateUsers = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.users });
};

export const useCreateUserMutation = () => {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (input: CreateUserRequest) => userService.createUser(input),
    onSuccess: invalidate,
  });
};

export const useUpdateUserMutation = () => {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: ({
      userId,
      input,
      successMessage,
    }: {
      userId: string;
      input: UpdateUserRequest;
      successMessage?: string;
    }) => userService.updateUser(userId, input, successMessage),
    onSuccess: invalidate,
  });
};

export const useSetUserRolesMutation = () => {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: ({
      userId,
      assignments,
    }: {
      userId: string;
      assignments: RoleAssignmentInput[];
    }) => userService.setUserRoles(userId, assignments),
    onSuccess: invalidate,
  });
};
