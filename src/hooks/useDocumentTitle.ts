import { useEffect } from "react";

const APP_NAME = "Ledger";

/** Sets the browser tab to "<title> · Ledger"; just "Ledger" while there is no title. */
export const useDocumentTitle = (title: string | undefined) => {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
};
