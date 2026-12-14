import { useMutation } from "@tanstack/react-query";
import { useAuth } from "../../context/auth/useAuth.ts";
import type {
  ChangePasswordRequest,
  LoginRequest,
} from "../../interface/auth.ts";
import * as authService from "../../services/auth.service.ts";

export const useLoginMutation = () => {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (input: LoginRequest) => {
      await authService.login(input);
      return authService.getMe();
    },
    onSuccess: (me) => signIn(me),
  });
};

export const useLogoutMutation = () => {
  const { signOut } = useAuth();
  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => signOut("logged-out"),
  });
};

export const useLogoutAllMutation = () => {
  const { signOut } = useAuth();
  return useMutation({
    mutationFn: authService.logoutAll,
    onSuccess: () => signOut("logged-out"),
  });
};

export const useChangePasswordMutation = () => {
  const { signOut } = useAuth();
  return useMutation({
    mutationFn: (input: ChangePasswordRequest) =>
      authService.changePassword(input),
    onSuccess: () => signOut("password-changed"),
  });
};
