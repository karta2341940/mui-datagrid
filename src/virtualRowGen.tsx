import { Delete } from "@mui/icons-material";
import { Grid, type GridProps } from "@mui/material";
import { memo, useCallback, useSyncExternalStore } from "react";
import { usePinned, useStoreContext, usetableLayoutContext } from "./hooks/hooks.index";
import type { FieldNameType, HeaderType, Listener } from "./type";
import VirtualColumnGridBox from "./virtualColumnGridBox";

export default memo(function VirtualRowGirdBox({ UUID, stickable = false, ...props }: { stickable?: boolean, UUID: string } & GridProps) {
	const { totalWidth, HeaderArray, deleteMode } = usetableLayoutContext()
	const { pinned: [pinnedField] } = usePinned()
	const { sx, ...otherProps } = props
	const { TableStore } = useStoreContext()

	return (
		<Grid
			{...otherProps}
			columns={100}
			container
			className={`row ${deleteMode ? 'delete' : ''}`}
			sx={{
				width: `${totalWidth * 10}px`,
				backgroundColor: 'rgba(255, 255, 255, 0.08)',
				border: `0px solid rgba(255, 255, 255, 0.08)`,
				borderBottomWidth: '1px',
				position: stickable ? 'sticky' : 'relative',
				transition: 'background-color 120ms ease',
				"&:hover": {
					backgroundColor: 'rgba(255, 255, 255, 0.15)',
				},
				"&.delete": {
					"&:hover .delete-block": {
						opacity: 1
					}
				},
				...sx
			}}
		>
			{
				deleteMode == false
					? <></>
					: (<Grid
						onClick={() => {
							TableStore.deleteRow(UUID)
						}}
						component={'div'}
						className={"delete-block"}
						sx={{
							transition: "opacity 300ms ease",
							alignItems: 'center',
							backgroundColor: 'rgba(255, 0, 0, 0.6)',
							cursor: 'pointer',
							display: 'flex',
							height: '100%',
							justifyContent: 'center',
							position: 'absolute',
							top: 0,
							opacity: 0,
							width: `${totalWidth * 10}px`,
							zIndex: 10,
						}}>
						<Delete />
					</Grid>)
			}
			{
				HeaderArray.map((header, index) => (
					/**
					 * [優化] 將每個 Cell 抽為獨立的 RowCell 元件，各自訂閱 columnData 變更。
					 * 原本整個 Row 訂閱 → 任一格更新時 Row 重新 reconcile 所有欄位。
					 * 現在改為 Cell 級別訂閱 → 只有真正變動的 Cell 重新渲染。
					 */
					<RowCell
						key={header.field}
						UUID={UUID}
						header={header}
						totalWidth={totalWidth}
						pinnedField={pinnedField}
						isLast={index === HeaderArray.length - 1}
					/>
				))
			}
		</Grid>
	)
}, (pre, next) => pre.UUID == next.UUID)

/**
 * 單一格 Cell 元件，各自訂閱 columnData 的變更。
 * 當 emitColumnDataChange 觸發時，useSyncExternalStore 會比較 snapshot 值，
 * 只有此 Cell 的欄位值真正改變時才會重新渲染。
 */
const RowCell = memo(function RowCell({ UUID, header, totalWidth, pinnedField, isLast }: {
	UUID: string,
	header: HeaderType,
	totalWidth: number,
	pinnedField: string,
	isLast: boolean,
}) {
	const { TableStore } = useStoreContext()
	const {
		field,
		headerName: _headerName,
		stickable: _stickable,
		sortable: _sortable,
		includeDigest: _includeDigest,
		searchable: _searchable,
		menu: _menu,
		...cellProps
	} = header

	const subscribe = useCallback((listener: Listener) => TableStore.subscribeColumnData(listener), [TableStore])
	const getSnapshot = useCallback(
		// 不使用 ?? null，保留 undefined 作為「Row 不存在」的判斷依據
		() => TableStore.getRowData(UUID)?.[field as FieldNameType<readonly HeaderType[]>],
		[TableStore, UUID, field]
	)
	const value = useSyncExternalStore(subscribe, getSnapshot)

	// 對應原本 VirtualRowGirdBox 的 if (!rowData) return (<></>) 守衛：
	// Row 不存在時（undefined），不渲染此 Cell，避免 Select 收到 "" 觸發 "out of option list" 錯誤
	if (value === undefined) return null

	return (
		<VirtualColumnGridBox
			id={`${field}--${UUID}`}
			totalWidth={totalWidth}
			className={`columnGridBox-${field} ${pinnedField == field ? "sticky" : ""}`}
			{...cellProps}
			sx={{
				border: `0px solid rgba(255, 255, 255, 0.12)`,
				borderRightWidth: !isLast ? '1px' : "0px",
				"&.sticky": {
					backdropFilter: "blur(20px)",
					position: "sticky",
					left: 0,
					zIndex: 5,
				},
			}}
			value={value}
		/>
	)
})
