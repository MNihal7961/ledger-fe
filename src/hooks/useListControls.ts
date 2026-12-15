import { useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue.ts";

export type ActiveFilter = "active" | "inactive";

// changing the search or the filter goes back to page 1
export const useListControls = () => {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInputState] = useState("");
  const [active, setActiveState] = useState<ActiveFilter | undefined>();
  const search = useDebouncedValue(searchInput.trim());

  return {
    page,
    setPage,
    searchInput,
    setSearchInput: (value: string) => {
      setSearchInputState(value);
      setPage(1);
    },
    active,
    setActive: (value: ActiveFilter | undefined) => {
      setActiveState(value);
      setPage(1);
    },
    // debounced and trimmed, "" when empty
    search,
    // undefined means both
    isActive: active === undefined ? undefined : active === "active",
    filtered: Boolean(search || active),
  };
};
