import { Table, Typography, type TableColumnsType } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import type {
  ReportScope,
  StatementRow,
  StatementSection,
} from "../../interface/report.ts";
import { branchAmount } from "../../utils/reports.ts";
import ListPanel from "../common/ListPanel.tsx";
import { Money } from "./ReportParts.tsx";
import "../common/ListPanel.scss";
import "./StatementTable.scss";

interface StatementTableProps {
  title: string;
  section: StatementSection;
  scope: ReportScope;
  branches: { id: string; code: string; name: string }[];
  totalLabel: string;
  /** Where an account's row leads (its ledger for the same period), if anywhere. */
  accountHref?: (accountId: string) => string;
}

/**
 * One section of a statement (income, assets…): a line per account, then its
 * total. In the all-branches view each branch gets a column, then the combined
 * figure.
 */
const StatementTable: FC<StatementTableProps> = ({
  title,
  section,
  scope,
  branches,
  totalLabel,
  accountHref,
}) => {
  const perBranch = scope === "company" ? branches : [];
  const columns: TableColumnsType<StatementRow> = [
    {
      title: "Account",
      key: "account",
      render: (_, row) =>
        row.account ? (
          <div className="list-cell-main">
            {accountHref ? (
              <Link to={accountHref(row.account.id)}>{row.account.name}</Link>
            ) : (
              <Typography.Text>{row.account.name}</Typography.Text>
            )}
            <Typography.Text type="secondary" className="list-cell-sub">
              {row.account.code}
            </Typography.Text>
          </div>
        ) : (
          // Calculated, not an account: profit carried into equity.
          <Typography.Text italic>{row.label}</Typography.Text>
        ),
    },
    ...perBranch.map((branch) => ({
      title: branch.code,
      key: branch.id,
      align: "right" as const,
      render: (_: unknown, row: StatementRow) => (
        <Money value={branchAmount(row.byBranch, branch.id)} dashZero />
      ),
    })),
    {
      title: perBranch.length > 0 ? "Combined" : "Amount",
      key: "amount",
      align: "right",
      render: (_, row) => <Money value={row.amount} />,
    },
  ];

  return (
    <ListPanel title={title}>
      <Table<StatementRow>
        rowKey={(row) => row.account?.id ?? row.label}
        columns={columns}
        dataSource={section.rows}
        pagination={false}
        size="middle"
        scroll={{ x: "max-content" }}
        className="statement-table"
        locale={{ emptyText: "Nothing in this period" }}
        summary={() => (
          <Table.Summary.Row className="statement-total">
            <Table.Summary.Cell index={0}>
              <Typography.Text strong>{totalLabel}</Typography.Text>
            </Table.Summary.Cell>
            {perBranch.map((branch, index) => (
              <Table.Summary.Cell
                key={branch.id}
                index={index + 1}
                align="right"
              >
                <Money
                  value={branchAmount(section.byBranch, branch.id)}
                  strong
                />
              </Table.Summary.Cell>
            ))}
            <Table.Summary.Cell index={perBranch.length + 1} align="right">
              <Money value={section.total} strong />
            </Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    </ListPanel>
  );
};

export default StatementTable;
