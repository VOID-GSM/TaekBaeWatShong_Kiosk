import { isApiError } from '@/api/error';

export type ErrorCopy = { title: string; description: string };

/** 처리 중 생긴 에러를 화면에 보여 줄 제목·설명으로 바꾼다. 상태 코드별 문구는 화면마다 넘긴다. */
export function toErrorCopy(
  error: unknown,
  byStatus: Partial<Record<number, ErrorCopy>> = {},
): ErrorCopy {
  if (isApiError(error)) {
    if (error.isNetworkError) {
      return {
        title: '서버에 연결되지 않아요',
        description: '잠시 후 다시 시도해 주세요. 계속 안 되면 관리자에게 알려 주세요.',
      };
    }
    const copy = byStatus[error.status];
    if (copy) return copy;
    return { title: '처리하지 못했어요', description: error.message };
  }
  return { title: '처리하지 못했어요', description: '잠시 후 다시 시도해 주세요.' };
}
