import { Box } from "@mui/material"
import { useCallback, useMemo, useState } from "react"
import useStoreContext from "../../hooks/useStoreContext"
import useTableLayoutContext from "../../hooks/useTableLayoutContext"
import type { FilesTypeArray, ViewProps } from "../../type"
import FileUploadDialog from "./FileUploadDialog"
import FileViewBody from "./FileViewBody"

export default function FileView({
  editable = false,
  id,
  value,
  resolveFileUrl,
}: { value?: FilesTypeArray, resolveFileUrl: (path: string) => string } & ViewProps) {

  if (value == undefined) return (<></>)

  if (id == undefined) throw new Error("id is undefined")
  const [fieldName, UUID] = id.split('--')
  if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/fileView)")

  const { TableStore, hash } = useStoreContext()
  const { readonly, alertFn } = useTableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])
  const [dialogOpen, dialogOpenSet] = useState(false)

  const handleUploadSubmit = useCallback(async (newFiles: FilesTypeArray) => {
    if (value == undefined) {
      alertFn("發生未知錯誤", "error")
      return
    }
    const newValue = [...value, ...newFiles]
    await TableStore.updateRow(UUID, fieldName, newValue)
    dialogOpenSet(false)
  }, [value, TableStore, UUID, fieldName, alertFn])

  return (
    <Box
      component={'div'}
      sx={{
        width: '100%',
        padding: '10px 5px',
        textAlign: 'center',
        color: 'gray',
        userSelect: "none",
        cursor: value.length === 0 && !isReadonly ? 'pointer' : 'default',
        maxHeight: '10em',
        overflow: 'auto'
      }}
    >
      <FileViewBody
        value={value}
        isReadonly={isReadonly}
        editable={editable}
        alertFn={alertFn}
        resolveFileUrl={resolveFileUrl}
        UUID={UUID}
        fieldName={fieldName}
        TableStore={TableStore}
        dialogStateSet={dialogOpenSet}
      />

      {editable && (
        <FileUploadDialog
          open={dialogOpen}
          onClose={() => dialogOpenSet(false)}
          onSubmit={handleUploadSubmit}
          hashFn={hash}
        />
      )}
    </Box>
  )
}
