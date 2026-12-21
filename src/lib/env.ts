/** 브라우저에서 쓰는 환경 변수. 값은 .env.local 에 둔다 (.env.example 참고). */
export const env = {
  idleTimeoutSeconds: Number(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS ?? 60),
  /** true 면 서버 대신 목업 데이터를 쓴다 (서버 없이 화면을 확인할 때). */
  useMock: process.env.NEXT_PUBLIC_USE_MOCK === 'true',
} as const;
