/**
 * 檔案說明：
 * 這個檔案是useSyncExternalStore的規格定義
 * tableStore2 - 效能優化版本
 *
 * 主要優化項目：
 * 1. buildTree 比較器：由迭代整個 indexSet 改為只比較兩個欄位（fieldKey + UUID），
 *    大幅降低每次 BTree 插入/查詢時的比較成本。
 * 2. getMaxData / getMinData：從 O(n) 的 valuesArray() 改為 O(log n) 的 maxKey()/minKey()。
 * 3. searchString 排序修正：修正 Set 物件直接比較 (a > b) 改為 (a.size - b.size)。
 * 4. emitQueryStringChange：修正錯誤地向 sortListeners 發送通知，改為正確的 queryStringListener。
 * 5. getAllData：移除多餘的 map(v => v)。
 * 6. setQueryString：移除多餘的 if/else 分支。
 * 7. history getter：簡化可選鏈結。
 */
import { Charset, Document, type FieldName } from 'flexsearch';
import _BTree, { type default as BTreeClass } from "sorted-btree";
const BTree = (_BTree as any).default ?? _BTree;
import { v7 as uuid_v7 } from 'uuid';
import type { ColumnValueType, FieldNameType, FilesTypeArray, HeaderType, Listener, operatorType, RecordHistory, RecordListBodyType, sortDirectionType } from "../type";
import { GetDateTime, recordListCrypto, StringBuilder } from "../utils";
import { DateTime } from 'luxon';

