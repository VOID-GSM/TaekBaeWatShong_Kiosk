/**
 * 서버 없이 화면을 확인할 때 쓰는 목업. NEXT_PUBLIC_USE_MOCK=true 일 때 kiosk.ts 가 이 함수들을 쓴다.
 * PATCH /parcel/kiosk/scan 의 서버 규칙(Swagger 설명)을 그대로 흉내 낸다. 새로고침하면 처음 상태로 돌아간다.
 *
 * 테스트용 값
 * - 기사 QR: 아무 값, 'invalid' 면 404
 * - 학생 수령 QR: mockClaimQr(userId) 로 만든 값, 'invalid' 면 400
 * - 운송장: MOCK_INVOICES 참고
 */
import type {
  DriverQrScanResponse,
  ParcelKioskScanRequest,
  ParcelKioskScanResponse,
  ParcelResponse,
} from '@/types/api';

import { ApiError } from './error';

export const MOCK_DRIVER_QR = 'mock-driver-qr';

export const MOCK_STUDENTS = [
  { userId: 5, name: '홍길동' },
  { userId: 6, name: '김하늘' },
] as const;

/** 학생 앱이 보여 주는 수령 QR 을 흉내 낸다. 매번 새 값이고, 한 번 쓰면 폐기된다. */
export const mockClaimQr = (userId: number) => `mock-claim:${userId}:${Date.now()}`;

type MockParcel = ParcelResponse & { ownerId: number; scanned: boolean };

const now = () => new Date().toISOString();
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const parcels: MockParcel[] = [
  // 도착 처리할 택배 (PENDING)
  mockParcel(10, '123456789012', 'CJ대한통운', '키보드', 7, '이서준', 'PENDING'),
  mockParcel(11, '234567890123', '한진택배', '홍길동', 5, '홍길동', 'PENDING'),
  mockParcel(12, '345678901234', '롯데택배', '책 3권', 8, '박지우', 'PENDING'),
  // 보관 중인 택배 (ARRIVED, 스캔 완료)
  {
    ...mockParcel(1, '567890123456', 'CJ대한통운', '운동화', 5, '홍길동', 'ARRIVED'),
    zone: 'B',
    arrivedAt: hoursAgo(26),
    scanned: true,
  },
  {
    ...mockParcel(2, '678901234567', '우체국택배', '엄마가 보낸 반찬', 5, '홍길동', 'ARRIVED'),
    zone: 'E',
    arrivedAt: hoursAgo(1),
    scanned: true,
  },
  {
    ...mockParcel(3, '789012345678', 'CJ대한통운', '김하늘', 6, '김하늘', 'ARRIVED'),
    zone: 'D',
    arrivedAt: hoursAgo(3),
    scanned: true,
  },
];

export const MOCK_INVOICES = {
  pending: parcels.filter((p) => p.status === 'PENDING').map((p) => p.invoiceNumber),
  arrived: parcels.filter((p) => p.status === 'ARRIVED').map((p) => p.invoiceNumber),
};

const usedClaimQrs = new Set<string>();
const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

export async function scanDriverQr(qrToken: string): Promise<DriverQrScanResponse> {
  await delay();
  if (qrToken === 'invalid') throw new ApiError(404, '유효하지 않은 QR 토큰입니다.');
  return { driverId: 1, driverName: '김택배', deliveryCompany: 'CJ대한통운', scannedAt: now() };
}

export async function scanParcel({
  invoiceNumber,
  zone,
  claimerQrToken,
}: ParcelKioskScanRequest): Promise<ParcelKioskScanResponse> {
  await delay();
  const normalized = invoiceNumber.replace(/[\s-]/g, '');
  const parcel = parcels.find((p) => p.invoiceNumber === normalized);
  if (!parcel)
    throw new ApiError(404, `해당 운송장 번호의 택배를 찾을 수 없습니다. (${invoiceNumber})`);
  if (parcel.status === 'CLAIMED') throw new ApiError(409, '이미 수령 완료된 택배입니다.');

  if (!claimerQrToken) {
    if (parcel.status === 'ARRIVED' && parcel.scanned) {
      return { action: 'CLAIMER_REQUIRED', parcel: strip(parcel) };
    }
    parcel.status = 'ARRIVED';
    parcel.scanned = true;
    parcel.zone = zone ?? parcel.zone ?? null;
    parcel.arrivedAt ??= now();
    return { action: 'ARRIVED', parcel: strip(parcel) };
  }

  const [prefix, userId] = claimerQrToken.split(':');
  if (prefix !== 'mock-claim' || usedClaimQrs.has(claimerQrToken)) {
    throw new ApiError(
      400,
      '만료되었거나 유효하지 않은 수령 QR입니다. 앱에서 새 QR을 보여 주세요.',
    );
  }
  if (parcel.status === 'PENDING') {
    throw new ApiError(409, '아직 도착 처리되지 않은 택배입니다. 도착 처리한 뒤 수령해 주세요.');
  }
  if (Number(userId) !== parcel.ownerId) {
    throw new ApiError(403, '택배 주인이나 주인이 지정한 대리 수령인만 가져갈 수 있습니다.');
  }
  usedClaimQrs.add(claimerQrToken);
  parcel.status = 'CLAIMED';
  parcel.claimedAt = now();
  parcel.claimedByName = parcel.ownerName;
  return { action: 'CLAIMED', parcel: strip(parcel) };
}

function mockParcel(
  id: number,
  invoiceNumber: string,
  deliveryCompany: string,
  alias: string,
  ownerId: number,
  ownerName: string,
  status: MockParcel['status'],
): MockParcel {
  return {
    id,
    invoiceNumber,
    deliveryCompany,
    alias,
    ownerId,
    ownerName,
    status,
    zone: null,
    arrivedAt: null,
    claimedAt: null,
    delegateName: null,
    claimedByName: null,
    unclaimedDays: 0,
    isOverdue: false,
    createdAt: hoursAgo(48),
    scanned: false,
  };
}

function strip({ ownerId: _ownerId, scanned: _scanned, ...parcel }: MockParcel): ParcelResponse {
  return parcel;
}
