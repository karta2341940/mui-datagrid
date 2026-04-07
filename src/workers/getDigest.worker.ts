// crypto.worker.ts
import { recordListCrypto } from "../utils";
import type { HeaderType, RecordListBodyType, FilesTypeArray } from "../type";

const cryptoProcessor = new recordListCrypto();

self.onmessage = async (e: MessageEvent<{ data: any, headers: any }>) => {
  const { data, headers } = e.data;

  // 複用你原本在 getDigest 裡的邏輯，但改寫為呼叫 cryptoProcessor
  for (const v of headers) {
    if (v.includeDigest) {
      if (v.dataType === 'Files') {
        const files = data[v.field] as FilesTypeArray;
        files.forEach(f => cryptoProcessor.appendString(String(f.fileURL)));
      } else {
        cryptoProcessor.appendString(String(data[v.field]));
      }
    }
  }

  // 執行你在 recordListCrypto 封裝好的雜湊邏輯
  const digest = await cryptoProcessor.hash();

  // 回傳結果
  self.postMessage(digest);
};
