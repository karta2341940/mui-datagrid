import { v5 } from 'uuid'
import type { alertFnType, FileType } from "../../type"

export async function downloadFile(
  file: FileType,
  alertFn: alertFnType,
  resolveFileUrl: (path: string) => string
) {
  if (file.filePointer != undefined) {
    const url = URL.createObjectURL(file.filePointer)
    const a = document.createElement('a')
    a.href = url
    a.download = file.fileName
    a.click()
    URL.revokeObjectURL(url)
    return
  }

  if (file.fileURL == undefined) {
    alertFn("此檔案無法下載", 'warning')
    return
  }

  const response = await fetch(resolveFileUrl(file.fileURL))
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
}

export async function prepareNewFile(
  file: File,
  hashFn: (val: string | ArrayBuffer) => Promise<string>
): Promise<FileType> {
  const buf = await file.arrayBuffer()
  const dataDigest = await hashFn(buf)
  const digest = await hashFn(dataDigest + file.name)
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
