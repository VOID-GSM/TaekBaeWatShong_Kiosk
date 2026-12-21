import { env } from '@/lib/env';
import { useSessionStore } from '@/stores/session';
import type { ErrorResponse } from '@/types/api';

import { ApiError } from './error';
import { getKioskToken, invalidateKioskToken } from './kioskToken';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /**
   * QR 인증 후 받은 세션 토큰을 `X-Kiosk-Session` 헤더로 보낸다.
   * true 면 현재 세션 스토어의 토큰을, 문자열이면 그 토큰을 쓴다.
   */
  withSession?: boolean | string;
  signal?: AbortSignal;
};

const DEFAULT_ERROR_MESSAGE = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
const SESSION_EXPIRED_MESSAGE = '인증 시간이 지났습니다. QR 코드를 다시 인식해 주세요.';

/**
 * 택배왔숑 서버 호출. 키오스크 토큰을 자동으로 붙이고, 실패하면 {@link ApiError} 를 던진다.
 * - 키오스크 토큰이 만료돼 401 이 오면 한 번 다시 발급받아 재시도한다.
 * - 세션이 필요한 요청에서 401 이 오면 세션을 지운다.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401) {
    if (options.withSession) {
      // 사람 세션이 만료됨 → 세션을 지워 화면 가드가 QR 화면으로 돌려보내게 한다.
      useSessionStore.getState().clearSession();
      throw new ApiError(401, SESSION_EXPIRED_MESSAGE);
    }
    // 키오스크 토큰이 만료됨 → 한 번만 다시 발급받아 재시도한다.
    invalidateKioskToken();
    response = await send(path, options);
  }
  return parse<T>(response);
}

async function send(path: string, { method = 'GET', body, withSession, signal }: RequestOptions) {
  const headers = new Headers({ Accept: 'application/json' });
  headers.set('Authorization', `Bearer ${await getKioskToken()}`);

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (withSession) {
    const sessionToken =
      typeof withSession === 'string' ? withSession : useSessionStore.getState().session?.token;
    if (!sessionToken) {
      throw new ApiError(401, SESSION_EXPIRED_MESSAGE);
    }
    headers.set('X-Kiosk-Session', sessionToken);
  }

  try {
    return await fetch(`${env.apiUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, '서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.');
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ErrorResponse | null;
    throw new ApiError(response.status, data?.message ?? DEFAULT_ERROR_MESSAGE);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
