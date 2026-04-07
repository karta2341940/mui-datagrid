import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DateTime } from "luxon";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import RecordList from "../../index";
import type { FilesTypeArray, HeaderType, RecordListBodyType, RecordListRef } from "../../type";

// ── Theme ──────────────────────────────────────────────────────────────────────

const darkTheme = createTheme({ palette: { mode: "dark" } });

// ── 欄位定義 ───────────────────────────────────────────────────────────────────

const COLUMNS = [
  {
    field: "name",
    headerName: "姓名",
    colWidth: 20,
    dataType: "Text",
    editable: true,
    sortable: true,
    searchable: true,
    menu: { showFilter: true },
    viewOption: { TextOption: { placeholder: "請輸入姓名" } },
  },
  {
    field: "age",
    headerName: "年齡",
    colWidth: 15,
    dataType: "Number",
    editable: true,
    sortable: true,
    viewOption: { NumberOption: { range: [0, 120] as [number, number], step: 1 } },
  },
  {
    field: "status",
    headerName: "狀態",
    colWidth: 15,
    dataType: "Select",
    editable: true,
    viewOption: {
      ListOption: [
        { name: "在職", value: "active" },
        { name: "離職", value: "inactive" },
        { name: "留職停薪", value: "leave" },
      ],
    },
  },
  {
    field: "department",
    headerName: "部門",
    colWidth: 15,
    dataType: "Select",
    editable: true,
    viewOption: {
      ListOption: [
        { name: "工程部", value: "engineering" },
        { name: "設計部", value: "design" },
        { name: "行銷部", value: "marketing" },
      ],
    },
  },
  {
    // AutoComplete：依 department 分組，從同部門的 title 欄位提供建議
    field: "title",
    headerName: "職稱",
    colWidth: 20,
    dataType: "AutoComplete",
    editable: true,
    viewOption: {
      AutoCompleteOption: {
        placeholder: "請輸入職稱",
        bindFieldName: "department",
        targetFieldName: "title",
      },
    },
  },
  {
    field: "joinDate",
    headerName: "到職日",
    colWidth: 20,
    dataType: "Date",
    editable: true,
    sortable: true,
    menu: { showFilter: true },
    viewOption: {
      DateOption: {
        format: "yyyy/MM/dd",
        views: ["yyyy", "MM", "dd"] as ("yyyy" | "MM" | "dd")[],
        outputFormat: "ISO" as const,
        minDate: () => DateTime.fromISO("2000-01-01"),
        maxDate: () => DateTime.now(),
      },
    },
  },
  {
    field: "note",
    headerName: "備註",
    colWidth: 30,
    dataType: "Text",
    editable: true,
    viewOption: { TextOption: { placeholder: "備註..." } },
  },
  {
    field: "attachments",
    headerName: "附件",
    colWidth: 30,
    dataType: "Files",
    editable: true,
    viewOption: {
      FileOption: {
        // demo 用：直接回傳路徑，實際使用時替換成真實 CDN/API URL
        resolveFileUrl: (path: string) => path,
      },
    },
  },
] as const satisfies readonly HeaderType[];

type Row = RecordListBodyType<typeof COLUMNS>;

// ── 初始資料 ───────────────────────────────────────────────────────────────────

const INITIAL_ROWS: Row[] = [
  {
    UUID: "uuid-001",
    digest: "",
    name: "王小明",
    age: 32,
    status: "active",
    department: "engineering",
    title: "資深工程師",
    joinDate: "2020-03-15T00:00:00.000Z",
    note: "後端負責人",
    attachments: [] as FilesTypeArray,
  },
  {
    UUID: "uuid-002",
    digest: "",
    name: "李美華",
    age: 28,
    status: "active",
    department: "engineering",
    title: "前端工程師",
    joinDate: "2022-07-01T00:00:00.000Z",
    note: "",
    attachments: [] as FilesTypeArray,
  },
  {
    UUID: "uuid-003",
    digest: "",
    name: "張建國",
    age: 45,
    status: "leave",
    department: "design",
    title: "設計總監",
    joinDate: "2015-11-20T00:00:00.000Z",
    note: "育嬰假中",
    attachments: [] as FilesTypeArray,
  },
  {
    UUID: "uuid-004",
    digest: "",
    name: "陳雅婷",
    age: 35,
    status: "inactive",
    department: "marketing",
    title: "行銷經理",
    joinDate: "2018-05-10T00:00:00.000Z",
    note: "已離職",
    attachments: [] as FilesTypeArray,
  },
  {
    UUID: "uuid-005",
    digest: "",
    name: "林宗翰",
    age: 24,
    status: "active",
    department: "engineering",
    title: "工程師",
    joinDate: "2024-01-08T00:00:00.000Z",
    note: "新人",
    attachments: [] as FilesTypeArray,
  },
  {
    UUID: "uuid-006",
    digest: "",
    name: "吳佳穎",
    age: 30,
    status: "active",
    department: "design",
    title: "UI 設計師",
    joinDate: "2021-03-22T00:00:00.000Z",
    note: "",
    attachments: [] as FilesTypeArray,
  },
];

// ── App ────────────────────────────────────────────────────────────────────────

function App() {
  const [rows] = useState<Row[]>(INITIAL_ROWS);
  const [deleteMode, deleteModeSet] = useState(false);
  const [readonly, readonlySet] = useState(false);
  const ref = useRef<RecordListRef<typeof COLUMNS>>(null);

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterLuxon}>
        <div style={{ padding: "24px" }}>
          <h2 style={{ marginBottom: "16px" }}>MUI DataGrid Demo</h2>

          <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
            <button
              onClick={() => deleteModeSet((v) => !v)}
              style={{ padding: "6px 16px", cursor: "pointer" }}
            >
              {deleteMode ? "關閉刪除模式" : "開啟刪除模式"}
            </button>
            <button
              onClick={() => readonlySet((v) => !v)}
              style={{ padding: "6px 16px", cursor: "pointer" }}
            >
              {readonly ? "切換為可編輯" : "切換為唯讀"}
            </button>
            <button
              onClick={() => {
                const table = ref.current?.getTable();
                console.log("目前資料：", table);
                alert(JSON.stringify(table, null, 2));
              }}
              style={{ padding: "6px 16px", cursor: "pointer" }}
            >
              取得目前資料
            </button>
            <button
              onClick={() => {
                const history = ref.current?.getHistory();
                console.log("操作紀錄：", history);
                alert(JSON.stringify(history, null, 2));
              }}
              style={{ padding: "6px 16px", cursor: "pointer" }}
            >
              查看操作紀錄
            </button>
          </div>

          <RecordList
            ref={ref}
            columns={COLUMNS}
            rows={rows}
            alertFn={(msg, variant) => {
              console.log(`[${variant}] ${msg}`);
            }}
            readonly={readonly}
            deleteMode={deleteMode}
          />
        </div>
      </LocalizationProvider>
    </ThemeProvider>
  );
}

// ── Mount ──────────────────────────────────────────────────────────────────────

createRoot(document.getElementById("root")!).render(<App />);
