import { Add } from "@mui/icons-material"
import { Chip, ListItem } from "@mui/material"
import type { dispatch } from "../../type"

export default function AddNewChip({ editable, dialogStateSet }: {
  editable: boolean,
  dialogStateSet: dispatch<boolean>
}) {
  if (!editable) return (<></>)

  return (
    <ListItem sx={{ width: 'fit-content', padding: '8px 4px' }}>
      <Chip
        icon={<Add />}
        label="新增檔案"
        onClick={() => {
          dialogStateSet(true)
        }}
      />
    </ListItem>
  )
}
