import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "./AuthContext.ts";

export const useAuth = (): AuthContextValue => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
};
