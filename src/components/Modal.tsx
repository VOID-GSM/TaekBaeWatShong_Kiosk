import type { ReactNode } from 'react';

type ModalProps = {
  children: ReactNode;
  /** 스크린 리더용 제목 id */
  labelledBy?: string;
};

/** 키오스크용 모달. 바깥을 눌러도 닫히지 않고, 버튼으로만 닫는다. */
export function Modal({ children, labelledBy }: ModalProps) {
  return (
    <div className="bg-ink/45 fixed inset-0 z-50 flex items-center justify-center p-10">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="flex w-full max-w-3xl flex-col items-center gap-8 rounded-[2.5rem] bg-white p-14 text-center shadow-xl"
      >
        {children}
      </div>
    </div>
  );
}
