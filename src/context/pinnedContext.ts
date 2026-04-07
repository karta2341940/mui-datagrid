import type { useStateConstructure } from "../type";
import { createContext } from "react";
import type { HeaderType } from "../type";



function createPinned<H extends readonly HeaderType[]>() {
  const Pinned = createContext<{
    pinned: useStateConstructure<H[number]['field']>,
  } | null>(null);

  return { Pinned };
}


export const { Pinned } = createPinned()
export default Pinned 