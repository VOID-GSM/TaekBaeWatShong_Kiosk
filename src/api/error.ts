/** 서버가 실패 응답을 줬거나 서버에 닿지 못했을 때 던지는 에러. */
export class ApiError extends Error {
  /** HTTP 상태 코드. 네트워크 오류면 0 */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
