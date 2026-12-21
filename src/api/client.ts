import type { ErrorResponse } from '@/types/api';

import { ApiError } from './error';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** 수령 QR 확인으로 받은 사람 세션 토큰. X-Kiosk-Session 헤더로 보낸다. */
  sessionToken?: string;
  signal?: AbortSignal;
};

const DEFAULT_MESSAGES: Record<number, string> = {
  401: '키오스크 인증에 실패했습니다. 관리자에게 알려 주세요.',
  403: '이 작업을 할 권한이 없습니다.',
};
const FALLBACK_MESSAGE = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';

/**
 * 키오스크 API 호출. 브라우저는 택배왔숑 서버를 직접 부르지 않고,
 * Next.js 서버의 `/api/kiosk/*` 가 키오스크 계정 토큰을 붙여 대신 호출한다.
 * 실패하면 {@link ApiError} 를 던진다.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, sessionToken, signal } = options;

  let response: Response;
  try {
    response = await fetch(`/api/kiosk${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(sessionToken ? { 'X-Kiosk-Session': sessionToken } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, '서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.');
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ErrorResponse | null;
    // 프록시가 서버에 닿지 못하면 502 를 준다.
    if (response.status === 502) throw new ApiError(0, data?.message ?? FALLBACK_MESSAGE);
    throw new ApiError(
      response.status,
      data?.message ?? DEFAULT_MESSAGES[response.status] ?? FALLBACK_MESSAGE,
    );
  }
  // 세션 종료(204)처럼 본문이 없는 응답
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
