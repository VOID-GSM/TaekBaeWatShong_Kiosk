/**
 * Next.js 서버에서만 쓰는 택배왔숑 서버 클라이언트. (브라우저 번들에 들어가지 않게 route handler 에서만 import 한다.)
 *
 * 키오스크 계정(ADMIN + adminType KIOSK)으로 로그인해 받은 토큰을 서버 메모리에 두고 요청마다 붙인다.
 * 토큰이 만료되면(302 또는 401) refresh token 으로 재발급하고, 그것도 실패하면 다시 로그인한다.
 */

type Tokens = { token: string; refreshToken: string };

/** 환경 변수가 없을 때 */
export class BackendConfigError extends Error {}
/** 키오스크 계정으로 로그인하지 못했을 때 (계정 정보가 틀렸거나 KIOSK 계정이 아님) */
export class BackendAuthError extends Error {}

let tokens: Tokens | null = null;
let renewing: Promise<Tokens> | null = null;

function config() {
  const apiUrl = process.env.API_URL;
  const email = process.env.KIOSK_EMAIL;
  const password = process.env.KIOSK_PASSWORD;
  if (!apiUrl || !email || !password) {
    throw new BackendConfigError('API_URL, KIOSK_EMAIL, KIOSK_PASSWORD 환경 변수를 확인해 주세요.');
  }
  return { apiUrl: apiUrl.replace(/\/$/, ''), email, password };
}

async function requestTokens(path: string, body: unknown): Promise<Tokens | null> {
  const response = await fetch(`${config().apiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    console.error(`[backend] ${path} 실패 (${response.status})`);
    return null;
  }
  return (await response.json()) as Tokens;
}

async function login(): Promise<Tokens> {
  const { email, password } = config();
  const result = await requestTokens('/auth/email/admin/login', { email, password });
  if (!result) throw new BackendAuthError('키오스크 계정으로 로그인하지 못했습니다.');
  return result;
}

/** refresh 를 먼저 시도하고, 안 되면 다시 로그인한다. 동시에 여러 요청이 와도 한 번만 한다. */
function renewTokens(): Promise<Tokens> {
  renewing ??= (async () => {
    const refreshed = tokens
      ? await requestTokens('/auth/refresh', { refreshToken: tokens.refreshToken })
      : null;
    tokens = refreshed ?? (await login());
    return tokens;
  })().finally(() => {
    renewing = null;
  });
  return renewing;
}

async function getToken() {
  if (tokens) return tokens.token;
  return (await renewTokens()).token;
}

const isAuthFailure = (response: Response) =>
  response.status === 401 || (response.status >= 300 && response.status < 400);

/** 수령 QR 확인으로 받은 사람 세션 토큰을 담는 헤더. 서버와 같은 이름을 쓴다. */
export const KIOSK_SESSION_HEADER = 'X-Kiosk-Session';

export type BackendRequest = {
  method: string;
  body?: unknown;
  /** 사람 세션이 필요한 API 면 세션 토큰 */
  sessionToken?: string | null;
};

/** 키오스크 토큰을 붙여 서버를 호출한다. 토큰이 만료됐으면 한 번 재발급해 다시 보낸다. */
export async function callBackend(
  path: string,
  { method, body, sessionToken }: BackendRequest,
): Promise<Response> {
  const { apiUrl } = config();
  const send = async (token: string) =>
    fetch(`${apiUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(sessionToken ? { [KIOSK_SESSION_HEADER]: sessionToken } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      // 토큰이 만료되면 서버가 로그인 페이지로 302 를 주므로 따라가지 않고 직접 처리한다.
      redirect: 'manual',
    });

  let response = await send(await getToken());
  if (isAuthFailure(response)) {
    response = await send((await renewTokens()).token);
  }
  // 새 토큰으로도 401 인데 사람 세션을 보냈다면, 키오스크 토큰이 아니라 세션이 만료된 것이다. 서버 응답을 그대로 넘긴다.
  if (response.status === 401 && sessionToken) return response;
  if (isAuthFailure(response)) {
    return Response.json({ message: '키오스크 인증에 실패했습니다.' }, { status: 401 });
  }
  return response;
}
