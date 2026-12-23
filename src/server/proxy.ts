import { BackendAuthError, BackendConfigError, callBackend } from './backend';

/** route handler 에서 서버 응답을 상태 코드·본문 그대로 브라우저에 돌려준다. */
export async function proxyToBackend(path: string, init: { method: string; body?: unknown }) {
  try {
    const response = await callBackend(path, init);
    const text = await response.text();
    return new Response(text || null, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof BackendConfigError) {
      console.error('[proxy]', error.message);
      return Response.json({ message: '키오스크 설정이 되어 있지 않습니다.' }, { status: 500 });
    }
    if (error instanceof BackendAuthError) {
      console.error('[proxy]', error.message);
      return Response.json(
        { message: '키오스크 계정으로 로그인하지 못했습니다. 관리자에게 알려 주세요.' },
        { status: 503 },
      );
    }
    console.error('[proxy] 서버 연결 실패', error);
    return Response.json({ message: '서버에 연결할 수 없습니다.' }, { status: 502 });
  }
}

export const badRequest = (message: string) => Response.json({ message }, { status: 400 });