type queryStringDictionaryType<H extends readonly HeaderType[]> = Record<FieldNameType<H>, StringBuilder>
type getRangeCondition<H extends readonly HeaderType[]> = Record<FieldNameType<H>, number | string>
type uniqueString = string
type TableDataFormat<H extends readonly HeaderType[]> = Record<FieldNameType<H>, ColumnValueType>
type BTreeType<H extends readonly HeaderType[]> = BTreeClass<Record<FieldNameType<H>, ColumnValueType>, uniqueString>
export class TableStore<const H extends readonly HeaderType[]> {
  private tempTableMap: Map<uniqueString, RecordListBodyType<H>> = new Map()
  private operationHistory: Map<uniqueString, RecordHistory<H>> = new Map()
  private dataHeader: H
  private crypto = new recordListCrypto()
  private cryptoWorker: Worker
  /**
   * 儲存各個QueryString的Select結果
   * 用以後續其他Field更新時直接進行交集以便快速取得結果
   */
  private queryStringResultMap: Map<FieldNameType<H>, Set<uniqueString>> = new Map()
  /**
   * 訂閱組件的清單
   */
  private sortListeners = new Set<Listener>();
  private listeners = new Set<Listener>();
  private conditionListener = new Set<Listener>();
  private columnDataListener = new Set<Listener>();
  private queryStringListener = new Set<Listener>()
  /**
   * 所有資料的UUID:data對。用來快速取得資料
   */
  private table: Map<string, RecordListBodyType<H>>;
  /**
   * 排序方向
   */
  public sortDirection: sortDirectionType = 'desc'
  /**
   * 被顯示的資料
   */
  private showData: uniqueString[] = []
  /**
   * 主導排序的fieldName
   */
  private sortFieldName: FieldNameType<H>
  /**
   * 用來取得一定範圍內的資料U的B+Tree
   */
  private dataBtree: Record<FieldNameType<H>, BTreeType<H>> = {} as Record<FieldNameType<H>, BTreeType<H>>
  /**
   * 用來確認是否有內容相同的資料
   */
  private digestSet: Set<string>
  /**
   * 暫存getRangeData的結果
   */
  private getRangeDataResultTemp = Array<uniqueString>()
  /**
   * 現有的UUID中的最大值
   */
  private UUIDv7Max = '00000000-0000-7000-8000-000000000000'
  /**
   * 現有的UUID中的最小值
   */
  private UUIDv7Min = 'ffffffff-ffff-7fff-bfff-ffffffffffff'
  /**
   * updateTable 的世代編號，用於中止被取代的非同步執行
   */
  private generation = 0
  /**
   * primeKey的集合
  */
  private indexSet = new Set<FieldNameType<H>>()
  private queryStringDictionary: queryStringDictionaryType<H> = {} as queryStringDictionaryType<H>
  private qsTemp = {} as Record<FieldNameType<H>, string>
  public get getQueryString() {
    let changed = false
      ; (Object.entries(this.queryStringDictionary) as [FieldNameType<H>, StringBuilder][]).forEach(([key, value]) => {
        const v = value.read()
        if (this.qsTemp[key] !== v) {
          this.qsTemp[key] = v
          changed = true
        }
      })
    if (changed) {
      this.qsTemp = { ...this.qsTemp }
    }
    return this.qsTemp
  }
  public set setQueryString(conf: Record<FieldNameType<H>, string>) {
    // [優化] 移除多餘的 if/else：直接建立再 write 即可
    (Object.entries(conf) as [FieldNameType<H>, string][]).forEach(([fieldName, queryString]) => {
      if (this.queryStringDictionary[fieldName] === undefined) {
        this.queryStringDictionary[fieldName] = new StringBuilder();
      }
      this.queryStringDictionary[fieldName].write(queryString);
    });
    this.emitQueryStringChange()
  }
  private limitCondition = {
    upper: {} as getRangeCondition<H>,
    lower: {} as getRangeCondition<H>,
  }
  public get getLimitCondition() {
    return this.limitCondition
  }
  private conditionSet = {
    upper: {} as getRangeCondition<H>,
    lower: {} as getRangeCondition<H>,
    multi: {} as Record<FieldNameType<H>, number[] | string[]>
  }
  public get getCondition() {
    return this.conditionSet
  }
  private sortConfig: { field: FieldNameType<H>, direction: sortDirectionType }
  public get getSort() {
    return this.sortConfig
  }
  public get history() {
    const returnData: { UUID: string, data: RecordListBodyType<H>, operateType: operatorType }[] = []
    const dateArray = new Map<FieldNameType<H>, "ISO" | "Date">()
    // [優化] 簡化巢狀可選鏈結
    this.dataHeader.forEach(({ field, viewOption, dataType }) => {
      if (dataType === 'Date') {
        const outputFormat: "ISO" | "Date" = viewOption?.DateOption?.outputFormat ?? 'ISO'
        dateArray.set(field, outputFormat)
      }
    })
    this.operationHistory.forEach((value, key) => {
      const { data, operateType } = value
      const record = { ...data } as any
      dateArray.forEach((format, fieldKey) => {
        const dt = GetDateTime(record[fieldKey])
        record[fieldKey] = format == 'Date' ? dt.startOf('day').toJSDate() : dt.startOf('day').toISO()
      })
      returnData.push({
        "UUID": key,
        "data": record as RecordListBodyType<H>,
        "operateType": operateType
      })
    })
    return returnData
  }
  public set setSort(conf: { field: FieldNameType<H>, direction: sortDirectionType }) {
    this.sortFieldName = conf.field
    this.sortDirection = conf.direction
    this.sortConfig = {
      field: conf.field,
      direction: conf.direction
    }
    this.emitSortChange()
    this.sortBy(conf)
  }
  /**
   * flexSearch(package)的index Set
  */
  private flexSearchIndex: Document<RecordListBodyType<H>>
  /**
   * 針對RecordList 做資料管理的Store
   * @param initalRows 初始化的行資料
   * @param headers 會根據header的dataType決定要不要針對該資料單獨建一個B+Tree
   */
  constructor(initalRows: RecordListBodyType<H>[], headers: H) {
    this.cryptoWorker = new Worker(new URL('../workers/getDigest.worker.ts', import.meta.url), {
      type: 'module'
    });
    this.table = new Map(initalRows.map(row => [row.UUID, row]))
    this.dataHeader = headers
    headers.forEach(v => {
      switch (v.dataType) {
        case "Select":
        case "Date":
        case "Number": {
          this.indexSet.add(v.field)
        }
      }
    })
    this.indexSet.add('UUID')
    for (const v of this.table.keys()) {
      if (this.UUIDv7Max < v) this.UUIDv7Max = v
      if (this.UUIDv7Min > v) this.UUIDv7Min = v
    }
    this.indexSet.forEach((value) => {
      this.dataBtree[value] = this.buildTree(initalRows, value)
    })
    this.digestSet = new Set(initalRows.map(row => row.digest))
    this.sortFieldName = Array.from(this.indexSet)[0]!
    this.getRangeData()
    this.initialConditionSet()
    this.flexSearchIndex = this.FlexSearchIndexBuild(headers)
    /**
     * 取得排序的第一順位
    */
    for (const v of headers) {
      const { sortable, dataType, field } = v
      if (sortable && this.dataTypeValidation(dataType)) {
        this.sortFieldName = field
        break
      }
    }
    this.sortConfig = {
      field: this.sortFieldName,
      direction: this.sortDirection
    }
  }
  // TODO : 新增一個Append讓row可以分批載入


