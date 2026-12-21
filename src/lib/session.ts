import { useSessionStore } from '@/stores/session';

/** 현재 세션을 끝낸다. 서버에는 세션이 없으므로 화면의 인증 정보만 지운다. */
export function endKioskSession() {
  useSessionStore.getState().clearSession();
}
