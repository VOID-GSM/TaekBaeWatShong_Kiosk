import { create } from 'zustand';

import type {
  DriverProfile,
  DriverScanResponse,
  StudentProfile,
  StudentScanResponse,
} from '@/types/api';

/** QR 인증으로 시작된 한 사람의 작업 세션. 키오스크에는 한 번에 한 명만 있다. */
export type KioskSession =
  | { role: 'driver'; token: string; expiresAt: string; driver: DriverProfile }
  | { role: 'student'; token: string; expiresAt: string; student: StudentProfile };

export type SessionRole = KioskSession['role'];

type SessionState = {
  session: KioskSession | null;
  startDriverSession: (response: DriverScanResponse) => void;
  startStudentSession: (response: StudentScanResponse) => void;
  clearSession: () => void;
};

/**
 * 세션은 메모리에만 둔다 (새로고침하면 사라짐).
 * 공용 기기라서 localStorage 등에 남기지 않는다.
 */
export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  startDriverSession: ({ sessionToken, expiresAt, driver }) =>
    set({ session: { role: 'driver', token: sessionToken, expiresAt, driver } }),
  startStudentSession: ({ sessionToken, expiresAt, student }) =>
    set({ session: { role: 'student', token: sessionToken, expiresAt, student } }),
  clearSession: () => set({ session: null }),
}));
