/** 브라우저에서 쓰는 환경 변수. 값은 .env.local 에 둔다 (.env.example 참고). */
export const env = {
  idleTimeoutSeconds: Number(process.env.NEXT_PUBLIC_IDLE_TIMEOUT_SECONDS ?? 60),
  /** false 면 음성 안내를 끈다 (라즈베리파이 쪽에서 안내음을 틀 때 등). */
  voiceEnabled: process.env.NEXT_PUBLIC_VOICE_ENABLED !== 'false',
} as const;
