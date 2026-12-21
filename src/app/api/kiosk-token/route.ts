import type { KioskTokenResponse } from '@/types/api';

/**
 * 키오스크 토큰 발급 대행.
 * 기기 키(KIOSK_SECRET)를 브라우저 번들에 넣지 않으려고 Next.js 서버에서 택배왔숑 서버로 대신 요청한다.
 */
export async function POST() {
  const apiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  const kioskId = process.env.KIOSK_ID;
  const secret = process.env.KIOSK_SECRET;

  if (!apiUrl || !kioskId || !secret) {
    console.error('[kiosk-token] API_URL, KIOSK_ID, KIOSK_SECRET 환경 변수를 확인해 주세요.');
    return Response.json({ message: '키오스크 설정이 되어 있지 않습니다.' }, { status: 500 });
  }

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/kiosk/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kioskId, secret }),
      cache: 'no-store',
    });
  } catch (error) {
    console.error('[kiosk-token] 서버 연결 실패', error);
    return Response.json({ message: '서버에 연결할 수 없습니다.' }, { status: 502 });
  }

  if (!response.ok) {
    console.error(`[kiosk-token] 토큰 발급 실패 (${response.status})`);
    return Response.json({ message: '키오스크 인증에 실패했습니다.' }, { status: response.status });
  }

  const data = (await response.json()) as KioskTokenResponse;
  return Response.json(data satisfies KioskTokenResponse, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
