import { ChangeHistory, Check, Close, KeyboardArrowDown, Search } from "@mui/icons-material";
import { Divider, Grid, IconButton, InputBase, MenuItem, Select, TextField, type GridProps } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers";
import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { TableStore } from "./externalStore/tableStore";
import RecordListHeaderMenu from "./headerMenu";
import { usePinned, useStoreContext, usetableLayoutContext } from "./hooks/hooks.index";
import type { HeaderType, Listener, ListMenuShowItemProps } from "./type";
import { GetDateTime } from "./utils";
import VirtualColumnGridBox from "./virtualColumnGridBox";



export default memo(VirtualListHeader)
function VirtualListHeader({ ...props }: & GridProps) {

  const { totalWidth, HeaderArray } = usetableLayoutContext()
  const { pinned: [pinnedField] } = usePinned()
  const { sx, ...otherProps } = props
  const [isExpand, isExpandSet] = useState(false)
  const { TableStore } = useStoreContext()
  const subscribeCondition = useCallback((listener: Listener) => TableStore.subscribeCondition(listener), [TableStore])
  const getSnapshotCondition = useCallback(() => TableStore.getCondition, [TableStore])
  const condition = useSyncExternalStore(subscribeCondition, getSnapshotCondition)

  return (
    <Grid
      columns={100}
      container
      className={'header'}
      sx={{
        width: `${totalWidth * 10}px`,
        backgroundColor: 'rgba(255, 255, 255, 0.18)',
        border: `0px solid rgba(255, 255, 255, 0.12)`,
        borderBottomWidth: '1px',
        position: 'sticky',
        "&.header": {
          backgroundColor: 'rgb(75, 75, 75)',
          zIndex: 10,
          top: 0,
        },
        "& .stickyColumnLeft": {
          position: 'sticky',
          zIndex: 15,
          left: 0,
          backgroundColor: 'rgb(75, 75, 75)',
        },
        ...sx
      }}
      {...otherProps}
    >

      {/* 標頭名稱列 */}
      <Grid
        container
        size={100}>
        {
          HeaderArray.map((value, index) => (
            <HeaderNameRow key={index} pinnedField={pinnedField} totalWidth={totalWidth} TableStore={TableStore} index={index} value={value} />
          ))
        }
      </Grid>
      {/* 條件查詢列 */}
      <Grid
        container
        size={100}
        sx={{
          overflow: isExpand ? 'initial' : 'hidden',
          transition: 'height 100ms ease',
          height: isExpand ? '10em' : '0px',
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
        }}
      >
        <FilterBar condition={condition} pinnedField={pinnedField} HeaderArray={HeaderArray} totalWidth={totalWidth} />
      </Grid>
      {/* 條件查詢收合列 */}
      <Grid
        container
        component={'div'}
        size={100}
        onClick={() => { isExpandSet(prev => !prev) }}
        sx={{
          userSelect: 'none',
          padding: '0px 0px 0px 0px',
          cursor: 'pointer',
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
        }}
      >
        <KeyboardArrowDown
          className={`${isExpand ? "active" : ""}`}
          sx={{
            position: 'sticky',
            left: '50%',
            transform: 'rotate(0deg)',
            transition: 'transform 100ms ease',
            "&.active": {
              transform: 'rotate(-180deg)',
            }
          }} />
      </Grid>

    </Grid>
  )

}

