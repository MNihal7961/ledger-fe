import {
  BankOutlined,
  BookOutlined,
  CalendarOutlined,
  FieldTimeOutlined,
  PercentageOutlined,
  RiseOutlined,
  ShopOutlined,
  TableOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import { PATHS } from "../routes/paths.ts";

export interface ReportLink {
  path: string;
  title: string;
  description: string;
  icon: ReactNode;
}

/** The reports page's index, in the order an accountant works through them. */
export const REPORT_GROUPS: { title: string; reports: ReportLink[] }[] = [
  {
    title: "Statements",
    reports: [
      {
        path: PATHS.accountLedger,
        title: "Account ledger",
        description: "Every posting to one account, with its running balance.",
        icon: <BookOutlined />,
      },
      {
        path: PATHS.customerLedger,
        title: "Customer ledger",
        description: "What a customer was invoiced, paid and still owes.",
        icon: <TeamOutlined />,
      },
      {
        path: PATHS.supplierLedger,
        title: "Supplier ledger",
        description: "What a supplier billed, was paid and is still owed.",
        icon: <ShopOutlined />,
      },
    ],
  },
  {
    title: "Books",
    reports: [
      {
        path: PATHS.trialBalance,
        title: "Trial balance",
        description: "Every account's balance; debits equal credits.",
        icon: <TableOutlined />,
      },
      {
        path: PATHS.dayBook,
        title: "Day book",
        description: "Each day's vouchers and the rows they wrote.",
        icon: <CalendarOutlined />,
      },
    ],
  },
  {
    title: "Financial statements",
    reports: [
      {
        path: PATHS.profitAndLoss,
        title: "Profit & loss",
        description: "Income less expenses for a period.",
        icon: <RiseOutlined />,
      },
      {
        path: PATHS.balanceSheet,
        title: "Balance sheet",
        description: "Assets, liabilities and equity on a date.",
        icon: <BankOutlined />,
      },
    ],
  },
  {
    title: "Receivables and tax",
    reports: [
      {
        path: PATHS.partyAgeing,
        title: "Party ageing",
        description: "Open balances by age: 0–30, 31–60, 61–90, 90+ days.",
        icon: <FieldTimeOutlined />,
      },
      {
        path: PATHS.vatReport,
        title: "VAT report",
        description: "Output and input VAT by rate, and the net payable.",
        icon: <PercentageOutlined />,
      },
    ],
  },
];
