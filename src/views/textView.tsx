import { Box } from "@mui/material";
import { useCallback, useMemo } from "react";
import { usetableLayoutContext } from "../hooks/hooks.index";
import useStoreContext from "../hooks/useStoreContext";
import type { ViewProps } from "../type";
import InputBaseComponent from "./view.utils";

export default function TextView({
  align = 'center',
  editable = false,
  id,
  value,
  placehoder
}: { value: string, placehoder?: string } & ViewProps) {
  if (value == undefined) return (<></>)
  const { TableStore } = useStoreContext()
  const { readonly } = usetableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])

  const updater = useCallback(async (newValue: string) => {
    if (id == undefined) throw new Error("id is undefined")
    const [fieldName, UUID] = id.split('--')
    if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
    await TableStore.updateRow(UUID, fieldName, newValue)
  }, [TableStore, id])
  if (isReadonly) {
    return (<Box
      sx={{
        padding: "5px 10px",
        overflow: 'auto',
        width: '100%',
        whiteSpace: "pre-line",
        alignContent: align,
        textAlign: align
      }}>
      {value}
    </Box>)
  }
  return (
    <InputBaseComponent readOnly={isReadonly} value={value} updater={updater} placeholder={placehoder ?? ""} />
  )

}