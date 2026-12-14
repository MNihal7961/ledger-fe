import type { Location } from "react-router";

export const PATHS = {
  home: "/",
  login: "/login",
  profile: "/profile",
  vouchers: "/vouchers",
  companies: "/admin/companies",
  users: "/admin/users",
  roles: "/admin/roles",
  financialYears: "/admin/financial-years",
  accounts: "/masters/accounts",
  customers: "/masters/customers",
  suppliers: "/masters/suppliers",
  items: "/masters/items",
  taxes: "/masters/taxes",
} as const;

export const companyPath = (companyId: string): string =>
  `${PATHS.companies}/${companyId}`;

export interface LoginLocationState {
  from?: Location;
}
