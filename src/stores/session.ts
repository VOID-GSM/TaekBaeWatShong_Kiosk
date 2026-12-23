import { create } from 'zustand';

/**
 * QR 인식으로 시작된 한 사람의 작업. 키오스크에는 한 번에 한 명만 있다.
 * 학생 앱의 수령 QR 토큰을 들고 있으며, 서버가 수령 처리할 때 확인하고 택배 1개를 가져가면 폐기된다.
 */
export type KioskSession = { role: 'student'; claimerQrToken: string };

export type SessionRole = KioskSession['role'];

type SessionState = {
  session: KioskSession | null;
  startStudentSession: (claimerQrToken: string) => void;
  clearSession: () => void;
};

/** 공용 기기라서 세션은 메모리에만 둔다 (새로고침하면 사라짐). */
export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  startStudentSession: (claimerQrToken) => set({ session: { role: 'student', claimerQrToken } }),
  clearSession: () => set({ session: null }),
}));
