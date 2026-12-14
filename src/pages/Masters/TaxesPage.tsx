import { PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Empty,
  Result,
  Table,
  Typography,
  type TableColumnsType,
} from "antd";
import { useMemo, useState, type FC } from "react";
import CodeTag from "../../components/common/CodeTag.tsx";
import { ActiveSelect } from "../../components/common/ListFilters.tsx";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import RowActions from "../../components/common/RowActions.tsx";
import StatusTag from "../../components/common/StatusTag.tsx";
import {
  useTaxesQuery,
  useUpdateTaxMutation,
} from "../../hooks/api/useMasterApi.ts";
import { useConfirmActiveToggle } from "../../hooks/useConfirmActiveToggle.tsx";
import { useListControls } from "../../hooks/useListControls.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { Tax } from "../../interface/master.ts";
import TaxFormModal from "./TaxFormModal.tsx";
import "./Masters.scss";

/** The company's tax rates, picked on items and voucher lines. */
const TaxesPage: FC = () => {
  const taxes = useTaxesQuery();
  const update = useUpdateTaxMutation();
  const confirmToggle = useConfirmActiveToggle();
  const can = usePermission();
  const canManage = can("master.manage");
  const list = useListControls();
  const [formTarget, setFormTarget] = useState<Tax | "new" | null>(null);

  const shown = useMemo(
    () =>
      (taxes.data ?? []).filter(
        (tax) => list.isActive === undefined || tax.isActive === list.isActive,
      ),
    [taxes.data, list.isActive],
  );

  const columns: TableColumnsType<Tax> = [
    {
      title: "Code",
      dataIndex: "code",
      width: 120,
      responsive: ["sm"],
      render: (code: string) => <CodeTag code={code} />,
    },
    {
      title: "Name",
      key: "name",
      render: (_, tax) => (
        <div className="list-cell-main">
          <Typography.Text type="secondary" className="list-cell-code">
            {tax.code}
            {!tax.isActive && " · Inactive"}
          </Typography.Text>
          <Typography.Text strong>{tax.name}</Typography.Text>
        </div>
      ),
    },
    {
      title: "Rate",
      dataIndex: "rate",
      align: "right",
      render: (rate: number) => (
        <Typography.Text strong className="taxes-rate">
          {rate}%
        </Typography.Text>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      responsive: ["sm"],
      render: (isActive: boolean) => <StatusTag active={isActive} />,
    },
    ...(canManage
      ? [
          {
            title: (
              <Typography.Text className="sr-only">Actions</Typography.Text>
            ),
            key: "actions",
            align: "right" as const,
            render: (_: unknown, tax: Tax) => (
              <RowActions
                name={tax.name}
                isActive={tax.isActive}
                onEdit={() => setFormTarget(tax)}
                onToggleActive={() =>
                  confirmToggle({
                    name: tax.name,
                    isActive: tax.isActive,
                    // A tax active items still use can't be turned off: the API says
                    // so (409 TAX_IN_USE) and apiClient shows its message.
                    onConfirm: (isActive, successMessage) =>
                      update.mutateAsync({
                        id: tax.id,
                        input: { isActive },
                        successMessage,
                      }),
                  })
                }
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="masters-page">
      <PageHeader
        eyebrow="Masters"
        title="Tax rates"
        description="VAT rates for items and voucher lines. A rate never changes once created, so past vouchers stay correct."
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New tax rate
            </Button>
          )
        }
      />

      <ListPanel
        title="Tax rates"
        count={taxes.data ? shown.length : undefined}
        filters={<ActiveSelect value={list.active} onChange={list.setActive} />}
      >
        {taxes.isError ? (
          <Result
            status="error"
            title="Couldn't load tax rates"
            subTitle={taxes.error.message}
            extra={<Button onClick={() => taxes.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<Tax>
            rowKey="id"
            columns={columns}
            dataSource={shown}
            loading={taxes.isPending}
            pagination={false}
            scroll={{ x: "max-content" }}
            rowClassName={(tax) => (tax.isActive ? "" : "list-row-inactive")}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No tax rates"
                />
              ),
            }}
          />
        )}
      </ListPanel>

      <TaxFormModal
        open={formTarget !== null}
        tax={formTarget === "new" ? null : formTarget}
        onClose={() => setFormTarget(null)}
      />
    </div>
  );
};

export default TaxesPage;
