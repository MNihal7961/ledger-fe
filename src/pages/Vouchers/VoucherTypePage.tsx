import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import type { FC } from "react";
import { useSearchParams } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import VoucherNumber from "../../components/voucher/VoucherNumber.tsx";
import type { VoucherTypeInfo } from "../../config/voucherTypes.tsx";
import { useNextVoucherNumberQuery } from "../../hooks/api/useVoucherApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { todayUtc } from "../../utils/calendarDate.ts";
import VoucherFormDrawer from "./form/VoucherFormDrawer.tsx";
import VoucherList from "./list/VoucherList.tsx";
import "./Vouchers.scss";

/**
 * A voucher type's page: its list, and "New …", which opens the form in a drawer.
 * `?new` in the address keeps the drawer open, so Back closes it and the link can
 * be shared; the list's own filters stay as they are.
 */
const VoucherTypePage: FC<{ type: VoucherTypeInfo }> = ({ type }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const can = usePermission();
  const canCreate = can("voucher.create");
  const creating = canCreate && searchParams.has("new");
  const name = type.name.toLowerCase();
  const setCreating = (open: boolean) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (open) next.set("new", "");
      else next.delete("new");
      return next;
    });
  const nextNumber = useNextVoucherNumberQuery(
    type.code,
    todayUtc(),
    canCreate,
  );

  return (
    <div className="vouchers-page">
      <PageHeader
        eyebrow="Vouchers"
        title={type.plural}
        description={
          <>
            {type.description}
            {nextNumber.data && (
              <span className="voucher-type-next">
                {" "}
                Next number today:{" "}
                <VoucherNumber
                  number={nextNumber.data.nextNumber}
                  copyable={false}
                />
              </span>
            )}
          </>
        }
        documentTitle={creating ? `New ${name}` : undefined}
        actions={
          canCreate && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreating(true)}
            >
              New {name}
            </Button>
          )
        }
      />

      <VoucherList type={type} />

      {canCreate && (
        <VoucherFormDrawer
          type={type}
          open={creating}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
};

export default VoucherTypePage;
