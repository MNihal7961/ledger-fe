import { PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Empty,
  Result,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from "antd";
import { useState, type FC } from "react";
import CodeTag from "../../components/common/CodeTag.tsx";
import {
  ActiveSelect,
  SearchInput,
} from "../../components/common/ListFilters.tsx";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import RowActions from "../../components/common/RowActions.tsx";
import StatusTag from "../../components/common/StatusTag.tsx";
import {
  usePartiesQuery,
  useUpdatePartyMutation,
} from "../../hooks/api/useMasterApi.ts";
import { useCompanySettings } from "../../hooks/useCompanySettings.ts";
import { useConfirmActiveToggle } from "../../hooks/useConfirmActiveToggle.tsx";
import { useListControls } from "../../hooks/useListControls.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { Party, PartyType } from "../../interface/master.ts";
import { formatAmount } from "../../utils/money.ts";
import { scrollPageToTop } from "../../utils/scroll.ts";
import PartyFormModal from "./PartyFormModal.tsx";
import "./Masters.scss";

const PAGE_SIZE = 20;

const COPY: Record<
  PartyType,
  { title: string; description: string; noun: string }
> = {
  customer: {
    title: "Customers",
    description:
      "Who you sell to: their contact details and how much credit they get.",
    noun: "customer",
  },
  supplier: {
    title: "Suppliers",
    description: "Who you buy from, for purchase invoices and payments.",
    noun: "supplier",
  },
};

const PartiesPage: FC<{ type: PartyType }> = ({ type }) => {
  const copy = COPY[type];
  const can = usePermission();
  const canManage = can("master.manage");
  const list = useListControls();
  const update = useUpdatePartyMutation();
  const confirmToggle = useConfirmActiveToggle();
  const { baseCurrency } = useCompanySettings();
  const [formTarget, setFormTarget] = useState<Party | "new" | null>(null);

  const parties = usePartiesQuery({
    type,
    page: list.page,
    limit: PAGE_SIZE,
    search: list.search || undefined,
    isActive: list.isActive,
  });
  const total = parties.data?.pagination.total ?? 0;

  const columns: TableColumnsType<Party> = [
    {
      title: "Code",
      dataIndex: "code",
      width: 110,
      responsive: ["sm"],
      render: (code: string) => <CodeTag code={code} />,
    },
    {
      title: "Name",
      key: "name",
      render: (_, party) => (
        <div className="list-cell-main">
          <Typography.Text type="secondary" className="list-cell-code">
            {party.code}
            {!party.isActive && " · Inactive"}
          </Typography.Text>
          <span className="party-name">
            <Typography.Text strong>{party.name}</Typography.Text>
            {party.currency !== baseCurrency && (
              <Tag variant="filled" color="blue" className="party-currency">
                {party.currency}
              </Tag>
            )}
          </span>
          <Typography.Text type="secondary" className="list-cell-sub">
            {party.email || "No email"}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Phone",
      dataIndex: "phone",
      responsive: ["md"],
      render: (phone: string) =>
        phone || <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: "TRN",
      dataIndex: "trn",
      responsive: ["lg"],
      render: (trn: string) =>
        trn || <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: `Credit limit (${baseCurrency})`,
      dataIndex: "creditLimit",
      align: "right",
      responsive: ["sm"],
      render: (limit: string | null) =>
        limit === null ? (
          <Typography.Text type="secondary">No limit</Typography.Text>
        ) : (
          <Typography.Text className="list-amount">
            {formatAmount(limit)}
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
            render: (_: unknown, party: Party) => (
              <RowActions
                name={party.name}
                isActive={party.isActive}
                onEdit={() => setFormTarget(party)}
                onToggleActive={() =>
                  confirmToggle({
                    name: party.name,
                    isActive: party.isActive,
                    onConfirm: (isActive, successMessage) =>
                      update.mutateAsync({
                        id: party.id,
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
        title={copy.title}
        description={copy.description}
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New {copy.noun}
            </Button>
          )
        }
      />

      <ListPanel
        title={`All ${copy.title.toLowerCase()}`}
        count={parties.data ? total : undefined}
        filters={
          <>
            <SearchInput
              value={list.searchInput}
              onChange={list.setSearchInput}
              placeholder="Search code, name or email"
            />
            <ActiveSelect value={list.active} onChange={list.setActive} />
          </>
        }
      >
        {parties.isError ? (
          <Result
            status="error"
            title={`Couldn't load ${copy.title.toLowerCase()}`}
            subTitle={parties.error.message}
            extra={<Button onClick={() => parties.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<Party>
            rowKey="id"
            columns={columns}
            dataSource={parties.data?.parties}
            loading={
              parties.isPending ||
              (parties.isFetching && parties.isPlaceholderData)
            }
            scroll={{ x: "max-content" }}
            rowClassName={(party) =>
              party.isActive ? "" : "list-row-inactive"
            }
            pagination={{
              current: list.page,
              pageSize: PAGE_SIZE,
              total,
              showSizeChanger: false,
              hideOnSinglePage: true,
              onChange: (next) => {
                list.setPage(next);
                scrollPageToTop();
              },
              showTotal: (count, [from, to]) => `${from}–${to} of ${count}`,
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    list.filtered
                      ? `No ${copy.title.toLowerCase()} match`
                      : `No ${copy.title.toLowerCase()} yet`
                  }
                />
              ),
            }}
          />
        )}
      </ListPanel>

      <PartyFormModal
        open={formTarget !== null}
        type={type}
        party={formTarget === "new" ? null : formTarget}
        onClose={() => setFormTarget(null)}
      />
    </div>
  );
};

export default PartiesPage;
