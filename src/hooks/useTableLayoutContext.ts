import { useContext } from "react";
import { TableLayout } from "../context/tableLayoutContext";

export const useTableLayoutContext = () => {
  const context = useContext(TableLayout);
  if (!context) throw new Error("useTableContext 必須在 TableContext.Provider 內使用");
  return context;
};

export default useTableLayoutContext