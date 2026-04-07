import { Box, MenuItem, Select } from "@mui/material";
import useStoreContext from "../hooks/useStoreContext";
import type { ListViewOption, ViewProps } from "../type";
import { usetableLayoutContext } from "../hooks/hooks.index";
import { useMemo } from "react";


export default function SelectView({
  align = "center",
  editable = false,
  options,
  value,
  id,
}: { options: ListViewOption } & ViewProps) {
  if (value == undefined) return (<></>)
  const optionList = options.map(v => v.value)
  if (optionList.find(v => v == value) === undefined) return (<></>)
  const { TableStore } = useStoreContext()
  if (id == undefined) throw new Error("id is undefined")
  const [fieldName, UUID] = id.split('--')
  if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
  const { readonly } = usetableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])


  return (
    <Box
      component={'div'}
      sx={{
        width: '100%',
        textAlign: align,
        alignContent: align,
        whiteSpace: 'pre-wrap',
        padding: '10px 5px',
      }}
    >

      <Select
        readOnly={isReadonly}
        // disabled={isReadonly}
        value={value ?? ""}
        sx={{
          width: '100%',
          "::before": {
            borderBottom: '1px solid rgba(255, 255, 255, 0)'
          },

        }}
        onChange={async (e) => {
          await TableStore.updateRow(UUID, fieldName, (e.target.value as number))
        }}
        variant={'standard'}

      >
        {options.map((v) => (
          <MenuItem
            key={v.value}
            value={v.value}
          >{v.name}</MenuItem>
        ))}
      </Select>


    </Box >
  )
}
