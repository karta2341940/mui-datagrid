import { Chip } from "@mui/material"
import type { useStateConstructure } from "../../type"

export default function FileChip({ data, fileListState }: {
  data: File,
  fileListState: useStateConstructure<Set<File>>
}) {
  const { name, type } = data
  const [_unused_fileList, fileListSet] = fileListState

  return (
    <Chip
      label={name}
      sx={{ cursor: 'pointer' }}
      onClick={(e) => {
        e.stopPropagation()
        if (type.includes('image')) {
          const url = URL.createObjectURL(data)
          window.open(url)
          URL.revokeObjectURL(url)
        }
      }}
      onDelete={() => {
        fileListSet(prev => {
          const next = new Set(prev)
          next.delete(data)
          return new Set(next)
        })
      }}
    />
  )
}
