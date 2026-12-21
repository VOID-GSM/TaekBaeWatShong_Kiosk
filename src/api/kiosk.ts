import type { ParcelKioskScanRequest, ParcelKioskScanResponse } from '@/types/api';

import { apiFetch } from './client';

export const kioskApi = {
  /** 운송장 스캔으로 수령 처리 (PATCH /parcel/kiosk/scan). 운송장 번호와 수령 QR 토큰을 함께 보낸다. */
  scanParcel: (request: ParcelKioskScanRequest) =>
    apiFetch<ParcelKioskScanResponse>('/parcel-scan', { method: 'PATCH', body: request }),
};

export const { scanParcel } = kioskApi;
