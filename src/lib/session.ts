import { endSession } from '@/api/kiosk';
import { useSessionStore } from '@/stores/session';

/**
 * 현재 세션을 끝낸다. 화면의 인증 정보를 지우고, 서버의 사람 세션도 바로 닫는다.
 * 서버 세션은 3분 뒤 저절로 끝나므로, 닫는 요청이 실패해도 화면 흐름은 막지 않는다.
 */
export function endKioskSession() {
  const { session, clearSession } = useSessionStore.getState();
  clearSession();
  if (session) endSession(session.sessionToken).catch(() => undefined);
}
