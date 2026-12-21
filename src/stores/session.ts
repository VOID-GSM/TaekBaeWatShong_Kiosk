import { create } from 'zustand';

import type { DriverQrScanResponse } from '@/types/api';

/**
 * QR 인식으로 시작된 한 사람의 작업. 키오스크에는 한 번에 한 명만 있다.
 * - 기사님: 서버에서 확인한 기사 정보
 * - 학생: 앱의 수령 QR 토큰. 서버가 수령 처리할 때 확인하며, 택배 1개를 가져가면 폐기된다.
 */
export type KioskSession =
  { role: 'driver'; driver: DriverQrScanResponse } | { role: 'student'; claimerQrToken: string };

export type SessionRole = KioskSession['role'];

type SessionState = {
  session: KioskSession | null;
  startDriverSession: (driver: DriverQrScanResponse) => void;
  startStudentSession: (claimerQrToken: string) => void;
  clearSession: () => void;
};

/** 공용 기기라서 세션은 메모리에만 둔다 (새로고침하면 사라짐). */
export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  startDriverSession: (driver) => set({ session: { role: 'driver', driver } }),
  startStudentSession: (claimerQrToken) => set({ session: { role: 'student', claimerQrToken } }),
  clearSession: () => set({ session: null }),
}));
