import type { Location } from "react-router";

export const PATHS = {
  home: "/",
  login: "/login",
  profile: "/profile",
} as const;

export interface LoginLocationState {
  from?: Location;
}
