/**
 * 키오스크 서버 API 타입.
 * docs/server-api-requests.md 의 제안 명세를 기준으로 한다. 서버 구현이 나오면 실제 응답에 맞춰 고친다.
 */

/** 보관 구역. A~C 는 1번 선반 상·중·하단, D~F 는 2번 선반 상·중·하단. */
export type Zone = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type ParcelStatus = 'PENDING' | 'ARRIVED' | 'CLAIMED';

/** 서버 에러 응답 본문 */
export type ErrorResponse = {
  message?: string;
};

// ── 키오스크 토큰 ──────────────────────────────

export type KioskTokenResponse = {
  accessToken: string;
  /** 초 단위 */
  expiresIn: number;
};

// ── 기사 ──────────────────────────────────────

export type DriverProfile = {
  driverId: number;
  driverName: string;
  deliveryCompany: string;
};

export type DriverScanResponse = {
  sessionToken: string;
  expiresAt: string;
  driver: DriverProfile;
  scannedAt: string;
};

export type ParcelArriveRequest = {
  invoiceNumber: string;
  zone: Zone;
};

export type ParcelArriveResponse = {
  parcelId: number;
  invoiceNumber: string;
  alias: string;
  ownerName: string;
  zone: Zone;
  status: ParcelStatus;
  arrivedAt: string;
};

// ── 학생 ──────────────────────────────────────

export type StudentProfile = {
  userId: number;
  name: string;
};

export type StudentScanResponse = {
  sessionToken: string;
  expiresAt: string;
  student: StudentProfile;
  claimableCount: number;
};

export type ClaimableParcel = {
  parcelId: number;
  invoiceNumber: string;
  deliveryCompany: string;
  alias: string;
  zone: Zone;
  arrivedAt: string;
};

export type ClaimableParcelsResponse = {
  parcels: ClaimableParcel[];
};

export type ParcelClaimRequest = {
  parcelIds: number[];
};

export type ParcelClaimResponse = {
  results: { parcelId: number; status: ParcelStatus; claimedAt: string }[];
};
