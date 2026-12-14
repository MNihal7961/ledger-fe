import { PlusOutlined } from "@ant-design/icons";
import { Button, Typography } from "antd";
import type { FC } from "react";
import { useSearchParams } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import VoucherNumber from "../../components/voucher/VoucherNumber.tsx";
import type { VoucherTypeInfo } from "../../config/voucherTypes.tsx";
import { useNextVoucherNumberQuery } from "../../hooks/api/useVoucherApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { todayUtc } from "../../utils/calendarDate.ts";
import VoucherFormDrawer from "./form/VoucherFormDrawer.tsx";
import "./Vouchers.scss";

/**
 * A voucher type's page. "New …" opens the form in a drawer; `?new` in the address
 * keeps it open, so Back closes it and the link can be shared.
 */
const VoucherTypePage: FC<{ type: VoucherTypeInfo }> = ({ type }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const can = usePermission();
  const canCreate = can("voucher.create");
  const creating = canCreate && searchParams.has("new");
  const name = type.name.toLowerCase();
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
        description={type.description}
        documentTitle={creating ? `New ${name}` : undefined}
        actions={
          canCreate && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setSearchParams({ new: "" })}
            >
              New {name}
            </Button>
          )
        }
      />

      <section className="voucher-type-start">
        <div
          className={`voucher-type-icon voucher-tone-${type.tone}`}
          aria-hidden="true"
        >
          {type.icon}
        </div>
        <div className="voucher-type-start-text">
          <Typography.Title level={5} className="voucher-numbering-title">
            {canCreate ? `Create a ${type.name.toLowerCase()}` : type.plural}
          </Typography.Title>
          <Typography.Text type="secondary">
            {canCreate
              ? "Fill in the form, check the ledger entries it will write, then save it as a draft or post it."
              : "You can open vouchers but not create them."}
          </Typography.Text>
          {nextNumber.data && (
            <Typography.Text
              type="secondary"
              className="voucher-type-start-next"
            >
              Next number today:{" "}
              <VoucherNumber
                number={nextNumber.data.nextNumber}
                copyable={false}
              />
            </Typography.Text>
          )}
        </div>
      </section>

      {canCreate && (
        <VoucherFormDrawer
          type={type}
          open={creating}
          onClose={() => setSearchParams({})}
        />
      )}
    </div>
  );
};

export default VoucherTypePage;
