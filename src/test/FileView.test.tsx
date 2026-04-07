import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode } from 'react'
import { StoreContext } from '../context/storeContext'
import { TableLayout } from '../context/tableLayoutContext'
import FileView from '../views/fileView/FileView'
import type { FilesTypeArray } from '../type'

// ── Mock TableStore ────────────────────────────────────────────────────────────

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

// ── Test Data ──────────────────────────────────────────────────────────────────

const TEST_ID = 'attachments--row-uuid-123'

const mockResolveFileUrl = (path: string) => `https://example.com/${path}`

const sampleFiles: FilesTypeArray = [
  {
    fileName: 'report.pdf',
    fileURL: 'files/report.pdf',
    fileUUID: 'file-uuid-1',
    fileState: 'remote',
  },
  {
    fileName: 'photo.png',
    fileURL: 'files/photo.png',
    fileUUID: 'file-uuid-2',
    fileState: 'remote',
  },
]

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('FileView', () => {
  describe('空附件狀態 (value = [])', () => {
    it('editable=true 顯示「點擊新增附件」', () => {
      render(
        <Wrapper readonly={false}>
          <FileView
            editable
            id={TEST_ID}
            value={[]}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )
      expect(screen.getByText('點擊新增附件')).toBeInTheDocument()
    })

    it('readonly 顯示「無附件」', () => {
      render(
        <Wrapper readonly={true}>
          <FileView
            editable
            id={TEST_ID}
            value={[]}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )
      expect(screen.getByText('無附件')).toBeInTheDocument()
    })
  })

  describe('有附件時', () => {
    it('顯示每個檔案的 Chip', () => {
      render(
        <Wrapper>
          <FileView
            editable
            id={TEST_ID}
            value={sampleFiles}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )
      expect(screen.getByText('report.pdf')).toBeInTheDocument()
      expect(screen.getByText('photo.png')).toBeInTheDocument()
    })

    it('readonly 時不顯示刪除按鈕', () => {
      render(
        <Wrapper readonly={true}>
          <FileView
            editable
            id={TEST_ID}
            value={sampleFiles}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )
      // MUI Chip 的刪除按鈕 aria-label 為 "Cancel" 或包含 svg role="button"
      expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
    })
  })

  describe('Dialog 行為', () => {
    it('點擊「點擊新增附件」後 Dialog 出現', async () => {
      const user = userEvent.setup()

      render(
        <Wrapper readonly={false}>
          <FileView
            editable
            id={TEST_ID}
            value={[]}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )

      await user.click(screen.getByText('點擊新增附件'))
      expect(screen.getByRole('heading', { name: '新增附件' })).toBeInTheDocument()
    })

    it('點擊「取消」後 Dialog 關閉', async () => {
      const user = userEvent.setup()

      render(
        <Wrapper readonly={false}>
          <FileView
            editable
            id={TEST_ID}
            value={[]}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )

      await user.click(screen.getByText('點擊新增附件'))
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: '取消' }))
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
    })
  })

  describe('邊界條件', () => {
    it('value=undefined 時 render 空白不 crash', () => {
      render(
        <Wrapper>
          <FileView
            editable
            id={TEST_ID}
            value={undefined}
            resolveFileUrl={mockResolveFileUrl}
          />
        </Wrapper>
      )
      // 不 throw，不顯示附件區塊
      expect(screen.queryByText('點擊新增附件')).not.toBeInTheDocument()
      expect(screen.queryByText('無附件')).not.toBeInTheDocument()
    })
  })
})