  /**
     * 批次追加資料列
     * 採用非同步分片處理，避免阻塞主線程
     * @param data 待追加的資料陣列
     */
  public async appendRows(data: RecordListBodyType<H>[], gen?: number) {
    if (!data || data.length === 0) return;

    const chunkSize = 500;
    const total = data.length;

    // 1. 預處理 UUID 範圍
    for (const row of data) {
      if (this.UUIDv7Max < row.UUID) this.UUIDv7Max = row.UUID;
      if (this.UUIDv7Min > row.UUID) this.UUIDv7Min = row.UUID;
    }

    // 2. 分片處理
    for (let i = 0; i < total; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);

      for (const row of chunk) {
        this.table.set(row.UUID, row);
        this.digestSet.add(row.digest);

        this.indexSet.forEach((fieldName) => {
          this.dataBtree[fieldName].set(
            {
              [fieldName]: row[fieldName],
              UUID: row.UUID
            } as TableDataFormat<H>,
            row.UUID
          );
        });

        this.flexSearchIndex.add(this.toFlexSearchRow(row));
      }

      // 將控制權還給瀏覽器，讓 UI 能渲染
      if (i + chunkSize < total) {
        // [優化] 將 getRangeData 移至 await 之前同步執行，語意更清晰
        if (i % 3 === 0) {
          this.getRangeData(this.conditionSet.lower, this.conditionSet.upper);
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        // yield 後確認是否已被新的 updateTable 取代，若是則中止
        if (gen !== undefined && this.generation !== gen) return;
      }
    }

    // 3. 全部分片處理完後，重新同步狀態
    this.initialConditionSet();
    this.getRangeData(this.conditionSet.lower, this.conditionSet.upper);
  }

  /**
   * 替換Table的內容
   * @param initalRows
   */
  public async updateTable(initalRows: RecordListBodyType<H>[]) {
    const myGen = ++this.generation;

    this.UUIDv7Max = '00000000-0000-7000-8000-000000000000';
    this.UUIDv7Min = 'ffffffff-ffff-7fff-bfff-ffffffffffff';
    this.table = new Map();
    this.showData = [];
    this.digestSet = new Set();
    this.operationHistory = new Map();
    this.tempTableMap = new Map();

    this.indexSet.forEach((fieldName) => {
      this.dataBtree[fieldName] = this.buildTree([], fieldName);
    });

    this.flexSearchIndex = this.FlexSearchIndexBuild(this.dataHeader);

    await this.appendRows(initalRows, myGen);

    // appendRows 在 yield 後若偵測到被取代會提早 return，這裡再確認一次
    if (this.generation !== myGen) return;

    this.sortConfig = {
      field: this.sortFieldName,
      direction: this.sortDirection
    };
    this.initialConditionSet();
    this.getRangeData();
    this.emitChange()
  }
  /**
   * 驗證dataType是否是正確的
   * @param dataType
   * @returns
   */
  public dataTypeValidation(dataType?: string) {
    switch (dataType) {
      case "Number":
      case "Date":
      case "Select":
        return true
      default:
        return false
    }
  }
  /**
   * 初始化FlexSearch的index 庫
   * @param headerArray Table的column陣列
   * @returns
   */
  /**
   * 在將資料送入 FlexSearch 之前，確保所有被索引的 Text/AutoComplete 欄位值是字串，
   * 避免 FlexSearch 對 null/undefined/number 呼叫 .normalize() 時拋出 TypeError。
   */
  private toFlexSearchRow(row: RecordListBodyType<H>): RecordListBodyType<H> {
    const result = { ...row } as Record<string, unknown>
    for (const header of this.dataHeader) {
      if (header.dataType === 'Text' || header.dataType === 'AutoComplete') {
        const val = result[header.field]
        result[header.field] = val == null ? '' : String(val)
      }
    }
    return result as RecordListBodyType<H>
  }

