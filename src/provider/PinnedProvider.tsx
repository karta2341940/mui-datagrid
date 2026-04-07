import type { useStateConstructure } from "../type";
import { useMemo, useState, type ReactNode } from "react";
import { Pinned } from "../context/context.index";
import type { HeaderType } from "../type";

export default function PinnedProvider<const H extends readonly HeaderType[]>({ children }: { children: ReactNode }) {
  const [pinned, pinnedSet] = useState<H[number]['field'] | "">('')
  const contextValue = useMemo(() => {
    return {
      pinned: [pinned, pinnedSet] as useStateConstructure<H[number]['field'] | "">,
    }
  }, [pinned]);

  return (
    <Pinned.Provider value={contextValue}>
      {children}
    </Pinned.Provider>
  )
}