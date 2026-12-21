import type {
  ClaimableParcelsResponse,
  DriverScanResponse,
  ParcelArriveRequest,
  ParcelArriveResponse,
  ParcelClaimRequest,
  ParcelClaimResponse,
  StudentScanResponse,
} from '@/types/api';

import { apiFetch } from './client';

/** 기사 QR 확인 → 기사 세션 발급 */
export function scanDriverQr(qrToken: string) {
  return apiFetch<DriverScanResponse>('/kiosk/driver/scan', {
    method: 'POST',
    body: { qrToken },
  });
}

/** 택배 도착 처리 (기사 세션 필요) */
export function arriveParcel(request: ParcelArriveRequest) {
  return apiFetch<ParcelArriveResponse>('/kiosk/parcel/arrive', {
    method: 'PATCH',
    body: request,
    withSession: true,
  });
}

/** 학생 QR 확인 → 학생 세션 발급 */
export function scanStudentQr(qrToken: string) {
  return apiFetch<StudentScanResponse>('/kiosk/student/scan', {
    method: 'POST',
    body: { qrToken },
  });
}

/** 학생의 회수 가능한(ARRIVED) 택배 목록 (학생 세션 필요) */
export function getClaimableParcels(signal?: AbortSignal) {
  return apiFetch<ClaimableParcelsResponse>('/kiosk/parcel', { withSession: true, signal });
}

/** 택배 회수 (학생 세션 필요) */
export function claimParcels(request: ParcelClaimRequest) {
  return apiFetch<ParcelClaimResponse>('/kiosk/parcel/claim', {
    method: 'PATCH',
    body: request,
    withSession: true,
  });
}

/** 세션 종료. 서버에서 세션 토큰을 바로 폐기한다. 화면 세션을 먼저 지우므로 토큰을 직접 받는다. */
export function deleteSession(sessionToken: string) {
  return apiFetch<void>('/kiosk/session', { method: 'DELETE', withSession: sessionToken });
}