const HeaderNameRow = memo(HeaderNameRowInner)
function HeaderNameRowInner<const H extends readonly HeaderType[]>({ TableStore, pinnedField, totalWidth, value, index }: {
  TableStore: TableStore<H>,
  pinnedField: string, totalWidth: number, value: HeaderType, index: number,
}) {
  const subscribeSort = useCallback((listener: Listener) => TableStore.subscribeSort(listener), [TableStore])
  const getSnapshotSort = useCallback(() => TableStore.getSort, [TableStore])
  const sortConf = useSyncExternalStore(subscribeSort, getSnapshotSort)
  const { headerName, colWidth, menu, sortable, field, dataType } = value
  const showPin = menu?.showPin ?? false
  const showFilter = menu?.showFilter ?? false
  const ListMenuShowItem: ListMenuShowItemProps = { showPin, showFilter }
  const menuBtnShow = showPin || showFilter
  const { direction: sortDirection, field: sortField } = sortConf
  return (
    <VirtualColumnGridBox
      id={`${field}--columnGridBoxHeader`}
      key={index}
      dataType={'Header'}
      colWidth={colWidth} totalWidth={totalWidth}
      className={`${field}--columnGridBoxHeader ${pinnedField == field ? "stickyColumnLeft" : ""}`}
      sx={{
        zIndex: 10,
      }}
    >
      <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px', }}>
        <Grid
          size={'grow'}
          sx={{
            alignContent: 'center',
            textAlign: menuBtnShow ? 'left' : 'center',
            justifyItems: 'space-around',
            "&:hover": {
              ".hidden.sortIcon": {
                opacity: 1,
              }
            },
            ".sortIcon": {
              fontSize: '0.7em',
              marginLeft: '5px',
              transition: 'transform 200ms ease,opacity 200ms ease',
              "&.desc": {
                transform: 'rotate(180deg)'
              },
              "&.hidden": {
                opacity: 0,
              }
            },

          }}
          onClick={() => {
            if (sortable && TableStore.dataTypeValidation(dataType)) {
              let direction = sortDirection
              if (sortField == field) {
                direction = sortDirection == 'asc' ? "desc" : "asc"
              }
              TableStore.setSort = { field, direction }
            }
          }}>
          {headerName}
          {
            sortable && TableStore.dataTypeValidation(dataType)
              ? sortField !== field ? < ChangeHistory className={`hidden sortIcon ${sortDirection == 'asc' ? 'asc' : 'desc'}`} /> : <ChangeHistory className={`sortIcon ${sortDirection == 'asc' ? 'asc' : 'desc'}`} />
              : <></>
          }
        </Grid>
        <Grid size={'auto'} >
          {
            menuBtnShow
              ? <RecordListHeaderMenu fieldDataType={dataType ?? "Text"} ShowItems={ListMenuShowItem} fieldName={field} />
              : <></>
          }
        </Grid>
      </Grid>
      <Grid size={'auto'}>
        <HeaderDivider index={index} />
      </Grid>
    </VirtualColumnGridBox>
  )
}

