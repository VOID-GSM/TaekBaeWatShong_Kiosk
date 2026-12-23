import type {
  KioskClaimerScanRequest,
  KioskClaimerScanResponse,
  KioskClaimScanRequest,
  ParcelResponse,
} from '@/types/api';

import { apiFetch } from './client';

export const kioskApi = {
  /** 수령 QR 확인 (POST /parcel/kiosk/claimer/scan). QR 은 폐기되고 사람 세션이 열린다. */
  scanClaimer: (request: KioskClaimerScanRequest) =>
    apiFetch<KioskClaimerScanResponse>('/claimer-scan', { method: 'POST', body: request }),

  /** 꺼낸 택배의 바코드로 회수 (PATCH /parcel/kiosk/claim/scan). 세션이 이어지는 동안 여러 번 찍을 수 있다. */
  claimByScan: ({ sessionToken, ...request }: KioskClaimScanRequest & { sessionToken: string }) =>
    apiFetch<ParcelResponse>('/claim-scan', { method: 'PATCH', body: request, sessionToken }),

  /** 사람 세션 종료 (DELETE /parcel/kiosk/session) */
  endSession: (sessionToken: string) =>
    apiFetch<void>('/session', { method: 'DELETE', sessionToken }),
};

export const { scanClaimer, claimByScan, endSession } = kioskApi;
