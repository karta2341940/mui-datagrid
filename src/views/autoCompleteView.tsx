import { Box, Grid, InputBase, List, MenuItem, Paper, Popper, useAutocomplete, type InputBaseComponentProps } from "@mui/material";
import { useCallback, useMemo, useState, type KeyboardEvent } from "react";
import useStoreContext from "../hooks/useStoreContext";
import useTableLayoutContext from "../hooks/useTableLayoutContext";
import type { AutoCompleteViewOption, ViewProps } from "../type";


export default function AutoCompleteView({
  align = "center",
  editable = false,
  id,
  value,
  option,
}: { option: AutoCompleteViewOption, value: string } & ViewProps) {

  if (value == undefined) return (<></>)

  const newValue = String(value).trim()
  if (id == undefined) throw new Error("id is undefined")
  const [fieldName, UUID] = id.split('--')
  if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
  const { TableStore } = useStoreContext()
  const [anchorEl, anchorElSet] = useState<HTMLInputElement | null>(null)
  const { readonly } = useTableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])
  const bindFieldName = option.bindFieldName
  const targetFieldName = option.targetFieldName
  const [list, listSet] = useState<string[]>(() => {
    const data = TableStore.getDataByValue(bindFieldName, TableStore.toBodyData([UUID])[0]![bindFieldName]!).map((v) => (v[targetFieldName] as string).trim())
    return Array.from(new Set(data))
  })

  if (isReadonly) {
    return (
      <Grid direction={'column'} container size={'grow'}>
        <Grid size={'auto'} sx={{ cursor: 'default' }}>
          <Box
            sx={{
              padding: "5px 10px",
              overflow: 'auto',
              textAlign: align,
              whiteSpace: 'pre-line',
              "&.MuiInputBase-root": { cursor: 'default' }
            }}
          >
            {newValue}
          </Box>
        </Grid>
      </Grid>
    )
  }


  const { getInputProps, getListboxProps, getOptionProps, groupedOptions, getRootProps, popupOpen,
  } = useAutocomplete({
    "freeSolo": true,
    "autoHighlight": true,
    "multiple": false,
    "defaultValue": newValue ?? "",
    "onInputChange": (_unused_event, newValue) => {
      if (typeof newValue === 'string') {
        updater(newValue.replace(/ {2,}|\t+/g, ' '))
      }
    },
    disabled: isReadonly,
    "value": newValue,
    "openOnFocus": true,
    "options": list,
  })

  const rootProps = getRootProps()

  // 把 ref 和 onKeyDown 從 inputProps 拆開：
  // ref      → 掛到隱藏的 <input>，避免「A textarea element was provided to useAutocomplete」警告
  // onKeyDown → 自行決定是否呼叫（方向鍵邏輯）
  const rawInputProps = getInputProps()
  const { ref: autocompleteRef, onKeyDown: autocompleteKeyDown, ...restInputProps } = rawInputProps

  const inputProps: InputBaseComponentProps = {
    ...restInputProps,
    onKeyDown: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (!popupOpen) {
          e.preventDefault()
          return
        }
      }
      (autocompleteKeyDown as React.KeyboardEventHandler<HTMLInputElement | HTMLTextAreaElement>)?.(e)
    }
  }

  const updater = useCallback(async (newValue: string) => {
    TableStore.updateRow(UUID, fieldName, newValue)
  }, [TableStore, fieldName, UUID])

  return (
    <>
      {/*
       * 隱藏的 InputBase（非 multiline → 渲染為 <input>）：
       * 讓 useAutocomplete 持有真正的 input 元素，避免 textarea warning。
       * onFocus 重導到可見 textarea，防止選項被選後 focus 停在隱藏元素。
       */}
      <InputBase
        inputRef={autocompleteRef as React.Ref<HTMLInputElement>}
        tabIndex={-1}
        aria-hidden="true"
        readOnly
        value={newValue}
        onChange={() => { }}
        onFocus={() => anchorEl?.focus()}
        sx={{
          position: "absolute",
          width: 0,
          height: 0,
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      <Grid direction={'column'} container size={'grow'} {...rootProps}>

        <Grid
          size={'grow'}
          component={'div'}
          onClick={() => {
            if (anchorEl != undefined) {
              anchorEl.focus()
              anchorEl.setSelectionRange(0, 0)
            }
          }}
          sx={{ cursor: isReadonly ? 'default' : 'text' }}
        />

        <Grid size={'auto'} sx={{ cursor: isReadonly ? 'default' : 'text' }}>
          <InputBase
            readOnly={isReadonly}
            placeholder={option.placeholder ?? ""}
            inputRef={(element) => { anchorElSet(element) }}
            inputProps={{ ...inputProps }}
            onClick={(e) => {
              listSet(() => {
                const data = TableStore.getDataByValue(bindFieldName, TableStore.toBodyData([UUID])[0]![bindFieldName]!).map((v) => (v[targetFieldName] as string).trim())
                return Array.from(new Set(data))
              })
              e.stopPropagation()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && popupOpen) {
                e.preventDefault()
              }
            }}
            sx={{
              padding: "5px 10px",
              overflow: 'auto',
              textAlign: align,
              "&.MuiInputBase-root": {
                cursor: isReadonly ? 'default' : 'text'
              }
            }}
            fullWidth
            multiline
            maxRows={10}
          />
        </Grid>

        <Grid
          size={'grow'}
          component={'div'}
          onClick={() => {
            if (anchorEl != undefined) {
              anchorEl.focus()
              anchorEl.setSelectionRange(newValue.length, newValue.length)
            }
          }}
          sx={{ cursor: isReadonly ? 'default' : 'text' }}
        />

        <Popper open={popupOpen} anchorEl={anchorEl} sx={{ width: '20em' }}>
          <Paper>
            <List
              {...getListboxProps()}
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                height: '10em',
                overflow: 'auto'
              }}
            >
              {groupedOptions.map((option, index) => {
                const { key, ...optionProps } = { ...getOptionProps({ option, index }) }
                return (
                  <MenuItem
                    {...optionProps}
                    key={key}
                    sx={{
                      textWrap: 'wrap',
                      backgroundColor: option == newValue ? 'rgba(255, 255, 255, 0.08)' : 'inherit'
                    }}
                  >
                    {option as string}
                  </MenuItem>
                )
              })}
            </List>
          </Paper>
        </Popper>

      </Grid>
    </>
  )

}
