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

// ── 수령 QR 확인 ── POST /parcel/kiosk/claimer/scan

export type KioskClaimerScanRequest = {
  /** 앱의 수령 QR 값. 이 요청에서 폐기된다. */
  qrToken: string;
};

export type KioskClaimerScanResponse = {
  /** 이후 요청의 X-Kiosk-Session 헤더에 담는 사람 세션 토큰. 마지막 요청 뒤 3분 동안 유효하다. */
  sessionToken: string;
  expiresAt: string;
  claimer: { userId: number; name: string };
  /** 지금 가져갈 수 있는(도착한) 본인·대리 수령 택배 수 */
  claimableCount: number;
  /** 키오스크 Next.js 서버가 붙이는 값. 이름을 넣은 인사 음성 id. ElevenLabs 설정이 없으면 null */
  greetingId: string | null;
};

// ── 바코드 회수 ── PATCH /parcel/kiosk/claim/scan (X-Kiosk-Session)

export type KioskClaimScanRequest = {
  invoiceNumber: string;
};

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
