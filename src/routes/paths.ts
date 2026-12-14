import type { Location } from "react-router";

export const PATHS = {
  home: "/",
  login: "/login",
  profile: "/profile",
  companies: "/admin/companies",
} as const;

export const companyPath = (companyId: string): string =>
  `${PATHS.companies}/${companyId}`;

export interface LoginLocationState {
  from?: Location;
}
