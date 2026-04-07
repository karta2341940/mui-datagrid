import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode } from 'react'
import { StoreContext } from '../context/storeContext'
import { TableLayout } from '../context/tableLayoutContext'
import TextView from '../views/textView'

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

const TEST_ID = 'name--row-uuid-123'

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('TextView', () => {
  describe('Render 行為', () => {
    it('value=undefined 時不 render', () => {
      render(
        <Wrapper>
          <TextView id={TEST_ID} value={undefined as any} />
        </Wrapper>
      )
      expect(document.body.querySelector('input')).not.toBeInTheDocument()
    })

    it('editable=false 顯示純文字', () => {
      render(
        <Wrapper>
          <TextView id={TEST_ID} value="Hello World" editable={false} />
        </Wrapper>
      )
      expect(screen.getByText('Hello World')).toBeInTheDocument()
      expect(document.body.querySelector('input')).not.toBeInTheDocument()
    })

    it('readonly=true 顯示純文字而非 input', () => {
      render(
        <Wrapper readonly={true}>
          <TextView id={TEST_ID} value="ReadOnly Text" editable={true} />
        </Wrapper>
      )
      expect(screen.getByText('ReadOnly Text')).toBeInTheDocument()
      expect(document.body.querySelector('textarea')).not.toBeInTheDocument()
    })

    it('editable=true 且非 readonly 時顯示 input', () => {
      render(
        <Wrapper readonly={false}>
          <TextView id={TEST_ID} value="Editable Text" editable={true} />
        </Wrapper>
      )
      expect(screen.getByDisplayValue('Editable Text')).toBeInTheDocument()
    })
  })

  describe('編輯行為', () => {
    it('blur 後呼叫 updateRow，帶入正確的 UUID 和 fieldName', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <TextView id="name--uuid-abc" value="原始文字" editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('原始文字')
      await user.clear(input)
      await user.type(input, '新文字')
      await user.tab() // trigger blur

      expect(updateRow).toHaveBeenCalledWith('uuid-abc', 'name', '新文字')
    })

    it('修改後 blur 前不呼叫 updateRow', async () => {
      const updateRow = vi.fn().mockResolvedValue(undefined)
      const user = userEvent.setup()

      render(
        <Wrapper TableStore={makeMockStore({ updateRow })}>
          <TextView id={TEST_ID} value="Original" editable={true} />
        </Wrapper>
      )

      const input = screen.getByDisplayValue('Original')
      await user.clear(input)
      await user.type(input, 'Changed')

      expect(updateRow).not.toHaveBeenCalled()
    })
  })

  describe('Placeholder', () => {
    it('空值時顯示 placeholder', () => {
      render(
        <Wrapper readonly={false}>
          <TextView id={TEST_ID} value="" editable={true} placehoder="請輸入文字" />
        </Wrapper>
      )
      expect(screen.getByPlaceholderText('請輸入文字')).toBeInTheDocument()
    })
  })
})
