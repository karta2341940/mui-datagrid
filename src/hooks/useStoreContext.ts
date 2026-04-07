import { useContext } from "react";
import { StoreContext } from "../context/storeContext";

export const useStoreContext = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStoreContext 必須在 StoreContext.Provider 內使用");
  return context;
};

export default useStoreContext