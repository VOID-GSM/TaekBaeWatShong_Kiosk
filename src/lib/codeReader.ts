import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';

let prepared: Promise<unknown> | null = null;

/** 인식 엔진(WASM)을 미리 받는다. 외부 CDN 이 막힌 망에서도 되도록 이 사이트에서 직접 내려받는다. */
export function prepareCodeReader() {
  prepared ??= prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) =>
        path.endsWith('.wasm')
          ? new URL('zxing-wasm/reader/zxing_reader.wasm', import.meta.url).href
          : prefix + path,
    },
    fireImmediately: true,
  }).catch((error: unknown) => {
    prepared = null; // 다음에 다시 시도할 수 있게
    throw error;
  });
  return prepared;
}

/** 화면 한 장에서 QR 코드를 찾아 글자를 돌려준다. 없으면 null. */
export async function readQr(image: ImageData): Promise<string | null> {
  const [result] = await readBarcodes(image, {
    formats: ['QRCode'],
    tryHarder: true,
    maxNumberOfSymbols: 1,
  });
  return result?.isValid ? result.text.trim() || null : null;
}
