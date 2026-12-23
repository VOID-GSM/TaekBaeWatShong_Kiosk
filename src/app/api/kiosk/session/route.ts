import { proxyToBackend, sessionTokenOf } from '@/server/proxy';

/** 사람 세션 종료 → DELETE /parcel/kiosk/session. 이미 끝난 세션이어도 204 다. */
export async function DELETE(request: Request) {
  return proxyToBackend('/parcel/kiosk/session', {
    method: 'DELETE',
    sessionToken: sessionTokenOf(request),
  });
}
