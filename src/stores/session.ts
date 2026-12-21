import { create } from 'zustand';

/**
 * 수령 QR 확인으로 시작된 한 사람의 작업. 키오스크에는 한 번에 한 명만 있다.
 * 서버가 준 사람 세션 토큰을 들고 있으며, 세션이 이어지는 동안(마지막 요청 뒤 3분) QR 없이 여러 택배를 회수한다.
 */
export type KioskSession = {
  role: 'student';
  sessionToken: string;
  /** 수령 QR 을 보여 준 사람 이름 */
  claimerName: string;
  /** 이름을 넣은 인사 음성 id. 없으면 이름 없는 안내를 튼다. */
  greetingId: string | null;
};

export type SessionRole = KioskSession['role'];

type SessionState = {
  session: KioskSession | null;
  startStudentSession: (session: Omit<KioskSession, 'role'>) => void;
  clearSession: () => void;
};

/** 공용 기기라서 세션은 메모리에만 둔다 (새로고침하면 사라짐). */
export const useSessionStore = create<SessionState>()((set) => ({
  session: null,
  startStudentSession: (session) => set({ session: { role: 'student', ...session } }),
  clearSession: () => set({ session: null }),
}));
