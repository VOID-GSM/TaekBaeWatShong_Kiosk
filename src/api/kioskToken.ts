import type { KioskTokenResponse } from '@/types/api';

import { ApiError } from './error';

/** 만료 이 시간 전에 미리 다시 발급받는다. */
const REFRESH_MARGIN_MS = 60_000;

let cached: { token: string; expiresAt: number } | null = null;
let pending: Promise<string> | null = null;

/**
 * 키오스크 토큰을 돌려준다. 없거나 곧 만료되면 새로 발급받는다.
 * 기기 키는 브라우저에 두지 않고, Next.js 서버의 `/api/kiosk-token` 이 대신 발급받는다.
 */
export async function getKioskToken(): Promise<string> {
  if (cached && cached.expiresAt - REFRESH_MARGIN_MS > Date.now()) {
    return cached.token;
  }
  // 동시에 여러 요청이 와도 발급은 한 번만 한다.
  pending ??= issueKioskToken().finally(() => {
    pending = null;
  });
  return pending;
}

/** 서버가 401 을 주면 캐시를 버리고 다음 요청에서 다시 발급받게 한다. */
export function invalidateKioskToken() {
  cached = null;
}

async function issueKioskToken(): Promise<string> {
  let response: Response;
  try {
    response = await fetch('/api/kiosk-token', { method: 'POST', cache: 'no-store' });
  } catch {
    throw new ApiError(0, '키오스크 인증 서버에 연결할 수 없습니다.');
  }
  if (!response.ok) {
    throw new ApiError(response.status, '키오스크 인증에 실패했습니다. 관리자에게 문의해 주세요.');
  }
  const data = (await response.json()) as KioskTokenResponse;
  cached = { token: data.accessToken, expiresAt: Date.now() + data.expiresIn * 1000 };
  return data.accessToken;
}
