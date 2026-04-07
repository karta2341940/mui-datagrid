import { createContext } from "react";
import type { TableStore } from "../externalStore/tableStore";
import type { HeaderType } from "../type";



function createStoreContext<H extends readonly HeaderType[]>() {
  const StoreContext = createContext<{
    TableStore: TableStore<H>,
    hash: (_unused_val: string | ArrayBuffer | Uint8Array<ArrayBufferLike>) => Promise<string>,
  } | null>(null);

  return { StoreContext };
}


export const { StoreContext } = createStoreContext()

export default StoreContext 