import { Grid } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers";
import { DateTime } from "luxon";
import { forwardRef, useImperativeHandle, useState, type Ref } from "react";
import type { ViewRef } from "./filter.base.dialog";
import useStoreContext from "../hooks/useStoreContext";
import type { FieldNameType, HeaderType } from "../type";
import { GetDateTime } from "../utils";

const dateDialog = forwardRef(({ fieldName }: { fieldName: FieldNameType<HeaderType[]> }, ref: Ref<ViewRef>) => {
  useImperativeHandle(ref, () => ({
    filterExecution: searchDateRangeData
  }))
  const { TableStore } = useStoreContext()
  const minDate = GetDateTime(TableStore.getMinData(fieldName)[fieldName])
  const maxDate = GetDateTime(TableStore.getMaxData(fieldName)[fieldName])
  const [startDate, startDateSet] = useState(minDate)
  const [endDate, endDateSet] = useState(maxDate)

  function searchDateRangeData() {
    TableStore.getRangeDataSingleField(fieldName, endDate.startOf('day').toISO()!, startDate.startOf('day').toISO()!)
  }

  return (
    <Grid container justifyContent={'space-between'} alignContent={'center'} height={'100px'}>
      <DatePicker label={'起始日期'}
        minDate={minDate}
        maxDate={endDate}
        value={startDate}
        onChange={(e) => {
          startDateSet(e as DateTime<boolean>)
        }}
      />
      <DatePicker label={'結束日期'}
        minDate={startDate}
        maxDate={maxDate}
        value={endDate}
        onChange={(e) => {
          endDateSet(e as DateTime<boolean>)
        }}
      />
    </Grid>
  )
})

export default dateDialog