import type { dispatch, useStateConstructure } from "../type";
import { Add } from "@mui/icons-material";
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, ListItem } from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from 'react-dropzone';
import useStoreContext from "../hooks/useStoreContext";
import type { FilesTypeArray, FileType, ViewProps } from "../type";
import { v5 } from 'uuid'
import useTableLayoutContext from "../hooks/useTableLayoutContext";
import { usetableLayoutContext } from "../hooks/hooks.index";
import axios from "axios";
// import { baseURL } from "@/utils";


export default function FileView({
  editable = false,
  id,
  value
}: { value?: FilesTypeArray } & ViewProps) {
  if (value == undefined) return (<></>)
  const [newFileList, newFileListSet] = useState<Set<File>>(new Set())
  const { TableStore, hash } = useStoreContext()
  if (id == undefined) throw new Error("id is undefined")
  const [fieldName, UUID] = id.split('--')
  if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
  const [dialogState, dialogStateSet] = useState<boolean>(false)
  const { readonly } = usetableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])


  useEffect(() => {
    newFileListSet(new Set())
  }, [dialogState])

  const { alertFn } = useTableLayoutContext()

  const onFilesEventHandler = useCallback((acceptionFiles: File[]) => {
    const newItems: File[] = [];
    for (const file of acceptionFiles) {
      newItems.push(file);
    }
    newFileListSet(prev => {
      const next = new Set(prev);
      newItems.forEach(item => next.add(item));
      return next;
    });
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    "maxSize": 1024 * 1024 * 5, // 最大可以放5MB的檔案
    "onDrop": onFilesEventHandler,
    'disabled': !dialogState,
    "maxFiles": 10
  })


  const editCondition = (value == undefined || value == null || value.length == 0) && !isReadonly


  return (
    <Box
      component={'div'}
      sx={{
        width: '100%',
        padding: '10px 5px',
        textAlign: 'center',
        color: 'gray',
        userSelect: "none",
        cursor: editCondition ? 'pointer' : 'default',
        maxHeight: '10em',
        overflow: 'auto'
      }}
    >

      {
        value == undefined || value == null || value.length == 0
          ? !isReadonly
            ? <Box component={'div'} height={'100%'} onClick={() => {
              dialogStateSet(true)
              // return alertFn("此功能尚未實作完成", "default")
            }}>點擊新增附件</Box>
            : <>無附件</>
          : <Box component={'ul'} sx={{
            display: 'flex',
            justifyContent: 'left',
            flexWrap: 'wrap',
            listStyle: 'none',
            padding: '0px',
            margin: 0
          }}>
            {
              value.map((file, index) => {
                return (
                  <ListItem key={index} sx={{ width: 'fit-content', padding: '8px 4px' }}>
                    <Chip
                      label={file.fileName}
                      onClick={async () => {
                        if (file.filePointer == undefined) {
                          if (file.fileURL != undefined) {
                            const response = await fetch(baseURL('/' + file.fileURL))
                            if (!response.ok) {
                              alertFn("檔案下載失敗", "error")
                              return
                            }
                            const blob = await response.blob()
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = file.fileName
                            a.click()
                            URL.revokeObjectURL(url)
                          } else {
                            alertFn("此檔案無法下載", 'warning')
                          }
                        } else {
                          const url = URL.createObjectURL(file.filePointer)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = file.fileName
                          a.click()
                          URL.revokeObjectURL(url)
                        }
                      }}
                      onDelete={!isReadonly ? async () => {
                        const fileSet = new Set(value)
                        fileSet.delete(file)
                        await TableStore.updateRow(UUID, fieldName, [...fileSet])
                      } : undefined}
                    />
                  </ListItem>
                )
              })
            }
            {
              !isReadonly
                ? <AddNewChip editable={editable} dialogStateSet={dialogStateSet} />
                : <></>
            }
          </Box>
      }
      {
        editable
          ? <Dialog
            open={dialogState}
            fullWidth
            maxWidth={'sm'}
            onClose={() => {
              dialogStateSet(false)
            }}
          >
            <DialogTitle>新增附件</DialogTitle>
            <DialogContent>
              <Grid {...getRootProps()} sx={{ border: '1px solid gray', padding: newFileList.size != 0 ? "10px 5px" : '50px 10px', borderRadius: '10px', textAlign: 'center', cursor: newFileList.size == 0 ? "pointer" : 'default' }}>
                <input {...getInputProps()} onClick={(e) => {
                  e.stopPropagation()
                }} />
                {
                  newFileList.size == 0
                    ? isDragActive ?
                      <Box sx={{ userSelect: 'none' }} component={'p'}>將檔案拖放到這裡可以新增附件</Box> :
                      <Box sx={{ userSelect: 'none' }} component={'p'}>拖放檔案到此處，或是點擊此處新增附件</Box>
                    :
                    <Box component={'ul'} sx={{
                      display: 'flex',
                      justifyContent: 'left',
                      flexWrap: 'wrap',
                      listStyle: 'none',
                      padding: '0px',
                      margin: 0,

                    }}>

                      {
                        [...newFileList].map((file, index) => {
                          return (
                            <ListItem key={index} sx={{ width: 'fit-content', padding: '8px 4px' }}>
                              <FileChip data={file} fileListState={[newFileList, newFileListSet]} />
                            </ListItem>
                          )
                        })
                      }
                    </Box>
                }

              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={async () => {
                if (value == undefined) { return alertFn("發生未知錯誤", "error") }


                const newListArr: FilesTypeArray = []
                async function preDeal(file: File) {
                  const buf = await file.arrayBuffer()
                  const dataDigest = await hash(buf)
                  const digest = await hash(dataDigest + file.name)
                  const uuid = v5(digest, '6ba7b811-9dad-11d1-80b4-00c04fd430c8')
                  const firstFolder = uuid.substring(0, 4)
                  const secondFolder = uuid.substring(4, 8)
                  const filePrefix = uuid.split('-')[1]
                  const filePath = `${firstFolder}/${secondFolder}/${filePrefix}.${file.name}`
                  return {
                    fileName: file.name,
                    fileURL: filePath,
                    filePointer: file,
                    fileUUID: uuid,
                    fileState: 'local'
                  } as FileType
                }

                for (const v of newFileList) {
                  const fileData = await preDeal(v)
                  newListArr.push(fileData)
                }

                const newValue = [...value, ...newListArr]
                await TableStore.updateRow(UUID, fieldName, newValue)
                dialogStateSet(false)
              }}>
                新增附件
              </Button>
              <Button onClick={() => {
                dialogStateSet(false)
              }}>
                取消
              </Button>
            </DialogActions>
          </Dialog>
          : <></>
      }
    </Box >
  )
}

function AddNewChip({ editable, dialogStateSet }: { editable: boolean, dialogStateSet: dispatch<boolean> }) {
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
  );
}


function FileChip({ data, fileListState }: { data: File, fileListState: useStateConstructure<Set<File>> }) {
  const { name, type } = data
  const [_unused_fileList, fileListSet] = fileListState
  return (
    <Chip
      label={name}
      sx={{ cursor: 'pointer' }}
      onClick={(e) => {
        e.stopPropagation()
        // TODO : 實作預覽大部分檔案功能
        if (type.includes('image')) {
          const url = URL.createObjectURL(data)
          window.open(url)
          URL.revokeObjectURL(url)
        }
        //TODO: alert("此檔案類性暫不提共預覽")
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