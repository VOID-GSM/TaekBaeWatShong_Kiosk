/** 클라이언트에서 쓰는 환경 변수. 값은 .env.local 에 둔다 (.env.example 참고). */
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080',
  idleTimeoutSeconds: Number(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS ?? 60),
} as const;
