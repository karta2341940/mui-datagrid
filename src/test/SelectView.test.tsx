import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode } from 'react'
import { StoreContext } from '../context/storeContext'
import { TableLayout } from '../context/tableLayoutContext'
import SelectView from '../views/selectView'
import type { ListViewOption } from '../type'

// ── Mock Store ─────────────────────────────────────────────────────────────────

function makeMockStore(overrides?: { updateRow?: ReturnType<typeof vi.fn> }) {
  return {
    updateRow: overrides?.updateRow ?? vi.fn().mockResolvedValue(undefined),
  } as any
}

const mockHash = vi.fn().mockResolvedValue('fake-hash')

// ── Context Wrapper ────────────────────────────────────────────────────────────

function Wrapper({
  children,
  readonly = false,
  TableStore = makeMockStore(),
}: {
  children: ReactNode
  readonly?: boolean
  TableStore?: any
}) {
  return (
    <StoreContext.Provider value={{ TableStore, hash: mockHash }}>
      <TableLayout.Provider
        value={{
          totalWidth: 800,
          HeaderArray: [] as any,
          alertFn: vi.fn(),
          deleteMode: false,
          readonly,
        }}
      >
        {children}
      </TableLayout.Provider>
    </StoreContext.Provider>
  )
}

const TEST_ID = 'status--row-uuid-789'

const OPTIONS: ListViewOption = [
  { name: '待處理', value: 'pending' },
  { name: '進行中', value: 'in_progress' },
  { name: '已完成', value: 'done' },
]

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('SelectView', () => {
  describe('Render 行為', () => {
    it('value=undefined 時不 render', () => {
      render(
        <Wrapper>
          <SelectView id={TEST_ID} value={undefined} options={OPTIONS} />
        </Wrapper>
      )
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    })

    it('value 不在 options 清單內時不 render', () => {
      render(
        <Wrapper>
          <SelectView id={TEST_ID} value="unknown_value" options={OPTIONS} />
        </Wrapper>
      )
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    })

    it('正確顯示目前選中的選項名稱', () => {
      render(
        <Wrapper>
          <SelectView id={TEST_ID} value="pending" options={OPTIONS} editable={true} />
        </Wrapper>
      )
      expect(screen.getByText('待處理')).toBeInTheDocument()
    })

    it('顯示所有 options（需展開 select）', async () => {
      const user = userEvent.setup()

      render(
        <Wrapper readonly={false}>
          <SelectView id={TEST_ID} value="pending" options={OPTIONS} editable={true} />
        </Wrapper>
      )

      await user.click(screen.getByRole('combobox'))

      expect(screen.getByRole('option', { name: '待處理' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: '進行中' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: '已完成' })).toBeInTheDocument()
    })
  })

  describe('選擇行為', () => {
    it('選擇新選項後呼叫 updateRow，帶入正確參數', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <SelectView id="status--uuid-abc" value="pending" options={OPTIONS} editable={true} />
        </Wrapper>
      )

      await user.click(screen.getByRole('combobox'))
      await user.click(screen.getByRole('option', { name: '已完成' }))

      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'status', 'done')
    })

    it('選擇同一選項時 MUI Select 不觸發 onChange，updateRow 不應被呼叫', async () => {
      // MUI Select 的設計：選同一值不觸發 onChange，屬預期行為
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <SelectView id="status--uuid-abc" value="pending" options={OPTIONS} editable={true} />
        </Wrapper>
      )

      await user.click(screen.getByRole('combobox'))
      await user.click(screen.getByRole('option', { name: '待處理' }))

      expect(updateRow).not.toHaveBeenCalled()
    })
  })

  describe('Readonly 行為', () => {
    it('readonly=true 時 select 為唯讀（不可互動）', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper readonly={true} TableStore={makeMockStore({ updateRow })}>
          <SelectView id={TEST_ID} value="pending" options={OPTIONS} editable={true} />
        </Wrapper>
      )

      // readOnly 的 Select 點擊後 options 不應出現
      await user.click(screen.getByRole('combobox'))
      expect(screen.queryByRole('option')).not.toBeInTheDocument()
      expect(updateRow).not.toHaveBeenCalled()
    })
  })

  describe('Number 型別 value', () => {
    const NUMBER_OPTIONS: ListViewOption = [
      { name: '低', value: 1 },
      { name: '中', value: 2 },
      { name: '高', value: 3 },
    ]

    it('數字型 value 正確顯示對應名稱', () => {
      render(
        <Wrapper>
          <SelectView id={TEST_ID} value={2} options={NUMBER_OPTIONS} editable={true} />
        </Wrapper>
      )
      expect(screen.getByText('中')).toBeInTheDocument()
    })

    it('選擇後 updateRow 傳入 number 型別', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <SelectView id="priority--uuid-abc" value={1} options={NUMBER_OPTIONS} editable={true} />
        </Wrapper>
      )

      await user.click(screen.getByRole('combobox'))
      await user.click(screen.getByRole('option', { name: '高' }))

      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'priority', 3)
    })
  })
})
