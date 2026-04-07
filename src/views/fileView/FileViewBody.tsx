import { Box } from "@mui/material"
import type { TableStore } from "../../externalStore/tableStore"
import type { alertFnType, dispatch, FilesTypeArray } from "../../type"
import FileChipList from "./FileChipList"

export default function FileViewBody({ value, isReadonly, editable, alertFn, resolveFileUrl, UUID, fieldName, TableStore, dialogStateSet }: {
  value: FilesTypeArray,
  isReadonly: boolean,
  editable: boolean,
  alertFn: alertFnType,
  resolveFileUrl: (path: string) => string,
  UUID: string,
  fieldName: string,
  TableStore: TableStore<any>,
  dialogStateSet: dispatch<boolean>
}) {
  if (value.length === 0) {
    return !isReadonly
      ? <Box component={'div'} height={'100%'} onClick={() => dialogStateSet(true)}>點擊新增附件</Box>
      : <>無附件</>
  }

  return (
    <FileChipList
      value={value}
      isReadonly={isReadonly}
      editable={editable}
      alertFn={alertFn}
      resolveFileUrl={resolveFileUrl}
      UUID={UUID}
      fieldName={fieldName}
      TableStore={TableStore}
      dialogStateSet={dialogStateSet}
    />
  )
}
