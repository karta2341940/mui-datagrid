import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, ListItem } from "@mui/material"
import { useCallback, useEffect, useState } from "react"
import { useDropzone } from "react-dropzone"
import type { FilesTypeArray, useStateConstructure } from "../../type"
import { prepareNewFile } from "./fileView.utils"
import FileChip from "./FileChip"

export default function FileUploadDialog({ open, onClose, onSubmit, hashFn }: {
  open: boolean,
  onClose: () => void,
  onSubmit: (newFiles: FilesTypeArray) => Promise<void>,
  hashFn: (val: string | ArrayBuffer) => Promise<string>
}) {
  const [newFileList, newFileListSet] = useState<Set<File>>(new Set())

  useEffect(() => {
    newFileListSet(new Set())
  }, [open])

  const onFilesEventHandler = useCallback((acceptedFiles: File[]) => {
    newFileListSet(prev => {
      const next = new Set(prev)
      acceptedFiles.forEach(item => next.add(item))
      return next
    })
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    maxSize: 1024 * 1024 * 5,
    onDrop: onFilesEventHandler,
    disabled: !open,
    maxFiles: 10
  })

  const handleSubmit = useCallback(async () => {
    const prepared = await Promise.all(
      [...newFileList].map(file => prepareNewFile(file, hashFn))
    )
    await onSubmit(prepared)
  }, [newFileList, hashFn, onSubmit])

  const fileListState: useStateConstructure<Set<File>> = [newFileList, newFileListSet]

  return (
    <Dialog open={open} fullWidth maxWidth={'sm'} onClose={onClose}>
      <DialogTitle>新增附件</DialogTitle>
      <DialogContent>
        <Grid {...getRootProps()} sx={{
          border: '1px solid gray',
          padding: newFileList.size !== 0 ? "10px 5px" : '50px 10px',
          borderRadius: '10px',
          textAlign: 'center',
          cursor: newFileList.size === 0 ? "pointer" : 'default'
        }}>
          <input {...getInputProps()} onClick={(e) => { e.stopPropagation() }} />
          {
            newFileList.size === 0
              ? isDragActive
                ? <Box sx={{ userSelect: 'none' }} component={'p'}>將檔案拖放到這裡可以新增附件</Box>
                : <Box sx={{ userSelect: 'none' }} component={'p'}>拖放檔案到此處，或是點擊此處新增附件</Box>
              : <Box component={'ul'} sx={{
                display: 'flex',
                justifyContent: 'left',
                flexWrap: 'wrap',
                listStyle: 'none',
                padding: '0px',
                margin: 0,
              }}>
                {
                  [...newFileList].map((file, index) => (
                    <ListItem key={index} sx={{ width: 'fit-content', padding: '8px 4px' }}>
                      <FileChip data={file} fileListState={fileListState} />
                    </ListItem>
                  ))
                }
              </Box>
          }
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleSubmit}>新增附件</Button>
        <Button onClick={onClose}>取消</Button>
      </DialogActions>
    </Dialog>
  )
}
