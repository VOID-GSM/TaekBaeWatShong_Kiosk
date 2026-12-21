import { deleteSession } from '@/api/kiosk';
import { useSessionStore } from '@/stores/session';

/**
 * 현재 세션을 끝낸다. 화면의 인증 정보는 바로 지우고,
 * 서버 세션 폐기는 뒤에서 보낸다 (실패해도 서버에서 시간이 지나면 만료된다).
 */
export function endKioskSession() {
  const { session, clearSession } = useSessionStore.getState();
  if (!session) return;

  clearSession();
  deleteSession(session.token).catch((error: unknown) => {
    console.warn('[session] 서버 세션 종료 실패', error);
  });
}