  private FlexSearchIndexBuild(headerArray: H) {
    const stringIndex: FieldNameType<H>[] = headerArray.map(v => {
      switch (v.dataType) {
        case "AutoComplete":
        case "Text": {
          return v.field
        }
        default: {
          return undefined
        }
      }
    }).filter((item): item is FieldNameType<H> => !!item)

    const index = new Document<RecordListBodyType<H>>({
      document: {
        "id": "UUID",
        "index": stringIndex as FieldName<RecordListBodyType<H>>[],
        "store": true,
      },
      encoder: Charset.CJK,
      tokenize: 'full',
      context: true,
      cache: false,
      // @ts-ignore: FlexSearch type definition issue
      worker: false
    })
    return index
  }
  /**
   * 查詢資料中的所有字串
   * @param fieldName
   * @param queryString
   * @returns
   */
  public searchString(fieldName: FieldNameType<H>, queryString: string, silent = false) {
    if (queryString.trim() == "") {
      if (fieldName != "") this.queryStringResultMap.delete(fieldName)
      const resultSetArray: Array<Set<uniqueString>> = []
      this.queryStringResultMap.forEach((value) => {
        resultSetArray.push(value)
      })
      if (resultSetArray.length != 0) {
        // [修正] 原本 (a > b) 對 Set 物件無效，改為比較 .size
        // 由小到大排序，讓交集從最小集合開始以提升效能
        resultSetArray.sort((a, b) => a.size - b.size)
        const intersectioned = resultSetArray.reduce((prev, current) => {
          return prev.intersection(current)
        }).intersection(new Set(this.getRangeDataResultTemp))
        const finnalResult = this.getRangeDataResultTemp.filter(v => intersectioned.has(v))
        this.showData = Array.from(finnalResult)
        if (!silent) this.emitChange()
        return this.showData
      }
      this.showData = Array.from(this.getRangeDataResultTemp)
      if (!silent) this.emitChange()
      return this.showData
    }
    const strArr = queryString.split('||')
    const searchResult = strArr.map(queryString => {
      const search = queryString.trimStart().trimEnd()
      const sr = this.flexSearchIndex.search(search, {
        limit: 5000,
      })
      return sr.filter(v => v.field == fieldName).map(v => v.result)
    }).flat(3) as string[]
    const resultSet = new Set(Array.from(searchResult))

    this.queryStringResultMap.set(fieldName, resultSet)
    const queryStringIntersectionResultArray = this.queryStringResultMap.values().toArray()
      // [優化] 由小到大排序，讓交集從最小集合開始以提升效能
      .sort((a, b) => a.size - b.size)
      .reduce((prev, current) => {
        return prev.intersection(current)
      })

    const showDataSet = new Set(this.getRangeDataResultTemp)
    const intersectionResult = showDataSet.intersection(queryStringIntersectionResultArray)
    const finnalResult = this.getRangeDataResultTemp.filter(v => intersectionResult.has(v))
    this.showData = Array.from(finnalResult)
    if (!silent) this.emitChange()
    return Array.from(finnalResult)
  }
  /**
   * 設定查詢條件並自動查詢
   * @param fieldName
   * @param bandType
   * @param value
   */
  public setCondition(fieldName: FieldNameType<H>, bandType: "upper" | "lower" | "multi", value: number | string | ColumnValueType[]) {
    if (bandType === "multi") {
      const temp = { ...this.conditionSet }
      if (!Array.isArray(value)) {
        throw new Error("Select type condition must be an array")
      }
      temp['multi'][fieldName] = value as number[] | string[]
      this.conditionSet = temp
      const searchResult = new Set(this.searchString("", "", true))
      const getMultiResult = new Set(this.getMultiData(fieldName, Array.isArray(value) ? value : [value]));
      this.showData = Array.from(getMultiResult.intersection(searchResult))
      this.emitConditionChange();
      this.emitChange();
      return;
    }
    const temp = { ...this.conditionSet }
    temp[bandType][fieldName] = value as number | string
    this.conditionSet = temp
    this.getRangeData(temp.lower, temp.upper)
    this.searchString("", "")
    this.emitConditionChange()
  }
  /**
   * 初始化條件集(將上限設為最大，下線設為最小)
   */
  private initialConditionSet() {
    try {
      for (const key of this.indexSet) {
        const minData = this.getMinData(key)[key]
        const maxData = this.getMaxData(key)[key]
        if (typeof minData == 'string' && key != 'UUID') {
          this.conditionSet.lower[key] = GetDateTime(minData).toISO()!
          this.limitCondition.lower[key] = GetDateTime(minData).toISO()!
        }
        else if (typeof minData == 'number') {
          this.conditionSet.lower[key] = minData
          this.limitCondition.lower[key] = minData
        }
        if (typeof maxData == 'string' && key != 'UUID') {
          this.conditionSet.upper[key] = GetDateTime(maxData).toISO()!
          this.limitCondition.upper[key] = GetDateTime(maxData).toISO()!
        }
        else if (typeof maxData == 'number') {
          this.conditionSet.upper[key] = maxData
          this.limitCondition.upper[key] = maxData
        }
      }
    } catch {
      return
    }
  }
  /**
   * 取得單一欄位中值最大的row
   * [優化] 原本 valuesArray().reverse()[0] 是 O(n)，改用 maxKey() 為 O(log n)
   * @param fieldName
   * @returns
   */
  public getMaxData(fieldName: FieldNameType<H>) {
    const maxKey = this.dataBtree[fieldName].maxKey()
    if (maxKey == undefined) throw new Error(`getMaxData: "${String(fieldName)}" 欄位的 B-tree 為空`)
    const rtnUUID = this.dataBtree[fieldName].get(maxKey)!
    return this.table.get(rtnUUID)!
  }
  /**
   * 取得單一欄位中值最小的row
   * [優化] 原本 valuesArray()[0] 是 O(n)，改用 minKey() 為 O(log n)
   * @param fieldName
   * @returns
   */
  public getMinData(fieldName: FieldNameType<H>) {
    const minKey = this.dataBtree[fieldName].minKey()
    if (minKey == undefined) throw new Error(`getMinData: "${String(fieldName)}" 欄位的 B-tree 為空`)
    const rtnUUID = this.dataBtree[fieldName].get(minKey)!
    return this.table.get(rtnUUID)!
  }
  /**
   * 查詢UUID是否碰撞
   * @param UUID
   * @returns
   */
  private isUUIDCollision(UUID: uniqueString): boolean {
    return this.table.has(UUID)
  }
  /**
   * 查詢digest是否碰撞
   * @param digest
   * @returns
   */
  private isDigestCollision(digest: uniqueString): boolean {
    return this.digestSet.has(digest)
  }
  /**
   * Row content的Subscriber
   * @param listener
   * @returns
   */
  public subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  /**
   * Condition的subscriber
   * @param listener
   * @returns
   */
  public subscribeCondition(listener: Listener) {
    this.conditionListener.add(listener)
    return () => this.conditionListener.delete(listener)
  }
  public subscribeQueryString(listener: Listener) {
    this.queryStringListener.add(listener)
    return () => this.queryStringListener.delete(listener)
  }
  public subscribeColumnData(listener: Listener) {
    this.columnDataListener.add(listener)
    return () => this.columnDataListener.delete(listener)
  }
  public subscribeSort(listener: Listener) {
    this.sortListeners.add(listener)
    return () => this.sortListeners.delete(listener)
  }

