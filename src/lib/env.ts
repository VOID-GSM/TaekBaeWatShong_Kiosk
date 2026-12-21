/** 브라우저에서 쓰는 환경 변수. 값은 .env.local 에 둔다 (.env.example 참고). */
export const env = {
  idleTimeoutSeconds: Number(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS ?? 60),
} as const;
