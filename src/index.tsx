import { Box, Grid, type BoxProps } from '@mui/material'
import { forwardRef, useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type JSX, type ReactNode } from 'react'
import { Virtuoso, type Components } from 'react-virtuoso'
import { TableStore } from './externalStore/tableStore'
import PinnedProvider from './provider/PinnedProvider'
import StoreProvider from './provider/storeProvider'
import TableLayoutProvider from './provider/TableLayoutProvider'
import type { alertFnType, FieldNameType, HeaderType, Listener, RecordListBodyType, RecordListRef, uploadFnType } from './type'
import VirtualListHeader from './virtualHeader'
import VirtualRowGirdBox from './virtualRowGen'

export default forwardRef(VirtualRecordListInner) as <
  const H extends readonly HeaderType[]
>(
  _unused_props: {
    columns: H
    rows: RecordListBodyType<H>[],
    alertFn: alertFnType | null,
    readonly?: boolean,
    deleteMode: boolean,
    indexes?: FieldNameType<H>[],
  } & React.RefAttributes<RecordListRef<H>>
) => JSX.Element

function VirtualRecordListInner<const H extends readonly HeaderType[]>({ columns, rows, readonly = false, deleteMode, alertFn }: {
  columns: H,
  alertFn: alertFnType,
  deleteMode: boolean,
  readonly?: boolean,
  rows: RecordListBodyType<H>[],
}, ref: React.Ref<RecordListRef<H>>) {

  const totalWidth = columns.reduce((sum, item) => sum + item.colWidth, 0)
  const tableStore = useMemo(() => new TableStore(rows, columns), [])
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    tableStore.updateTable(rows)
  }, [rows])

  const getSnapshot = useCallback(() => tableStore.getRows(), [tableStore]);
  const subscribe = useCallback((listener: Listener) => tableStore.subscribe(listener), [tableStore])
  const innerTable = useSyncExternalStore(
    subscribe,
    getSnapshot
  )

  const titleRowsNumber = 1

  const DataGridRef = useRef<null | HTMLElement>(null)
  const contentRenderCallback = useCallback((index: number) => {
    if (index > 0) {
      const uuid = innerTable[index - 1]!
      return <VirtualRowGirdBox className={deleteMode ? 'delete' : ''} key={uuid} UUID={uuid} />
    }
    // TODO: 檢查TableStore為什麼會跑很多次render
    return <VirtualListHeader key={'fixed-header-key'} />
  }, [innerTable])

  return (
    <TableLayoutProvider readonly={readonly} totalWidth={totalWidth} columns={columns} alertFn={alertFn} deleteMode={deleteMode}>
      <StoreProvider tableStore={tableStore} ref={ref}>

        <FixSizeFrame ref={DataGridRef}>
          <PinnedProvider>
            <Virtuoso<string>
              topItemCount={titleRowsNumber}
              style={{
                height: '100%',
              }}
              totalCount={innerTable.length === 0 ? titleRowsNumber : innerTable.length + titleRowsNumber}
              components={{
                Item: VirtuosoItem,
                Scroller: VirtuosoScroller,
                TopItemList: VirtuosoTopItem
              }}
              itemContent={contentRenderCallback}
              increaseViewportBy={800}
            />
          </PinnedProvider>
        </FixSizeFrame>

      </StoreProvider>
    </TableLayoutProvider>
  )
}

const VirtuosoScroller: NonNullable<Components<string>['Scroller']> = forwardRef((({ style, ...props }, ref) => {
  return <Box
    component={'div'}
    className='scroller'
    style={{
      ...style,
    }}
    ref={ref}
    {...props} />
}))

const VirtuosoItem: NonNullable<Components<string>['Item']> = ({ children, ...props }) => {

  return (
    <Grid
      {...props}
      component={'div'}
      onDoubleClick={() => {

      }}
      className="item">
      {children}
    </Grid>
  )
};


const VirtuosoTopItem: NonNullable<Components<string>['TopItemList']> = ({ children, ...props }) => {
  const { style, ...otherProps } = props
  return (
    <Grid
      component={'div'}
      style={{
        ...style,
        zIndex: 10
      }}
      {...otherProps}
      className="top"
    >
      {children}
    </Grid>
  );
}


function FixSizeFrame({ children, ref }: { children: ReactNode } & BoxProps) {
  return (
    <Box
      ref={ref}
      sx={{
        width: '100%',
        height: '80vh',
        overflow: 'hidden',
        borderRadius: '5px',
        border: '0px solid rgba(255, 255, 255, 0.12)',
        "& .item:last-of-type": {
          ".row": {
            borderBottomWidth: '0px'
          },
        },
      }}> {children}</Box >)
}
