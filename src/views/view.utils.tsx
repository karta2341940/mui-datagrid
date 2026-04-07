import { InputBase, type InputBaseProps } from "@mui/material"
import { useEffect, useState } from "react"


function InputBaseComponent({ value, updater, ...props }: { value: string, updater: (_unused_param: string) => void } & InputBaseProps) {
  if (value == undefined) return (<></>)
  const { readOnly } = props
  const [ctx, ctxSet] = useState(value)
  useEffect(() => {
    if (readOnly == true) {
      ctxSet(value)
    }
  }, [value])
  
  return (
    <InputBase
      sx={{
        padding: "5px 10px",
        overflow: 'auto',
      }}
      value={ctx ?? ""}
      onChange={(e) => { ctxSet(e.target.value) }}
      onBlur={() => { updater(ctx) }}
      fullWidth
      multiline
      maxRows={10}
      {...props}
    />
  )
}


export default InputBaseComponent