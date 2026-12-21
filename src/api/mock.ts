/**
 * 서버 API 가 나오기 전까지 쓰는 목업. NEXT_PUBLIC_USE_MOCK=true 일 때 kiosk.ts 가 이 함수들을 쓴다.
 * 데이터는 메모리에만 있어서 새로고침하면 처음 상태로 돌아간다.
 *
 * 테스트용 값
 * - 기사 QR: 아무 값 (MOCK_DRIVER_QR 권장), 'invalid' 면 404
 * - 학생 QR: MOCK_STUDENT_QR(택배 있음), MOCK_EMPTY_STUDENT_QR(택배 없음), 'invalid' 면 404
 * - 도착 처리할 수 있는 운송장: MOCK_PENDING_INVOICES
 */
import type {
  ClaimableParcel,
  ClaimableParcelsResponse,
  DriverScanResponse,
  ParcelArriveRequest,
  ParcelArriveResponse,
  ParcelClaimRequest,
  ParcelClaimResponse,
  ParcelStatus,
  StudentScanResponse,
  Zone,
} from '@/types/api';

import { ApiError } from './error';

export const MOCK_DRIVER_QR = 'mock-driver-qr';
export const MOCK_STUDENT_QR = 'mock-student-qr';
export const MOCK_EMPTY_STUDENT_QR = 'mock-empty-student-qr';
export const MOCK_PENDING_INVOICES = ['123456789012', '234567890123', '345678901234'];

type MockParcel = ClaimableParcel & { ownerId: number; ownerName: string; status: ParcelStatus };

const students = {
  [MOCK_STUDENT_QR]: { userId: 5, name: '홍길동' },
  [MOCK_EMPTY_STUDENT_QR]: { userId: 6, name: '김하늘' },
} as const;

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const parcels: MockParcel[] = [
  // 홍길동 — 이미 도착해 있는 택배
  {
    parcelId: 1,
    invoiceNumber: '567890123456',
    deliveryCompany: 'CJ대한통운',
    alias: '운동화',
    zone: 'B',
    arrivedAt: minutesAgo(60 * 26),
    ownerId: 5,
    ownerName: '홍길동',
    status: 'ARRIVED',
  },
  {
    parcelId: 2,
    invoiceNumber: '678901234567',
    deliveryCompany: '우체국택배',
    alias: '엄마가 보낸 반찬',
    zone: 'E',
    arrivedAt: minutesAgo(40),
    ownerId: 5,
    ownerName: '홍길동',
    status: 'ARRIVED',
  },
  // 기사님이 도착 처리할 택배 (PENDING)
  ...MOCK_PENDING_INVOICES.map<MockParcel>((invoiceNumber, index) => ({
    parcelId: 10 + index,
    invoiceNumber,
    deliveryCompany: ['CJ대한통운', '한진택배', '롯데택배'][index],
    alias: ['키보드', '홍길동', '책 3권'][index],
    zone: 'A',
    arrivedAt: '',
    ownerId: index === 1 ? 5 : 7 + index,
    ownerName: index === 1 ? '홍길동' : ['이서준', '', '박지우'][index],
    status: 'PENDING',
  })),
];

let sessionSeq = 0;
const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));
const expiresAt = () => new Date(Date.now() + 3 * 60_000).toISOString();

export async function scanDriverQr(qrToken: string): Promise<DriverScanResponse> {
  await delay();
  if (qrToken === 'invalid') throw new ApiError(404, '유효하지 않은 QR 토큰입니다.');
  return {
    sessionToken: `mock-driver-session-${++sessionSeq}`,
    expiresAt: expiresAt(),
    driver: { driverId: 1, driverName: '김택배', deliveryCompany: 'CJ대한통운' },
    scannedAt: new Date().toISOString(),
  };
}

export async function arriveParcel({
  invoiceNumber,
  zone,
}: ParcelArriveRequest): Promise<ParcelArriveResponse> {
  await delay();
  const parcel = parcels.find((p) => p.invoiceNumber === invoiceNumber);
  if (!parcel) throw new ApiError(404, '해당 운송장 번호의 택배를 찾을 수 없습니다.');
  if (parcel.status !== 'PENDING') {
    throw new ApiError(
      409,
      `도착 대기(PENDING) 상태의 택배만 스캔 완료할 수 있습니다. (현재 상태: ${parcel.status})`,
    );
  }
  parcel.status = 'ARRIVED';
  parcel.zone = zone;
  parcel.arrivedAt = new Date().toISOString();
  return {
    parcelId: parcel.parcelId,
    invoiceNumber: parcel.invoiceNumber,
    alias: parcel.alias,
    ownerName: parcel.ownerName,
    zone: parcel.zone,
    status: parcel.status,
    arrivedAt: parcel.arrivedAt,
  };
}

let currentStudentId: number | null = null;

export async function scanStudentQr(qrToken: string): Promise<StudentScanResponse> {
  await delay();
  const student = students[qrToken as keyof typeof students];
  if (!student) throw new ApiError(404, '유효하지 않은 QR 토큰입니다.');
  currentStudentId = student.userId;
  return {
    sessionToken: `mock-student-session-${++sessionSeq}`,
    expiresAt: expiresAt(),
    student,
    claimableCount: claimable(student.userId).length,
  };
}

export async function getClaimableParcels(): Promise<ClaimableParcelsResponse> {
  await delay(400);
  if (currentStudentId == null) throw new ApiError(401, '인증 시간이 지났습니다.');
  return {
    parcels: claimable(currentStudentId).map(
      ({ parcelId, invoiceNumber, deliveryCompany, alias, zone, arrivedAt }) => ({
        parcelId,
        invoiceNumber,
        deliveryCompany,
        alias,
        zone: zone as Zone,
        arrivedAt,
      }),
    ),
  };
}

export async function claimParcels({
  parcelIds,
}: ParcelClaimRequest): Promise<ParcelClaimResponse> {
  await delay();
  const claimedAt = new Date().toISOString();
  const targets = parcelIds.map((id) => parcels.find((p) => p.parcelId === id));
  if (targets.some((p) => !p || p.ownerId !== currentStudentId)) {
    throw new ApiError(403, '본인의 택배가 아닙니다.');
  }
  if (targets.some((p) => p!.status !== 'ARRIVED')) {
    throw new ApiError(409, '도착 완료(ARRIVED) 상태의 택배만 수령 처리할 수 있습니다.');
  }
  targets.forEach((p) => (p!.status = 'CLAIMED'));
  return { results: parcelIds.map((parcelId) => ({ parcelId, status: 'CLAIMED', claimedAt })) };
}

export async function deleteSession(): Promise<void> {
  currentStudentId = null;
}

function claimable(userId: number) {
  return parcels.filter((p) => p.ownerId === userId && p.status === 'ARRIVED');
}
