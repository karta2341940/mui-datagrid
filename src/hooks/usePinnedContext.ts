import { useContext } from "react";
import { Pinned } from "../context/pinnedContext";

export const usePinnedContext = () => {
  const context = useContext(Pinned);
  if (!context) throw new Error("usePinned 必須在 Pinned.Provider 內使用");
  return context;
};

export default usePinnedContext