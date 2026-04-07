import { Box, ClickAwayListener, Grid } from "@mui/material";
import type { DateViewOption, ViewProps } from "../type";

import { MobileDatePicker } from "@mui/x-date-pickers";
import { useMemo, useState } from "react";
import useStoreContext from "../hooks/useStoreContext";
import { GetDateTime } from "../utils";
import { usetableLayoutContext } from "../hooks/hooks.index";

export default function DateView({
	align = "center",
	options,
	id,
	editable,
	value
}: { options: DateViewOption } & ViewProps) {
	if (value == undefined) return (<></>)
	const [isInputMode, isInputModeSet] = useState(false)
	const date = GetDateTime(value)
	const { TableStore } = useStoreContext()
	if (id == undefined) throw new Error("id is undefined")
	const [fieldName, UUID] = id.split('--')
	if (fieldName == undefined || UUID == undefined) throw new Error("fieldName or UUID is undefined(views/textView)")
	const { readonly } = usetableLayoutContext()
	const isReadonly = useMemo(() => !editable || readonly, [editable, readonly])


	if (isReadonly) {
		return (<>
			<Box
				justifyContent={'center'}
				alignContent={'center'}
				textAlign={'center'}
				width={'100%'}
			>{date.toFormat('yyyy/MM/dd')}</Box>
		</>)
	}
	return (
		<>
			{
				isInputMode
					? <ClickAwayListener onClickAway={() => { isInputModeSet(false) }}>
						<MobileDatePicker
							sx={{ margin: 'auto' }}
							value={date}
							format={options.format}
							minDate={options.minDate(date)}
							maxDate={options.maxDate(date)}

							onChange={async (e) => {
								if (e == undefined) return

								const isoString = e.startOf('day').toISO()!

								await TableStore.updateRow(UUID, fieldName, isoString)
								if (options.syncUpdate == undefined) return
								for (const item of options.syncUpdate) {
									const handler = item['handler']
									const syncFieldName = item['fieldName']
									const result = handler(e)
									await TableStore.updateRow(UUID, syncFieldName, result)
								}

							}}
						/>
					</ClickAwayListener>
					: <Grid
						container
						sx={{
							width: '100%',
							alignContent: align,
						}}
						component={'div'}

						onClick={() => { isInputModeSet(true) }}
					>
						<Grid size={'grow'}></Grid>

						{/* 顯示日期用的Grid */}
						<Grid size={'auto'}>
							{date.toFormat(options.format)}
						</Grid>

						{/* 前後置中用的Grid */}
						<Grid size={'grow'}></Grid>
					</Grid >
			}
		</>
	)
}
