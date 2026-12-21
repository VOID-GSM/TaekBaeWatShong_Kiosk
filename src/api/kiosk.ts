import { env } from '@/lib/env';
import type {
  DriverQrScanResponse,
  ParcelKioskScanRequest,
  ParcelKioskScanResponse,
} from '@/types/api';

import { apiFetch } from './client';
import * as mock from './mock';

const real = {
  /** 기사 QR 확인 (POST /qr/scan). 어느 기사가 언제 왔는지 기록된다. */
  scanDriverQr: (qrToken: string) =>
    apiFetch<DriverQrScanResponse>('/driver-scan', { method: 'POST', body: { qrToken } }),

  /**
   * 운송장 스캔 (PATCH /parcel/kiosk/scan). 서버가 택배 상태를 보고 처리한다.
   * - 도착 처리: invoiceNumber + zone
   * - 수령 처리: invoiceNumber + claimerQrToken
   */
  scanParcel: (request: ParcelKioskScanRequest) =>
    apiFetch<ParcelKioskScanResponse>('/parcel-scan', { method: 'PATCH', body: request }),
};

/** NEXT_PUBLIC_USE_MOCK=true 면 목업을, 아니면 실제 서버를 쓴다. */
const api: typeof real = env.useMock ? mock : real;

export const { scanDriverQr, scanParcel } = api;
