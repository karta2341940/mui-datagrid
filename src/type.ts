import type { PickerValue } from "@mui/x-date-pickers/internals";
import { type Dispatch, type SetStateAction } from 'react';
import { DateTime } from "luxon";

export type dispatch<T> = Dispatch<SetStateAction<T>>

export type useStateConstructure<T> = [T, dispatch<T>]

export type FieldNameType<H extends readonly HeaderType[]> = keyof RecordListBodyType<H>

export type Listener = () => void
export type RecordListBodyType<H extends readonly { field: string }[]> = Record<H[number]['field'], ColumnValueType> & { digest: string, UUID: string }

export type ViewProps = {
  align?: "center" | "right" | "left",
  editable?: boolean,
  value: unknown,
  id: string | undefined
}

export type ColumnValueType = string | number | FilesTypeArray

export type ColumnsGridBoxProps = {
  totalWidth: number,
  value?: ColumnValueType
} & HeaderTypeOptional & HeaderCommonType

export type dataType = "Text" |
  "Number" |
  "Date" |
  "Select" |
  "AutoComplete" |
  "Header" |
  "Files" |
  "Digest"

export type HeaderMenuItemNames = "showFilter" | "showPin"

export type ListMenuShowItemProps = {
  [_unused_k in HeaderMenuItemNames]?: boolean
}

export type HeaderTypeOptional = {
  sortable?: boolean,
  searchable?: boolean,
  menu?: ListMenuShowItemProps,
  editable?: boolean,
  align?: "center" | "right" | "left",
  dataType?: dataType
  viewOption?: ViewOption,
  stickable?: boolean
  includeDigest?: boolean
}

export type ViewOption = {
  "TextOption"?: TextViewOption,
  "NumberOption"?: NumberViewOption,
  "DateOption"?: DateViewOption,
  "ListOption"?: ListViewOption,
  "AutoCompleteOption"?: AutoCompleteViewOption,
  "FileOption"?: FileViewOption
}

export type FileType =
  | {
    fileName: string,
    fileURL?: string,
    filePointer: File,
    fileUUID: string,
    fileState: 'local' | 'remote'
  }
  | {
    fileName: string,
    fileURL: string,
    filePointer?: File,
    fileUUID: string,
    fileState: 'local' | 'remote'
  }

export type TextViewOption = {
  placeholder?: string
}

export type FilesTypeArray = FileType[]

export type FileViewOption = {
  resolveFileUrl: (path: string) => string
}

export type MultiSelectListViewOption = object

export type AutoCompleteViewOption = {
  placeholder?: string
  bindFieldName: FieldNameType<HeaderType[]>
  targetFieldName: FieldNameType<HeaderType[]>
}

export type ListViewOption = {
  name: string,
  value: string | number
}[]

export type DateRangeViewOption = object

export type DateViewOption = {
  maxDate: (_unused_date: DateTime<boolean>) => DateTime<boolean>,
  minDate: (_unused_date: DateTime<boolean>) => DateTime<boolean>,
  /**
   * default is ISO
   */
  outputFormat?: "Date" | "ISO",
  views: ("yyyy" | "MM" | "dd")[],
  format: string,
  syncUpdate?: {
    fieldName: string,
    handler: (_unused_date: DateTime<boolean>) => ColumnValueType
  }[]
}
export type RecordHistory<H extends readonly HeaderType[]> = { data: RecordListBodyType<H>, operateType: operatorType }

export type RecordListRef<H extends readonly HeaderType[]> = {
  /**
   * 清空指定fieldName的queryString
   * @param fieldNames 
   * @returns 
   */
  clearQueryString: (fieldNames: Array<FieldNameType<H>>) => void
  /**
   * 
   * @param UUID 
   * @returns 
   */
  getData: (UUID: string) => RecordListBodyType<H> | undefined
  /**
   * 清除歷史紀錄
   * @returns 
   */
  deleteHistory: (data?: RecordHistory<H>) => void
  /**
   * 取得完整記錄
   * @returns 
   */
  getTable: () => RecordListBodyType<H>[],
  /**
   * 取得操作紀錄
   * @returns 
   */
  getHistory: () => { UUID: string, data: RecordListBodyType<H>, operateType: operatorType }[],
  /**
   * 插入紀錄
   * @param _unused_data 
   * @returns 
   */
  insertRecord: (_unused_data: RecordListBodyType<H>) => Promise<void>,
  /**
   * 刪除紀錄
   * @returns 
   */
  deleteRecord: () => void,
  /**
   * 更新Table並重新建立新的TableStore
   * @returns 
   */
  replaceTable: () => void,
  /**
   * RecordList內部所用之哈希函數
   * @returns 
   */
  hash: (_unused_string: string) => Promise<string>,
}

export type DateViewOptionOnChangeHandlerProps = {
  fieldName: string,
  UUID: string,
  dateUpdated: PickerValue,
  tableSet: dispatch<RecordListBodyType<HeaderType[]>[]>
}

export type NumberViewOption = {
  range: [number, number]
  step: number,
}

export type HeaderType = {
  field: string,
  headerName: string,
} & HeaderTypeOptional & HeaderCommonType

export type HeaderCommonType = {
  colWidth: number,
}

export type DialogProps = {
  isOpen: boolean,
  fieldType: "Date" | "DateRange" | "",
  id?: string,
  value?: unknown,
  options?: {
    "DateOption"?: DateViewOption,
    "DateRangeOption"?: DateRangeViewOption,
  }
}

export type operatorType = "Add" | "Update" | "Delete"

export type sortDirectionType = "asc" | "desc"



export type alertFnType = (_unused_message: string, _unused_variant: "default" | "info" | "error" | "success" | "warning") => void

export type uploadFnReturnType =
  | { url: string, error?: string, error_description?: string, error_stack?: string }
  | { url: undefined, error: string, error_description: string, error_stack: string }
export type uploadFnType = (_unused_file: FormData) => Promise<uploadFnReturnType>