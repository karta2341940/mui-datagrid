import { forwardRef, useImperativeHandle, useMemo, type ReactNode, type Ref } from "react";
import StoreContext from "../context/storeContext";
import { TableStore } from "../externalStore/tableStore";
import type { FieldNameType, HeaderType, RecordHistory, RecordListRef } from "../type";
import { recordListCrypto } from "../utils";

function StoreProvider<const H extends readonly HeaderType[]>({ tableStore, children }: { tableStore: TableStore<H>, children: ReactNode }, ref: Ref<RecordListRef<H>>) {
  const crypto = useMemo(() => new recordListCrypto(), [])
  const hashFn = useMemo(() => crypto.hash.bind(crypto), [crypto])
  useImperativeHandle(ref, () => ({
    clearQueryString(fieldNames: Array<FieldNameType<H>>) {
      const clearDictionary = {} as Record<FieldNameType<H>, string>
      for (const fieldName of fieldNames) {
        (clearDictionary as Record<string, string>)[fieldName as string] = "";
      }
      tableStore.setQueryString = clearDictionary
      return
    },
    deleteHistory(data?: RecordHistory<H>) {
      tableStore.deleteOperationHistory(data)
    },
    getTable() {
      return tableStore.getAllData()
    },
    getHistory() {
      return tableStore.history
    },
    deleteRecord() {
      return true
    },
    replaceTable() {
      return true
    },
    getData(UUID: string) {
      return tableStore.getRowData(UUID)
    },
    async insertRecord(data) {
      await tableStore.addRow(data)
    },

    async hash(str: string) {
      return await crypto.hash(str)
    }
  }), [tableStore])

  return (
    <StoreContext.Provider value={{
      TableStore: tableStore,
      hash: hashFn,
    }}>
      {children}
    </StoreContext.Provider>
  )
}

export default forwardRef(StoreProvider)