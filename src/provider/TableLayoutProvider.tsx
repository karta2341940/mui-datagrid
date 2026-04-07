import { useMemo, type ReactNode } from "react";
import { TableLayoutContext } from "../context/context.index";
import type { alertFnType, HeaderType, uploadFnType } from "../type";

export default function TableLayoutProvider<const H extends readonly HeaderType[]>({ totalWidth, readonly, columns, children, alertFn, deleteMode }:
  {
    totalWidth: number,
    columns: H,
    alertFn: alertFnType,
    readonly: boolean,
    children: ReactNode,
    deleteMode: boolean
  }) {


  const contextValue = useMemo(() => {
    return {
      totalWidth,
      HeaderArray: columns,
      alertFn,
      deleteMode,
      readonly,
    }
  }, [totalWidth, columns, alertFn, deleteMode, readonly]);

  return (
    <TableLayoutContext.Provider value={contextValue}>
      {children}
    </TableLayoutContext.Provider>
  )
}