  /**
   * 取得多個指定值的資料 (多選搜尋)
   * @param fieldName 欄位名稱
   * @param values 要搜尋的值陣列
   * @returns 符合條件的UUID陣列
   */
  public getMultiData(fieldName: FieldNameType<H>, values: ColumnValueType[]): uniqueString[] {
    if (!values || values.length === 0) {
      return this.getRangeDataResultTemp;
    }

    const resultSets: Set<uniqueString>[] = [];

    for (const value of values) {
      const rangeResult = this.dataBtree[fieldName].getRange(
        { [fieldName]: value, UUID: this.UUIDv7Min } as RecordListBodyType<H>,
        { [fieldName]: value, UUID: this.UUIDv7Max } as RecordListBodyType<H>,
        true
      );
      const uuids = new Set(rangeResult.map(v => v[1]));
      if (uuids.size > 0) {
        resultSets.push(uuids);
      }
    }

    if (resultSets.length === 0) {
      return [];
    }

    const mergedResult = resultSets.reduce((acc, curr) => {
      return acc.union(curr);
    });

    return this.getRangeDataResultTemp.filter(uuid => mergedResult.has(uuid));
  }

  /**
   * 取得指定範圍內的資料
   * @param conditionLower
   * @param conditionUpper
   * @returns
   */
  public getRangeData(conditionLower?: getRangeCondition<H>, conditionUpper?: getRangeCondition<H>): string[] {
    let rawResult: uniqueString[] = [];
    let sortSequence: Set<uniqueString> = new Set()
    if (conditionLower == undefined || conditionUpper == undefined) {
      const firstIndex = [...this.indexSet][0]!;
      const tree = this.dataBtree[firstIndex]!;
      rawResult = tree.valuesArray();
    }
    else {
      type searchCondition = Record<FieldNameType<H>, ColumnValueType>;
      let resultSet: Set<uniqueString>[] = [];
      for (const key of this.indexSet) {
        const upper = { [key]: conditionUpper[key], 'UUID': this.UUIDv7Max } as searchCondition;
        const lower = { [key]: conditionLower[key], 'UUID': this.UUIDv7Min } as searchCondition;
        const rangeResult = this.dataBtree[key].getRange(lower, upper, true)
        const queryResult = new Set(rangeResult.map(v => v[1]));
        if (this.sortFieldName == key) sortSequence = new Set(queryResult)
        if (queryResult.size === 0) {
          resultSet = [];
          break;
        }
        resultSet.push(queryResult);
      }

      if (resultSet.length > 0) {
        const intersected = resultSet
          .sort((a, b) => a.size - b.size)
          .reduce((acc, curr) => acc.intersection(curr))
        rawResult = []
        sortSequence.forEach(v => {
          if (intersected.has(v)) rawResult.push(v)
        })
      }
      this.conditionSet = {
        upper: structuredClone(conditionUpper),
        lower: structuredClone(conditionLower),
        multi: structuredClone(this.conditionSet.multi)
      }
    }
    const finalSorted = this.sortDirection === 'asc' ? rawResult : [...rawResult].reverse();

    let isUpdate = false;
    if (finalSorted.length !== this.showData.length) {
      isUpdate = true;
    } else {
      for (let i = 0; i < finalSorted.length; i++) {
        if (finalSorted[i] !== this.showData[i]) {
          isUpdate = true;
          break;
        }
      }
    }
    if (isUpdate) {
      this.showData = finalSorted;
      this.getRangeDataResultTemp = finalSorted
    }

    return this.showData;
  }
  /**
   * 取得單一欄位的過濾結果
   * @param fieldName
   * @param upper
   * @param lower
   * @returns
   */
  public getRangeDataSingleField(fieldName: FieldNameType<H>, upper: ColumnValueType, lower: ColumnValueType) {
    const btree = this.dataBtree[fieldName]
    const result = btree.getRange(
      { [fieldName]: lower, UUID: this.UUIDv7Min } as Record<FieldNameType<H>, ColumnValueType>,
      { [fieldName]: upper, UUID: this.UUIDv7Max } as Record<FieldNameType<H>, ColumnValueType>,
      true
    ).map(v => v[1])
    this.showData = this.sortDirection === 'asc' ? result : [...result].reverse();
    this.getRangeDataResultTemp = this.showData
    this.emitChange()
    return this.showData
  }
  /**
   * 取得Row的資料
   * @param UUID
   * @returns
   */
  public getRowData(UUID: uniqueString) {
    return this.table.get(UUID)
  }
  /**
   * 取得所有的資料內容並回傳
   * [優化] 移除多餘的 map(v => v)
   * @returns
   */
  public getAllData() {
    return Array.from(this.table.values())
  }
  /**
   * 取得資料的Digest
   * @param data
   * @returns
   */
  private async getDigest(data: RecordListBodyType<H>): Promise<string> {
    for (const v of this.dataHeader) {
      if (v.includeDigest) {
        if (v.dataType === 'Files') {
          const files = data[v.field as FieldNameType<H>] as FilesTypeArray;
          files.forEach(f => this.crypto.appendString(String(f.fileURL)));
        } else {
          this.crypto.appendString(String(data[v.field as FieldNameType<H>]));
        }
      }
    }
    const rtnDigest = await this.crypto.hash()
    return rtnDigest
  }
  /**
   * 產生UUID
   * @returns
   */
  private genUUID(): string {
    let UUID = uuid_v7()
    while (this.isUUIDCollision(UUID)) {
      UUID = uuid_v7()
    }
    return UUID
  }
  /**
   * 取得所選Row的UUID
   * @returns
   */
  public getRows() {
    return this.showData
  }
  /**
   * 當查詢條件有變動時通知subscriber更新內容
   */
  private emitConditionChange() {
    this.conditionListener.forEach(l => l())
  }
  /**
   * 當Row UUID表變動時通知subscriber更新內容
   */
  private emitChange() {
    this.listeners.forEach(listener => listener());
  }
  private emitSortChange() {
    this.sortListeners.forEach(listener => listener());
  }
  /**
   * [修正] 原本錯誤地向 sortListeners 發送通知，改為正確的 queryStringListener
   */
  private emitQueryStringChange() {
    this.queryStringListener.forEach(listener => listener());
  }
  /**
   * 當Row資料變動時通知subscriber更新內容
   */
  private emitColumnDataChange() {
    this.columnDataListener.forEach(listener => listener());
  }
  /**
   * 將UUID轉成RecordBody
   * @param arr
   * @returns
   */
  public toBodyData(arr: uniqueString[]) {
    return Array
      .from(arr, v => this.table.get(v))
      .filter((item): item is RecordListBodyType<H> => !!item)
  }
  /**
   * 構建B+樹
   * [優化] 比較器由迭代整個 indexSet 改為只比較兩個欄位（特定 fieldKey + UUID）
   * 每次 BTree 操作都會呼叫比較器，減少迭代次數可大幅提升整體吞吐量
   * @param initalRows
   * @param key
   * @returns
   */
  private buildTree(initalRows: RecordListBodyType<H>[], key: FieldNameType<H>) {
    const tree = new BTree(
      initalRows.map((row) => {
        const indexes: FieldNameType<H>[] = [key, 'UUID']
        const obj = indexes.reduce((acc, field) => {
          acc[field] = row[field];
          return acc;
        }, {} as TableDataFormat<H>);
        return [obj, row.UUID];
      }),
      // [優化] 只比較此 BTree 實際使用的兩個欄位，避免多餘迭代
      (a: TableDataFormat<H>, b: TableDataFormat<H>) => {
        if (a[key] > b[key]) return 1;
        if (a[key] < b[key]) return -1;
        if (a['UUID'] > b['UUID']) return 1;
        if (a['UUID'] < b['UUID']) return -1;
        return 0;
      }
    )
    return tree
  }
  /**
   * 更新資料
   * @param UUID
   * @param field
   * @param value
   */
  public async updateRow(UUID: uniqueString, field: FieldNameType<H>, value: ColumnValueType) {
    try {
      const oldData = this.table.get(UUID)!
      if (!this.tempTableMap.has(UUID)) {
        this.tempTableMap.set(UUID, structuredClone(oldData))
      }
      function getValue(value: ColumnValueType) {

        if (isNaN(Number(value)) === false && value !== "" && typeof value !== "object") {
          return Number(value)
        }
        if (typeof value === "string") {
          return String(value).trim();
        }
        return value;
      }
      const originData = this.tempTableMap.get(UUID)!
      const oldDigest = oldData['digest']
      const newData = { ...oldData, [field]: getValue(value) }
      const newDigest = await this.getDigest(newData)
      newData.digest = newDigest
      this.digestSet.delete(oldDigest)

      this.table.set(UUID, newData)
      if (this.indexSet.has(field)) {
        this.dataBtree[field].delete({ [field]: oldData[field], UUID } as RecordListBodyType<H>)
        this.dataBtree[field].set({ [field]: newData[field], UUID } as TableDataFormat<H>, UUID)
      }
      if (originData['digest'] == newDigest) {
        this.operationHistory.delete(UUID)
        this.tempTableMap.delete(UUID)
        this.flexSearchIndex.update(UUID, this.toFlexSearchRow(newData))
        this.emitColumnDataChange()
        return
      }
      const history = this.operationHistory.get(UUID)
      if (history != undefined && history['operateType'] == 'Add') {
        this.operationHistory.set(UUID, { data: newData, operateType: 'Add' })
        this.flexSearchIndex.update(UUID, this.toFlexSearchRow(newData))
      }
      else if (history != undefined && history['operateType'] == 'Delete') {
        this.operationHistory.set(UUID, { data: newData as RecordListBodyType<H>, operateType: 'Delete' })
      }
      else {
        this.operationHistory.set(UUID, { data: newData, operateType: "Update" })
        this.flexSearchIndex.update(UUID, this.toFlexSearchRow(newData))
      }
    } catch (err) {
      console.error("Error")
      const newError = new Error(`更新資料發生錯誤：${err}`)
      newError.name = "更新錯誤"
      throw newError
    }
    this.emitColumnDataChange()
  }
  /**
    * 開放給外部新增紀錄
    * @param data
    */
  public async addRow(data: RecordListBodyType<H>) {
    const digest = await this.getDigest(data)
    const UUID = this.genUUID()
    if (this.isDigestCollision(digest)) {
      const error = new Error("請勿新增相同內容的紀錄")
      error.name = "操作錯誤"
      throw error
    }
    this.digestSet.add(digest)
    const newData: RecordListBodyType<H> = structuredClone({ ...data, UUID, digest }) as RecordListBodyType<H>
    this.flexSearchIndex.add(this.toFlexSearchRow(newData))

    this.indexSet.forEach((value) => {
      this.dataBtree[value].set(
        {
          [value]: newData[value],
          UUID: UUID
        } as TableDataFormat<H>,
        UUID
      )
    })

    this.table.set(UUID, newData)
    this.initialConditionSet()
    this.getRangeData()
    this.operationHistory.set(UUID, { data: newData, operateType: "Add" })
    this.emitChange()
  }
  public deleteRow(UUID: uniqueString) {
    const deleteKey = this.table.get(UUID)
    if (deleteKey != undefined) {
      this.digestSet.delete(deleteKey['digest'])
      this.indexSet.forEach((fieldName) => {
        this.dataBtree[fieldName].delete({ "UUID": UUID, [fieldName]: deleteKey[fieldName] } as RecordListBodyType<H>)
      })
      this.operationHistory.set(UUID, { data: deleteKey as RecordListBodyType<H>, operateType: "Delete" })
      const deleteState = this.table.delete(UUID)
      this.flexSearchIndex.remove(UUID)
      this.getRangeData()
      this.emitChange()
      return deleteState
    }
    this.emitChange()
    return false
  }
  /**
   * 重新排序
   * @param field
   * @param direction
   */
  public sortBy(conf: { field: FieldNameType<H>, direction: "asc" | "desc" }) {
    if (this.dataBtree[conf.field] == undefined) {
      throw new Error("此項致法重新排序")
    }
    this.sortDirection = conf.direction
    const arr = this.dataBtree[conf.field].valuesArray()
    const orderData = this.sortDirection == 'asc' ? arr : [...arr].reverse()
    const tempSet = new Set(this.showData)
    const sortedData = orderData.filter((value) => {
      return tempSet.has(value)
    })

    const isSame = sortedData.length === this.showData.length &&
      sortedData.every((val, i) => val === this.showData[i]);

    if (isSame) {
      return;
    }
    this.showData = [...sortedData]
    this.emitChange()
  }
  public getDataByValue(fieldName: FieldNameType<H>, value: ColumnValueType) {
    const rangeResult = this.dataBtree[fieldName].getRange(
      { [fieldName]: value, UUID: this.UUIDv7Min } as RecordListBodyType<H>,
      { [fieldName]: value, UUID: this.UUIDv7Max } as RecordListBodyType<H>,
      true
    )
    return this.toBodyData(rangeResult.map(v => v[1]));
  }
  /**
   *
   * @param data
   */
  public deleteOperationHistory(data?: RecordHistory<H>) {
    if (data == undefined) {
      this.operationHistory = new Map()
      this.tempTableMap = new Map()
      return
    }
    const uuid = data.data.UUID
    this.indexSet.forEach((fieldName) => {
      this.dataBtree[fieldName].delete({ "UUID": uuid, [fieldName]: data.data[fieldName] } as RecordListBodyType<H>)
    })

    this.table.delete(uuid)
    this.operationHistory.delete(uuid)
    this.tempTableMap.delete(uuid)
    this.getRangeData()
    this.emitChange()
    return
  }
}
