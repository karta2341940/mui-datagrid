import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode } from 'react'
import { StoreContext } from '../context/storeContext'
import { TableLayout } from '../context/tableLayoutContext'
import NumberView from '../views/numberView'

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

const TEST_ID = 'count--row-uuid-456'

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('NumberView', () => {
  describe('Render 行為', () => {
    it('value=undefined 時不 render', () => {
      render(
        <Wrapper>
          <NumberView id={TEST_ID} value={undefined as any} range={[0, 10]} step={1} />
        </Wrapper>
      )
      expect(document.body.querySelector('input')).not.toBeInTheDocument()
    })

    it('顯示初始數值', () => {
      render(
        <Wrapper>
          <NumberView id={TEST_ID} value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )
      expect(screen.getByDisplayValue('5')).toBeInTheDocument()
    })

    it('editable=true 時顯示 + / - 按鈕', () => {
      render(
        <Wrapper>
          <NumberView id={TEST_ID} value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )
      expect(screen.getByTestId('AddIcon')).toBeInTheDocument()
      expect(screen.getByTestId('RemoveIcon')).toBeInTheDocument()
    })

    it('editable=false 時不顯示 + / - 按鈕', () => {
      render(
        <Wrapper>
          <NumberView id={TEST_ID} value={5} range={[0, 10]} step={1} editable={false} />
        </Wrapper>
      )
      expect(screen.queryByTestId('AddIcon')).not.toBeInTheDocument()
      expect(screen.queryByTestId('RemoveIcon')).not.toBeInTheDocument()
    })
  })

  describe('鍵盤輸入', () => {
    it('輸入合法數字後 blur 呼叫 updateRow', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id="count--uuid-abc" value={3} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('3')
      await user.clear(input)
      await user.type(input, '7')
      // updateRow 在 onChange 時就會呼叫
      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'count', 7)
    })

    it('輸入超出上限時自動截斷到上限', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id="count--uuid-abc" value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('5')
      await user.clear(input)
      await user.type(input, '99')

      // 超出上限 10，應截斷為 10
      expect(updateRow).toHaveBeenLastCalledWith('uuid-abc', 'count', 10)
    })

    it('輸入非數字字元時不改變值', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id={TEST_ID} value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('5')
      await user.type(input, 'abc')

      expect(updateRow).not.toHaveBeenCalled()
    })

    it('ArrowUp 鍵增加 step 值', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id="count--uuid-abc" value={3} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('3')
      await user.click(input)
      await user.keyboard('{ArrowUp}')

      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'count', 4)
    })

    it('ArrowDown 鍵減少 step 值', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id="count--uuid-abc" value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('5')
      await user.click(input)
      await user.keyboard('{ArrowDown}')

      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'count', 4)
    })
  })

  describe('邊界條件', () => {
    it('值已在上限時按 + 不呼叫 updateRow', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id={TEST_ID} value={10} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('10')
      await user.click(input)
      await user.keyboard('{ArrowUp}')

      expect(updateRow).not.toHaveBeenCalled()
    })

    it('值已在下限時按 - 不呼叫 updateRow', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <NumberView id={TEST_ID} value={0} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('0')
      await user.click(input)
      await user.keyboard('{ArrowDown}')

      expect(updateRow).not.toHaveBeenCalled()
    })

    it('blur 後數值回復為 prop value（放棄未確認輸入）', async () => {
      const user = userEvent.setup()

      render(
        <Wrapper>
          <NumberView id={TEST_ID} value={5} range={[0, 10]} step={1} editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('5')
      await user.clear(input)
      await user.type(input, '3')
      await user.tab()

      // onBlur 後 displayNum 回到 prop value=5
      expect(screen.getByDisplayValue('5')).toBeInTheDocument()
    })
  })
})
