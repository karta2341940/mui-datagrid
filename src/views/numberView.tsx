import { Add, Remove } from "@mui/icons-material";
import { Box, Grid, IconButton, InputBase } from "@mui/material";
import React, { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { NumberViewOption, ViewProps } from "../type";
import useStoreContext from "../hooks/useStoreContext";
import { usetableLayoutContext } from "../hooks/hooks.index";

export default function NumberView({
  align = "center",
  editable = false,
  range = [0, 24],
  step = 0.5,
  id,
  value
}: ViewProps & NumberViewOption) {
  if (value == undefined) return (<></>)
  const [displayNum, displayNumSet] = useState(`${value ?? 0}`)
  const { TableStore } = useStoreContext()
  if (id == undefined) throw new Error("id is undefined")
  const [fieldName, UUID] = id.split('--')
  if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
  const { readonly } = usetableLayoutContext()
  const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])
  useEffect(() => {
    displayNumSet(() => {

      return `${value}`
    })
  }, [value])


  const updaterOnChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const raw = e.target.value.replace(",", ".")
    const formatValue = 100
    const upper = range[1] * formatValue
    const lower = range[0] * formatValue
    let setValue = ""
    const NUM_INPUT_REGEX = /^-?\d*(\.\d*)?$/
    const PARSEABLE_REGEX = /^-?\d+(\.\d+)?$/
    if (!NUM_INPUT_REGEX.test(raw)) return

    setValue = raw

    let num = Number(raw) * formatValue
    if (PARSEABLE_REGEX.test(raw)) {
      // if (num >= upper) num = num % 10 == 0 ? num / 10 : upper
      if (num >= upper) num = upper
      if (num <= lower) num = lower
      num = parseInt(String(num))
      num = num / formatValue
      setValue = `${num}`
    }
    setValue = isNaN(parseFloat(setValue)) ? '0' : setValue
    displayNumSet(setValue)
    const insertNum = parseFloat(setValue ?? 0)
    return await TableStore.updateRow(UUID, fieldName, insertNum)

  }, [TableStore, fieldName, UUID, range])

  const updater = useCallback(async (type: "increase" | "decrease") => {

    const upper = range[1];
    const lower = range[0];
    const direction = type == 'increase' ? 1 : -1
    const directionStep = step * direction
    const prevValue = parseFloat(displayNum)
    const nextValue = prevValue + directionStep
    if (type == 'increase' && nextValue > upper) return
    if (type == 'decrease' && nextValue < lower) return
    displayNumSet(() => {
      if (isNaN(nextValue)) {
        return '0'
      }
      return String(nextValue)
    });
    await TableStore.updateRow(UUID, fieldName, nextValue)

  }, [displayNum, TableStore, UUID, fieldName, range, step]);



  const iconBtnHandler = useCallback(({ type, edge = 0 }: { edge?: number, type: "increase" | "decrease" }) => {
    if (!editable) return (<></>);

    if (type === 'increase')
      return (
        <BtnGrid>
          <IconButton
            onClick={() => {
              if (Number(value) >= edge) return; // 修正邏輯：大於等於邊界就不加
              updater(type);
            }}
          >
            <Add />
          </IconButton>
        </BtnGrid>
      );
    else
      return (
        <BtnGrid>
          <IconButton
            onClick={() => {
              if (Number(value) <= edge) return; // 修正邏輯：小於等於邊界就不減
              updater(type);
            }}
          >
            <Remove fontSize={"small"} />
          </IconButton>
        </BtnGrid>
      );
  }, [editable, value, updater]);


  return (

    <Box
      component={'div'}
      sx={{
        width: '100%',
        textAlign: align,
        alignContent: align,
        whiteSpace: 'pre-wrap',
        padding: '10px 5px',
        "&:hover": {
          ".btnGrid": {
            opacity: isReadonly ? 0 : 1,
          }
        }
      }}
    >
      <Grid container width={'100%'}>

        {iconBtnHandler({ type: "increase", edge: range[1] })}
        <Grid size={'grow'} alignContent={'center'} >

          <InputBase
            sx={{
              "& input[type=number]::-webkit-outer-spin-button": {
                "WebkitAppearance": "none",
                margin: 0,
              },
              "& input[type=number]::-webkit-inner-spin-button": {
                "WebkitAppearance": "none",
                margin: 0,
              },
              "& input[type=number]": {
                "MozAppearance": "textfield",
              },
            }}
            tabIndex={1}
            inputMode="numeric"
            onKeyDown={(e) => {
              if (e.code === "ArrowUp") {
                e.preventDefault()
                updater("increase")
                return
              }

              if (e.code === "ArrowDown") {
                e.preventDefault()
                updater("decrease")
                return
              }
              if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
                return
              }

              // 數字鍵
              if (e.key >= "0" && e.key <= "9") {
                return
              }

              // 小數點（主鍵盤 + 數字鍵盤）
              if (e.key === "." || e.key === ",") {
                return
              }

              // 控制鍵（必要）
              if (
                e.key === "Backspace" ||
                e.key === "Delete" ||
                e.key === "Tab" ||
                e.key === "Home" ||
                e.key === "End"
              ) {
                return
              }

              // 其他全部擋掉
              e.preventDefault()
            }}
            onBlur={() => {
              displayNumSet(() => {

                return String(value)
              })
            }}
            onChange={(e) => {
              updaterOnChange(e)
            }}
            slotProps={{
              input: { style: { "textAlign": "center" } }
            }}
            readOnly={isReadonly}
            value={displayNum}
          />


        </Grid>
        {iconBtnHandler({ type: "decrease", edge: range[0] })}

      </Grid>
    </Box >
  )
}


function BtnGrid({ children }: { children: ReactNode }) {
  return (
    <Grid size={'auto'} component={'div'} className={'btnGrid'} sx={{ opacity: 0, transition: 'opacity 200ms ease-in', }}>
      {children}
    </Grid>
  )
}