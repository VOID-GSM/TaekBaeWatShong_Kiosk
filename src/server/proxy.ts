import {
  BackendAuthError,
  BackendConfigError,
  type BackendRequest,
  callBackend,
  KIOSK_SESSION_HEADER,
} from './backend';

type ProxyOptions = BackendRequest & {
  /** 성공 응답 본문(JSON)을 브라우저에 주기 전에 바꾼다. 없으면 그대로 준다. */
  transform?: (data: unknown) => unknown;
};

/** route handler 에서 서버 응답을 상태 코드·본문 그대로 브라우저에 돌려준다. */
export async function proxyToBackend(path: string, { transform, ...init }: ProxyOptions) {
  try {
    const response = await callBackend(path, init);
    let text = await response.text();
    if (transform && response.ok && text) text = JSON.stringify(transform(JSON.parse(text)));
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

/** 브라우저가 보낸 사람 세션 토큰. 서버와 같은 헤더 이름으로 받는다. */
export const sessionTokenOf = (request: Request) => request.headers.get(KIOSK_SESSION_HEADER);
