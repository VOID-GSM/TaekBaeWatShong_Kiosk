import { env } from '@/lib/env';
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
import * as mock from './mock';

/** 기사 QR 확인 → 기사 세션 발급 */
function scanDriverQrReal(qrToken: string) {
  return apiFetch<DriverScanResponse>('/kiosk/driver/scan', {
    method: 'POST',
    body: { qrToken },
  });
}

/** 택배 도착 처리 (기사 세션 필요) */
function arriveParcelReal(request: ParcelArriveRequest) {
  return apiFetch<ParcelArriveResponse>('/kiosk/parcel/arrive', {
    method: 'PATCH',
    body: request,
    withSession: true,
  });
}

/** 학생 QR 확인 → 학생 세션 발급 */
function scanStudentQrReal(qrToken: string) {
  return apiFetch<StudentScanResponse>('/kiosk/student/scan', {
    method: 'POST',
    body: { qrToken },
  });
}

/** 학생의 회수 가능한(ARRIVED) 택배 목록 (학생 세션 필요) */
function getClaimableParcelsReal(signal?: AbortSignal) {
  return apiFetch<ClaimableParcelsResponse>('/kiosk/parcel', { withSession: true, signal });
}

/** 택배 회수 (학생 세션 필요) */
function claimParcelsReal(request: ParcelClaimRequest) {
  return apiFetch<ParcelClaimResponse>('/kiosk/parcel/claim', {
    method: 'PATCH',
    body: request,
    withSession: true,
  });
}

/** 세션 종료. 서버에서 세션 토큰을 바로 폐기한다. 화면 세션을 먼저 지우므로 토큰을 직접 받는다. */
function deleteSessionReal(sessionToken: string) {
  return apiFetch<void>('/kiosk/session', { method: 'DELETE', withSession: sessionToken });
}

const real = {
  scanDriverQr: scanDriverQrReal,
  arriveParcel: arriveParcelReal,
  scanStudentQr: scanStudentQrReal,
  getClaimableParcels: getClaimableParcelsReal,
  claimParcels: claimParcelsReal,
  deleteSession: deleteSessionReal,
};

/** NEXT_PUBLIC_USE_MOCK=true 면 목업을, 아니면 실제 서버를 쓴다. */
const api: typeof real = env.useMock ? mock : real;

export const {
  scanDriverQr,
  arriveParcel,
  scanStudentQr,
  getClaimableParcels,
  claimParcels,
  deleteSession,
} = api;
