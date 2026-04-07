import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import type { dataType, FieldNameType, HeaderType } from "../type";
import type { useStateConstructure } from "../type";
import DateDialogView from "./date.dialog.view";
import { forwardRef, useCallback, useRef, type Ref } from "react";

export type ViewRef = {
  filterExecution: () => void
}

export default function FilterDialogBase({ fieldName, dialogOpenState, dataType }: { fieldName: FieldNameType<HeaderType[]>, dialogOpenState: useStateConstructure<boolean>, dataType: dataType }) {

  const [dialogOpen, dialogOpenSet] = dialogOpenState

  const closeHandler = useCallback(() => {
    dialogOpenSet(false)
  }, [dialogOpenSet])
  const executionRef = useRef<ViewRef>(null)

  return (
    <Dialog
      fullWidth
      maxWidth={'sm'}
      open={dialogOpen}
      onClose={() => { dialogOpenSet(false) }}
    >
      <DialogTitle>
        篩選
      </DialogTitle>
      <DialogContent>
        <ForwardDialogChooser fieldName={fieldName} ref={executionRef} dataType={dataType} />
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => {
            executionRef.current?.filterExecution()
            closeHandler()
          }}>
          篩選
        </Button>
        <Button onClick={() => { closeHandler() }}>取消</Button>
      </DialogActions>
    </Dialog>
  )
}

const ForwardDialogChooser = forwardRef(DialogChooser)


function DialogChooser({ fieldName, dataType }: { fieldName: FieldNameType<HeaderType[]>, dataType: dataType }, ref: Ref<ViewRef>) {

  switch (dataType) {
    case "Text":
    case "AutoComplete": {
      return (
        <>
          <>This function is not implement(Text)</>
        </>
      )
    }
    case "Select": {
      return (
        <>
          <>This function is not implement(Select)</>
        </>
      )
    }

    case "Files": {
      return (
        <>This function is not implement(Files)</>
      )
    }
    case "Number": {
      return (
        <>
          <>This function is not implement(Number)</>
        </>
      )
    }
    case "Date": {
      return (
        <>
          <DateDialogView fieldName={fieldName} ref={ref} />
        </>
      )
    }
  }
}