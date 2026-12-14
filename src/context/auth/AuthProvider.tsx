import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FC,
  type ReactNode,
} from "react";
import type { MeResponse, PermissionKey } from "../../interface/auth.ts";
import { onSessionEnded } from "../../services/api/apiClient.ts";
import * as authService from "../../services/auth.service.ts";
import { getPermissions } from "../../utils/permissions.ts";
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  type SessionEndReason,
} from "./AuthContext.ts";

interface AuthState {
  status: AuthStatus;
  user: AuthContextValue["user"];
  roles: AuthContextValue["roles"];
  endReason: SessionEndReason | null;
}

const signedIn = ({ user, roles }: MeResponse): AuthState => ({
  status: "authenticated",
  user,
  roles,
  endReason: null,
});

const signedOut = (endReason: SessionEndReason | null): AuthState => ({
  status: "unauthenticated",
  user: null,
  roles: [],
  endReason,
});

const AuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    roles: [],
    endReason: null,
  });

  useEffect(() => {
    let active = true;

    const stopListening = onSessionEnded(() => {
      queryClient.removeQueries();
      setState((prev) =>
        prev.status === "authenticated" ? signedOut("expired") : prev,
      );
    });

    authService
      .restoreSession()
      .then((me) => {
        if (active) setState(me ? signedIn(me) : signedOut(null));
      })
      .catch(() => {
        if (active) setState(signedOut(null));
      });

    return () => {
      active = false;
      stopListening();
    };
  }, [queryClient]);

  const signIn = useCallback((me: MeResponse) => {
    setState(signedIn(me));
  }, []);

  const signOut = useCallback(
    (reason: SessionEndReason) => {
      queryClient.removeQueries();
      setState(signedOut(reason));
    },
    [queryClient],
  );

  const hasPermission = useCallback(
    (key: PermissionKey, branchId?: string | null) =>
      getPermissions(state.roles, branchId).has(key),
    [state.roles],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut, hasPermission }),
    [state, signIn, signOut, hasPermission],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
};

export default AuthProvider;
