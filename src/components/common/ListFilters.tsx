import { SearchOutlined } from "@ant-design/icons";
import { Input, Select } from "antd";
import type { FC } from "react";
import type { ActiveFilter } from "../../hooks/useListControls.ts";

/** Search box for a list's toolbar. */
export const SearchInput: FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}> = ({ value, onChange, placeholder }) => (
  <Input
    allowClear
    prefix={<SearchOutlined className="list-search-icon" />}
    placeholder={placeholder}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="list-search"
    aria-label={placeholder}
  />
);

const ACTIVE_OPTIONS: { value: ActiveFilter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

/** Active / inactive filter; cleared means both. */
export const ActiveSelect: FC<{
  value: ActiveFilter | undefined;
  onChange: (value: ActiveFilter | undefined) => void;
}> = ({ value, onChange }) => (
  <Select
    allowClear
    placeholder="All statuses"
    value={value}
    options={ACTIVE_OPTIONS}
    onChange={onChange}
    className="list-filter"
    aria-label="Filter by status"
  />
);
