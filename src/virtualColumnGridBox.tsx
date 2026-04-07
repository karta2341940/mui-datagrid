import { Grid, type GridProps } from "@mui/material";
import { memo } from "react";
import type { ColumnsGridBoxProps, FilesTypeArray } from "./type";
import AutoCompleteView from "./views/autoCompleteView";
import DateView from "./views/dateView";
import FileView from "./views/fileView/FileView";
import NumberView from "./views/numberView";
import SelectView from "./views/selectView";
import TextView from "./views/textView";


export default memo(ColumnGridBox, (prev, next) =>
	prev.value === next.value &&
	prev.className === next.className &&
	prev.children === next.children &&
	prev.viewOption === next.viewOption
)

function ColumnGridBox({
	align = "center",
	dataType = "Text",
	editable = false,
	value,
	children,
	id,
	viewOption = {},
	...props
}: ColumnsGridBoxProps & GridProps) {
	const [fieldName] = id!.split('--')

	switch (dataType) {
		case "AutoComplete":
			{
				if (!viewOption?.AutoCompleteOption) {
					throw new Error(`You need to give a viewOption of AutoCompleteOption.${fieldName}`)
				}

				const AutoCompleteViewProps = {
					editable,
					align,
					id,
					option: viewOption.AutoCompleteOption,

				}

				return (
					<ContainerGrid {...props}>
						<AutoCompleteView {...AutoCompleteViewProps} value={value as string} />
					</ContainerGrid>
				)
			}

		case "Date": {

			if (!viewOption?.DateOption) throw new Error(`You need to give a viewOption of DateOption.${fieldName}`)
			const dateViewProps = {
				editable,
				align,
				options: viewOption.DateOption
			}


			return (
				<ContainerGrid {...props} >
					<DateView id={id} {...dateViewProps} value={value} />
				</ContainerGrid>
			)
		}
		case "Select":
			{
				if (!viewOption?.ListOption) throw new Error(`You need to give a viewOption of ListOption.${fieldName}`)
				const ListViewProps = {
					editable,
					align,
					options: viewOption.ListOption
				}

				return (
					<ContainerGrid {...props}>
						<SelectView id={id} {...ListViewProps} value={value} />
					</ContainerGrid>
				)
			}

		case 'Files': {
			if (!viewOption?.FileOption) throw new Error(`You need to give a viewOption of FileOption.${fieldName}`)
			return (
				<ContainerGrid {...props}>
					<FileView id={id} value={value as FilesTypeArray} editable={editable} resolveFileUrl={viewOption.FileOption.resolveFileUrl} />
				</ContainerGrid>
			)
		}
		case "Number": {
			if (!viewOption?.NumberOption) throw new Error(`You need to give a viewOption of NumberOption. ${fieldName}`)

			const NumberViewProps = {
				editable,
				...viewOption.NumberOption
			}
			return (
				<ContainerGrid {...props}>
					<NumberView id={id} value={value} {...NumberViewProps} />
				</ContainerGrid>
			)
		}
		case "Text": {
			return (
				<ContainerGrid {...props}>
					<TextView id={id} editable={editable} align={align} placehoder={viewOption?.TextOption?.placeholder} value={value as string} />
				</ContainerGrid>
			)
		}

		case "Header": {
			return (
				<ContainerGrid
					{...props}
					sx={{
						padding: '10px 0px',
						":hover": {
							".record-list-header-menu": {
								opacity: 1,
							}
						}
					}
					} >
					{children}
				</ ContainerGrid>
			)
		}


	}

}

function ContainerGrid({
	children,
	...props
}: ColumnsGridBoxProps & GridProps) {


	const {
		colWidth,
		totalWidth,
		...otherProps } = props
	if (colWidth == 0) return (<></>)
	return (
		<Grid
			container
			size={(colWidth / totalWidth) * 100}
			{...otherProps}
		>
			{children}
		</Grid>
	)
}

