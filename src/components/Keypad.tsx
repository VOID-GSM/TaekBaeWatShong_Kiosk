'use client';

import { Icon } from './Icon';

type KeypadProps = {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
};

const keyClass =
  'pressable flex min-h-14 wide:min-h-0 items-center justify-center rounded-md font-semibold';

/** 키보드가 없는 키오스크용 숫자 키패드. */
export function Keypad({ onDigit, onBackspace, onClear }: KeypadProps) {
  return (
    <div className="wide:flex-1 wide:min-h-0 grid grid-cols-3 grid-rows-4 gap-2">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
        <button
          key={digit}
          type="button"
          onClick={() => onDigit(digit)}
          className={`${keyClass} bg-neutral-soft text-title tabular-nums`}
        >
          {digit}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className={`${keyClass} text-body text-ink-secondary`}
      >
        전체 지우기
      </button>
      <button
        type="button"
        onClick={() => onDigit('0')}
        className={`${keyClass} bg-neutral-soft text-title tabular-nums`}
      >
        0
      </button>
      <button
        type="button"
        onClick={onBackspace}
        aria-label="한 글자 지우기"
        className={`${keyClass} text-ink-secondary`}
      >
        <Icon name="backspace" className="size-8" />
      </button>
    </div>
  );
}
