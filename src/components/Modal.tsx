import type { ReactNode } from 'react';

type ModalProps = {
  children: ReactNode;
  /** 스크린 리더용 제목 id */
  labelledBy?: string;
  /** 창 틀에 더할 클래스 (예: 넓은 화면에서 창 너비 늘리기) */
  className?: string;
};

/** 키오스크용 모달. 바깥을 눌러도 닫히지 않고, 버튼으로만 닫는다. 좁은 화면에서는 아래에서 올라온 시트 모양이다. */
export function Modal({ children, labelledBy, className = '' }: ModalProps) {
  return (
    <div className="bg-ink/45 wide:items-center wide:p-10 low:sm:p-3 fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`shadow-floating flex max-h-full w-full max-w-160 flex-col items-center gap-5 overflow-y-auto rounded-t-2xl bg-white px-6 pt-8 pb-6 text-center sm:rounded-2xl sm:p-10 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
