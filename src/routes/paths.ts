import type { Location } from "react-router";

export const PATHS = {
  home: "/",
  login: "/login",
  changePassword: "/change-password",
} as const;

export interface LoginLocationState {
  from?: Location;
}