const FilterBar = memo(({ condition, pinnedField, HeaderArray, totalWidth }: {
  condition: {
    upper: Record<string, number | string>;
    lower: Record<string, number | string>;
    multi: Record<string, number[] | string[]>
  },
  pinnedField: string, HeaderArray: readonly HeaderType[], totalWidth: number
}) => {
  const { TableStore } = useStoreContext()
  return HeaderArray.map((value, index) => {
    const { colWidth, field, headerName, dataType, viewOption, searchable } = value
    const selectCheckSet = new Set<string | number>(condition['multi'][field])

    // [修正] 原本在 .map() 內呼叫 useState 違反 React Hooks 規則（hooks 不能在迴圈中呼叫）
    // 且該 state 完全未使用，直接移除

    if (searchable == false) {
      return (
        <VirtualColumnGridBox
          key={index}
          id={`${field}--columnGridBoxHeader`}
          dataType={'Header'}
          colWidth={colWidth}
          totalWidth={totalWidth}
          className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
          sx={{ zIndex: 10, }}>
          <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}></Grid>
          <Grid size={'auto'}><HeaderDivider index={index} /></Grid>
        </VirtualColumnGridBox>
      )
    }

    switch (dataType) {
      case "Date": {
        return (
          <VirtualColumnGridBox
            key={index}
            dataType={'Header'}
            colWidth={colWidth}
            totalWidth={totalWidth}
            id={`${field}--columnGridBoxHeader`}
            className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
            sx={{
              zIndex: 10,
            }}
          >
            <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}>
              <DatePicker
                value={GetDateTime(condition['lower'][field])}
                format="MM/dd"
                views={['year', 'month', 'day']}
                label={'起始日期'}
                onChange={(e) => {
                  const isoStr = e!.toISO()!
                  if (e != undefined) TableStore.setCondition(field, 'lower', isoStr)
                }}
                minDate={GetDateTime(TableStore.getLimitCondition['lower'][field])}
                maxDate={GetDateTime(condition['upper'][field])}
              />
              <DatePicker
                value={GetDateTime(condition['upper'][field])}
                format="MM/dd"
                label={'結束日期'}
                views={['year', 'month', 'day']}
                onChange={(e) => {
                  const isoStr = e!.toISO()!
                  if (e != undefined) TableStore.setCondition(field, 'upper', isoStr)
                }}
                minDate={GetDateTime(condition['lower'][field])}
                maxDate={GetDateTime(TableStore.getLimitCondition['upper'][field])}
              />
            </Grid>
            <Grid size={'auto'}>
              <HeaderDivider index={index} />
            </Grid>
          </VirtualColumnGridBox>
        )
      }
      case "Number": {

        return (
          <VirtualColumnGridBox
            key={index}
            dataType={'Header'}
            colWidth={colWidth}
            totalWidth={totalWidth}
            id={`${field}--columnGridBoxHeader`}
            className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
            sx={{
              zIndex: 10,
            }}
          >
            <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}>

              <TextField
                type="number"
                value={TableStore.getLimitCondition.lower[field] ?? ""}
                label={`起始${headerName}`}
                onChange={(e) => { TableStore.setCondition(field, "lower", Number(e.target.value)) }}
              />
              <TextField
                type="number"
                value={TableStore.getLimitCondition.upper[field] ?? ""}
                label={`結束${headerName}`}
                onChange={(e) => { TableStore.setCondition(field, "upper", Number(e.target.value)) }}
              />

            </Grid>
            <Grid size={'auto'}>
              <HeaderDivider index={index} />
            </Grid>
          </VirtualColumnGridBox>
        )
      }
      case "Select": {
        if (viewOption?.ListOption == undefined) throw new Error("ListOption is undefined (virtualHeader)")
        return (
          <VirtualColumnGridBox
            key={index}
            id={`${field}--columnGridBoxHeader`}
            dataType={'Header'}
            colWidth={colWidth}
            totalWidth={totalWidth}
            className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
            sx={{
              zIndex: 10,
            }}
          >
            <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}>
              <Select
                multiple
                MenuProps={{ "sx": { maxHeight: '300px' } }}
                type="search"
                value={
                  condition['multi'][field] ?? []
                }
                renderValue={(selected) => {
                  if (selected.length == 0 || selected.length == viewOption.ListOption?.length)
                    return "全選"
                  return `已選${selected.length}項`
                }}
                displayEmpty={true}
                sx={{
                  width: '100%',
                  "::before": {
                    borderBottom: '1px solid rgba(255, 255, 255, 0)'
                  },

                }}
                onChange={(e) => {
                  TableStore.setCondition(field, 'multi', e.target.value as number[] | string[])
                }}
                variant={'standard'}

              >
                {viewOption.ListOption.map((v) => (
                  <MenuItem
                    key={v.value}
                    value={v.value}
                  >
                    <Grid container columns={12} justifyContent={"space-between"}>
                      <Grid size={'grow'}>
                        {v.name}
                      </Grid>
                      {
                        selectCheckSet.has(v.value)
                          ? <Grid size={'auto'}>
                            <Check fontSize={'small'} />
                          </Grid>
                          : <></>
                      }
                    </Grid>
                  </MenuItem>
                ))}
              </Select>
            </Grid>
            <Grid size={'auto'}>
              <HeaderDivider index={index} />
            </Grid>
          </VirtualColumnGridBox >
        )
      }
      case "Files": {
        return (
          <VirtualColumnGridBox
            key={index}
            id={`${field}--columnGridBoxHeader`}
            dataType={'Header'}
            colWidth={colWidth}
            totalWidth={totalWidth}

            className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
            sx={{
              zIndex: 10,
            }}
          >
            <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}>
              {/* TODO :實作檔案搜尋 */}
            </Grid>
            <Grid size={'auto'}>
              <HeaderDivider index={index} />
            </Grid>
          </VirtualColumnGridBox >
        )
      }
      default:
        return (<DefaultView key={index} TableStore={TableStore} value={value} totalWidth={totalWidth} pinnedField={pinnedField} index={index} />)
    }
  })
})

