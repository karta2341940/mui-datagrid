import { Box, Chip, ListItem } from "@mui/material"
import type { alertFnType, dispatch, FilesTypeArray, FileType } from "../../type"
import type { TableStore } from "../../externalStore/tableStore"
import { downloadFile } from "./fileView.utils"
import AddNewChip from "./AddNewChip"

export default function FileChipList({ value, isReadonly, editable, alertFn, resolveFileUrl, UUID, fieldName, TableStore, dialogStateSet }: {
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
  return (
    <Box component={'ul'} sx={{
      display: 'flex',
      justifyContent: 'left',
      flexWrap: 'wrap',
      listStyle: 'none',
      padding: '0px',
      margin: 0
    }}>
      {
        value.map((file, index) => (
          <ListItem key={index} sx={{ width: 'fit-content', padding: '8px 4px' }}>
            <Chip
              label={file.fileName}
              onClick={() => downloadFile(file, alertFn, resolveFileUrl)}
              onDelete={!isReadonly ? async () => {
                const fileSet = new Set(value)
                fileSet.delete(file)
                await TableStore.updateRow(UUID, fieldName, [...fileSet])
              } : undefined}
            />
          </ListItem>
        ))
      }
      {!isReadonly && <AddNewChip editable={editable} dialogStateSet={dialogStateSet} />}
    </Box>
  )
}
