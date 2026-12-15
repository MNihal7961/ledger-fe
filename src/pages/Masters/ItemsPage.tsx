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
  useItemsQuery,
  useUpdateItemMutation,
} from "../../hooks/api/useMasterApi.ts";
import { useConfirmActiveToggle } from "../../hooks/useConfirmActiveToggle.tsx";
import { useListControls } from "../../hooks/useListControls.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { Item } from "../../interface/master.ts";
import { formatAmount } from "../../utils/money.ts";
import { scrollPageToTop } from "../../utils/scroll.ts";
import ItemFormModal from "./ItemFormModal.tsx";
import "./Masters.scss";

const PAGE_SIZE = 20;

const ItemsPage: FC = () => {
  const can = usePermission();
  const canManage = can("master.manage");
  const list = useListControls();
  const update = useUpdateItemMutation();
  const confirmToggle = useConfirmActiveToggle();
  const [formTarget, setFormTarget] = useState<Item | "new" | null>(null);

  const items = useItemsQuery({
    page: list.page,
    limit: PAGE_SIZE,
    search: list.search || undefined,
    isActive: list.isActive,
  });
  const total = items.data?.pagination.total ?? 0;

  const columns: TableColumnsType<Item> = [
    {
      title: "Code",
      dataIndex: "code",
      width: 120,
      responsive: ["sm"],
      render: (code: string) => <CodeTag code={code} />,
    },
    {
      title: "Item",
      key: "name",
      render: (_, item) => (
        <div className="list-cell-main">
          <Typography.Text type="secondary" className="list-cell-code">
            {item.code}
            {!item.isActive && " · Inactive"}
          </Typography.Text>
          <Typography.Text strong>{item.name}</Typography.Text>
          {item.description && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {item.description}
            </Typography.Text>
          )}
        </div>
      ),
    },
    {
      title: "Unit",
      dataIndex: "unit",
      responsive: ["sm"],
    },
    {
      title: "Price",
      dataIndex: "price",
      align: "right",
      render: (price: string) => (
        <Typography.Text strong className="list-amount">
          {formatAmount(price)}
        </Typography.Text>
      ),
    },
    {
      title: "VAT",
      key: "tax",
      responsive: ["md"],
      render: (_, item) =>
        item.tax ? (
          <Tag variant="filled">{item.tax.name}</Tag>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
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
            render: (_: unknown, item: Item) => (
              <RowActions
                name={item.name}
                isActive={item.isActive}
                onEdit={() => setFormTarget(item)}
                onToggleActive={() =>
                  confirmToggle({
                    name: item.name,
                    isActive: item.isActive,
                    onConfirm: (isActive, successMessage) =>
                      update.mutateAsync({
                        id: item.id,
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
        title="Items"
        description="Goods and services you sell or buy, with their price before VAT."
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New item
            </Button>
          )
        }
      />

      <ListPanel
        title="All items"
        count={items.data ? total : undefined}
        filters={
          <>
            <SearchInput
              value={list.searchInput}
              onChange={list.setSearchInput}
              placeholder="Search code or name"
            />
            <ActiveSelect value={list.active} onChange={list.setActive} />
          </>
        }
      >
        {items.isError ? (
          <Result
            status="error"
            title="Couldn't load items"
            subTitle={items.error.message}
            extra={<Button onClick={() => items.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<Item>
            rowKey="id"
            columns={columns}
            dataSource={items.data?.items}
            loading={
              items.isPending || (items.isFetching && items.isPlaceholderData)
            }
            scroll={{ x: "max-content" }}
            rowClassName={(item) => (item.isActive ? "" : "list-row-inactive")}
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
                    list.filtered ? "No items match" : "No items yet"
                  }
                />
              ),
            }}
          />
        )}
      </ListPanel>

      <ItemFormModal
        open={formTarget !== null}
        item={formTarget === "new" ? null : formTarget}
        onClose={() => setFormTarget(null)}
      />
    </div>
  );
};

export default ItemsPage;
