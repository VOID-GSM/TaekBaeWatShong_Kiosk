/**
 * 택배왔숑 서버 API 타입. 서버 Swagger(/v3/api-docs) 스키마를 옮겼다.
 */

/** 보관 구역. A~C 는 1번 선반 상·중·하단, D~F 는 2번 선반 상·중·하단. */
export type Zone = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type ParcelStatus = 'PENDING' | 'ARRIVED' | 'CLAIMED';

/** 서버 에러 응답 본문. 권한 오류(DefaultErrorResponse)에는 message 가 없다. */
export type ErrorResponse = {
  message?: string;
};

// ── 기사 QR ── POST /qr/scan

export type DriverQrScanRequest = { qrToken: string };

export type DriverQrScanResponse = {
  driverId: number;
  driverName: string;
  deliveryCompany: string;
  scannedAt: string;
};

// ── 키오스크 바코드 스캔 ── PATCH /parcel/kiosk/scan

export type ParcelKioskScanRequest = {
  invoiceNumber: string;
  /** 도착 처리할 때만 쓰고, 수령 처리할 때는 서버가 무시한다. */
  zone?: Zone;
  /** 가져가는 사람의 수령 QR 토큰. 있으면 수령 처리한다. */
  claimerQrToken?: string;
};

/**
 * - ARRIVED: 도착 처리함
 * - CLAIMER_REQUIRED: 이미 보관 중인 택배라 가져갈 사람의 QR 이 필요함 (아무것도 바뀌지 않음)
 * - CLAIMED: 수령 처리함
 */
export type ParcelKioskScanAction = 'ARRIVED' | 'CLAIMER_REQUIRED' | 'CLAIMED';

export type ParcelResponse = {
  id: number;
  deliveryCompany: string;
  invoiceNumber: string;
  alias: string;
  ownerName?: string | null;
  zone?: Zone | null;
  status: ParcelStatus;
  arrivedAt?: string | null;
  claimedAt?: string | null;
  delegateName?: string | null;
  /** 실제로 가져간 사람. 대리 수령이면 주인과 다르다. */
  claimedByName?: string | null;
  unclaimedDays: number;
  isOverdue: boolean;
  createdAt: string;
};

export type ParcelKioskScanResponse = {
  action: ParcelKioskScanAction;
  parcel: ParcelResponse;
};