function DefaultView({ TableStore, value, totalWidth, pinnedField, index }: { TableStore: TableStore<readonly HeaderType[]>, value: HeaderType, totalWidth: number, pinnedField: string, index: number }) {
  const timeoutNumber = useRef<number>(0)
  const { colWidth, field, headerName } = value
  const subscribeQeuryString = useCallback((listener: Listener) => TableStore.subscribeQueryString(listener), [TableStore])
  const getSnapshotQeuryString = useCallback(() => TableStore.getQueryString, [TableStore])
  const queryStringState = useSyncExternalStore(subscribeQeuryString, getSnapshotQeuryString)
  const search = useCallback((queryString?: string) => {
    console.log("Search")
    if (queryString == undefined) {
      TableStore.searchString(field, queryStringState[field])

    }
    else {
      TableStore.searchString(field, queryString)
    }
  }, [TableStore])
  const [ctx, ctxSet] = useState(queryStringState[field])
  useEffect(() => {
    ctxSet(queryStringState[field])
    return () => {
      if (timeoutNumber.current) clearTimeout(timeoutNumber.current)
    }
  }, [queryStringState[field]])
  return (
    <VirtualColumnGridBox
      dataType={'Header'}
      colWidth={colWidth}
      totalWidth={totalWidth}
      id={`${field}--columnGridBoxHeader`}
      className={`columnGridBoxHeader-${field} ${pinnedField == field ? "stickyColumnLeft" : ""}`}
      sx={{
        zIndex: 10,
      }}
    >
      <Grid container direction={'row'} size={'grow'} sx={{ userSelect: 'none', padding: '0px 5px 0px 10px' }}>
        <Grid
          container
          sx={{
            borderBottom: "1px solid gray",
            height: 'fit-content',
            width: '100%',
            padding: '5px 0px '
          }}
        >
          <Grid size={'auto'} sx={{ marginRight: "10px", }}>
            {/* 搜尋Icon button */}
            <IconButton onClick={() => { search() }}>
              <Search />
            </IconButton>
          </Grid>
          {/* 搜尋列 */}
          <Grid
            size={"grow"}
          >
            <InputBase
              fullWidth
              value={ctx}
              placeholder={`${headerName}搜尋`}
              onKeyDownCapture={(e) => {
                if (e.key == 'Enter') {
                  search()
                }

              }}
              onChange={(e) => {
                const searchWord = e.target.value
                ctxSet(searchWord)
                if (timeoutNumber.current) clearTimeout(timeoutNumber.current)
                timeoutNumber.current = setTimeout(() => {
                  TableStore.setQueryString = { [field]: searchWord }
                  search(searchWord)
                }, 700)
              }}
            />
          </Grid>

          {
            queryStringState[field] != ""
              ?
              <Grid>
                <IconButton onClick={() => {
                  const searchWord = ""
                  ctxSet(searchWord)
                  if (timeoutNumber.current) clearTimeout(timeoutNumber.current)
                  timeoutNumber.current = setTimeout(() => {
                    TableStore.setQueryString = { [field]: searchWord }
                    search(searchWord)
                  }, 700)
                }}>
                  <Close />
                </IconButton>
              </Grid>
              :
              <>
              </>
          }
          <Grid size={'auto'}>
          </Grid>
        </Grid>
      </Grid>
      <Grid size={'auto'}>
        <HeaderDivider index={index} />
      </Grid>
    </VirtualColumnGridBox >
  )
}

/**
 * [修正] 原本 dividerGen 是呼叫 hook 的一般函式，
 * 改為正式的 React 元件，符合 React Hooks 規則
 */
function HeaderDivider({ index }: { index: number }) {
  const { HeaderArray } = usetableLayoutContext()
  if (index < HeaderArray.length - 1)
    return <Divider orientation={'vertical'} variant={'fullWidth'} />
  return null
}
