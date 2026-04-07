import { createContext } from "react";
import type { alertFnType, HeaderType } from "../type";



function createTableLayout<H extends readonly HeaderType[]>() {
  const TableLayout = createContext<{
    totalWidth: number;
    HeaderArray: H,
    alertFn: alertFnType,
    deleteMode: boolean,
    readonly: boolean
  } | null>(null);

  return { TableLayout };
}


export const { TableLayout } = createTableLayout()
export default TableLayout 