import { createContext } from "react";
import type {
  MeResponse,
  PermissionKey,
  RoleAssignment,
} from "../../interface/auth.ts";
import type { User } from "../../interface/user.ts";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type SessionEndReason = "expired" | "logged-out" | "password-changed";

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  roles: RoleAssignment[];
  endReason: SessionEndReason | null;
  signIn: (me: MeResponse) => void;
  signOut: (reason: SessionEndReason) => void;
  hasPermission: (key: PermissionKey, branchId?: string | null) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
