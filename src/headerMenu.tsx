import { MoreVert } from "@mui/icons-material";
import { Grid, IconButton, Menu, MenuItem, type MenuItemProps } from "@mui/material";
import { useState, type ReactNode } from "react";
import { usePinned, usetableLayoutContext } from "./hooks/hooks.index";
import type { dataType, HeaderMenuItemNames, ListMenuShowItemProps } from "./type";
import FilterDialogBase from "./filterDialog/filter.base.dialog";
import type { dispatch, useStateConstructure } from "./type";

export default function RecordListHeaderMenu(
	{
		fieldName,
		fieldDataType,
		ShowItems
	}: {
		fieldName: string
		fieldDataType: dataType
		ShowItems: ListMenuShowItemProps
	}) {
	const [active, activeSet] = useState(false)

	const [anchorElement, anchorElementSet] = useState<null | HTMLElement>(null);

	const closeHandler = () => {
		anchorElementSet(null)
		activeSet(false)
	}

	const [dialogOpenState, dialogOpenStateSet] = useState(false)

	return (
		<Grid size={'auto'}>
			<IconButton
				className={`record-list-header-menu`}
				focusRipple
				size={'small'}
				onClick={(e) => {
					e.stopPropagation()
					anchorElementSet(e.currentTarget)
					activeSet(true)
				}}
				sx={{
					opacity: active ? 1 : {
						transition: "opacity 200ms ease",
						md: 0, sm: 1
					},

				}}
			>
				<MoreVert fontSize={'small'} />
			</IconButton>

			<Menu
				anchorEl={anchorElement}
				open={Boolean(anchorElement)}
				onClose={() => closeHandler()}
				anchorOrigin={{
					vertical: 'bottom',
					horizontal: 'center',
				}}
				transformOrigin={{
					vertical: 'top',
					horizontal: 'right',
				}}
				sx={{ userSelect: 'none' }}
			>
				<MenuList dialogOpenState={[dialogOpenState, dialogOpenStateSet]} fieldName={fieldName} ShowItems={ShowItems} closeHandler={closeHandler} dataType={fieldDataType} />
			</Menu>
			<FilterDialogBase fieldName={fieldName} dialogOpenState={[dialogOpenState, dialogOpenStateSet]} dataType={fieldDataType} />
		</Grid >
	)
}

function MenuList({ ...baseProps }: { dialogOpenState: useStateConstructure<boolean>, closeHandler: () => void, fieldName: string, ShowItems: ListMenuShowItemProps, dataType: dataType }) {

	const { ShowItems, fieldName, closeHandler, dialogOpenState } = baseProps
	const [_unused_dialogOpenState, dialogOpenStateSet] = dialogOpenState
	const rtnArr = []
	const itemNameArr: HeaderMenuItemNames[] = ['showPin', 'showFilter']
	for (const key of itemNameArr) {
		if (!ShowItems[key]) {
			continue
		}
		switch (key) {
			case "showPin":
				rtnArr.push(<PinComponent key={key} fieldName={fieldName} ShowItems={ShowItems} closeHandler={closeHandler} />)
				continue
			case "showFilter":
				rtnArr.push(<Filter key={key} dialogOpenSet={dialogOpenStateSet} closeHandler={closeHandler} />)
				continue
		}
	}
	return rtnArr.map(v => v)
}

function Item({ onClick, children, closeHandler, ...props }: { closeHandler: () => void, children: ReactNode } & MenuItemProps) {
	return (
		<MenuItem sx={{ minWidth: '10em' }}
			onClick={(e) => {
				onClick?.(e);
				closeHandler()
			}} {...props}>
			{children}
		</MenuItem>
	)

}
function PinComponent({ fieldName, closeHandler }: { closeHandler: () => void, fieldName: string, ShowItems?: ListMenuShowItemProps }) {

	const { pinned: [pinnedField, pinnedFieldSet] } = usePinned()
	if (fieldName == pinnedField)
		return (
			<Item
				closeHandler={closeHandler}
				onClick={() => {
					pinnedFieldSet("");
				}}>解除釘選</Item>
		)
	return (
		<Item closeHandler={closeHandler} onClick={() => { pinnedFieldSet(fieldName) }}>釘選</Item>
	)
}

function Filter({ dialogOpenSet, closeHandler }: { closeHandler: () => void, dialogOpenSet: dispatch<boolean> }) {

	return (<>
		<Item
			onClick={() => { dialogOpenSet(true) }}
			closeHandler={closeHandler}>
			篩選
		</Item>

	</>)

}