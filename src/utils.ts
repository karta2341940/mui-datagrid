import { DateTime } from "luxon"


export function GetDateTime(value: unknown) {
  let date: DateTime<boolean> = DateTime.now()
  if (value instanceof DateTime) date = value
  else if (value instanceof Date) date = DateTime.fromJSDate(value)
  else
    switch (typeof value) {
      case "string":
        {
          if (DateTime.fromISO(value).isValid) {
            date = DateTime.fromISO(value)
            break;
          }
          date = DateTime.fromFormat(value, 'yyyyMMdd').isValid ? DateTime.fromFormat(value, 'yyyyMMdd') : DateTime.fromMillis(Number(value))
        }
        break
      case "number":
      case "bigint":
      default:
        {
          const valStr = String(value)
          date = DateTime.fromFormat(valStr, 'yyyyMMdd').isValid ?
            DateTime.fromFormat(valStr, 'yyyyMMdd') :
            DateTime.fromMillis(Number(value))
        }
        break
    }
  if (date.isValid) return date
  // console.error('(GetDateTime function) The Date format is invalid')
  return DateTime.now()
}

type stringBuilderOptionType = {
  /**
   * buffer的大小會自動加10
   */
  bufferSize: number
}

export class StringBuilder {
  private readonly bufferLength = (1024 * 1024) + 10;
  private buffer: Uint8Array;
  private offsetWriteEnd: number = 0;
  private encoder = new TextEncoder();
  private decoder = new TextDecoder();

  constructor(initialString: string = "", option?: stringBuilderOptionType) {
    if (initialString) this.write(initialString);
    if (option?.bufferSize != undefined) this.buffer = new Uint8Array(option.bufferSize + 10);
    else this.buffer = new Uint8Array(this.bufferLength);
  }
  public get getEncoder() { return this.encoder }
  public get getDecoder() { return this.decoder }
  /**
   * 寫入並檢查溢出
   * @returns 回傳負數代表溢出（缺少多少空間），回傳正數代表實際寫入的位元組數
   */
  public safeAppend(str: string): number {
    const remainingSpace = this.bufferLength - this.offsetWriteEnd;

    // 預估檢查：UTF-8 每個字元最長 4 bytes
    // 如果連最基本的空間都不夠，可以提早報錯
    if (remainingSpace <= 0) return -1;

    const view = this.buffer.subarray(this.offsetWriteEnd);
    const { read, written } = this.encoder.encodeInto(str, view);

    // 如果輸入的字串長度與 encodeInto 讀取的長度不符，代表空間不足
    if (read < str.length) {
      // 復原或處理溢出邏輯
      const missingChars = str.length - read;
      this.offsetWriteEnd += written; // 雖然沒寫完，但更新已寫入的部分
      return -missingChars; // 回傳負值表示還有多少字元沒寫進去
    }

    this.offsetWriteEnd += written;
    return written;
  }
  public clear() {
    this.offsetWriteEnd = 0;
  }
  public write(str: string) {
    this.offsetWriteEnd = 0;
    const { written } = this.encoder.encodeInto(str, this.buffer);
    this.offsetWriteEnd = written;
  }

  public read() {
    // 使用 subarray 建立視圖，不產生記憶體複製
    return this.decoder.decode(this.readBuffer());
  }

  public readBuffer() {
    return this.buffer.subarray(0, this.offsetWriteEnd)
  }
}


export class recordListCrypto {

  private bufferTemp = new Uint8Array(1024 * 1024 * 10)
  private stringBuilerTemp = new StringBuilder("", { bufferSize: 1024 * 1024 * 10 })
  private textEncorder = this.stringBuilerTemp.getEncoder

  constructor() {

  }
  public getStr() {
    return this.stringBuilerTemp.read()
  }
  public async appendString(str: string) {
    this.stringBuilerTemp.safeAppend(str)
  }

  public async hash(str?: string | Uint8Array<ArrayBufferLike> | ArrayBuffer) {
    const preHashData: string | Uint8Array<ArrayBufferLike> | ArrayBuffer = str == undefined ? this.stringBuilerTemp.read() : str
    let digestData: Uint8Array<ArrayBuffer>
    if (typeof preHashData == 'string') {
      const { written } = this.textEncorder.encodeInto(preHashData, this.bufferTemp)
      digestData = this.bufferTemp.subarray(0, written)
    }
    else {
      digestData = new Uint8Array(preHashData)
    }
    const result = this.toHex(await globalThis.crypto.subtle.digest('SHA-256', digestData))
    // console.log("Hashing data:", preHashData, "\nDigest:", result)
    this.stringBuilerTemp.clear()
    return result
  }
  private toHex(data: ArrayBuffer) {
    return Array.from(new Uint8Array(data))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }

}