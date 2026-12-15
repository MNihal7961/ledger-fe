import { useEffect } from "react";

const APP_NAME = "Ledger";

// "<title> · Ledger", or just "Ledger" while there is no title
export const useDocumentTitle = (title: string | undefined) => {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
};
