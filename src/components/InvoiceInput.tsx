'use client';

import { env } from '@/lib/env';
import { groupDigits } from '@/lib/format';

import { Keypad } from './Keypad';

const MAX_INVOICE_LENGTH = 14;

type InvoiceInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** 목업 모드에서만 보이는 운송장 버튼 */
  mockInvoices?: string[];
};

/** 운송장 번호 입력. 키보드가 없는 키오스크라서 숫자 키패드로 입력한다. 입력칸은 앱 TextField 모양이다. */
export function InvoiceInput({ value, onChange, mockInvoices = [] }: InvoiceInputProps) {
  return (
    <div className="wide:flex-1 wide:min-h-0 flex flex-col gap-3">
      <output
        aria-live="polite"
        className={`flex h-20 shrink-0 items-center rounded-md border bg-white px-5 tabular-nums ${
          value
            ? 'border-brand-strong text-number border-2 font-bold'
            : 'border-line text-body-lg text-ink-tertiary'
        }`}
      >
        {value ? groupDigits(value) : '숫자를 눌러 운송장 번호를 입력해 주세요'}
      </output>
      <Keypad
        onDigit={(digit) => value.length < MAX_INVOICE_LENGTH && onChange(value + digit)}
        onBackspace={() => onChange(value.slice(0, -1))}
        onClear={() => onChange('')}
      />
      {env.useMock && mockInvoices.length > 0 && (
        <div className="wide:flex-nowrap wide:overflow-x-auto flex shrink-0 flex-wrap items-center gap-1.5">
          <span className="text-caption text-ink-tertiary shrink-0 font-semibold">목업 운송장</span>
          {mockInvoices.map((invoice) => (
            <button
              key={invoice}
              type="button"
              onClick={() => onChange(invoice)}
              className="bg-subtle text-caption text-ink-secondary border-line shrink-0 rounded-full border px-3 py-1 tabular-nums"
            >
              {invoice}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 국내 택배사 운송장 번호는 10~14자리 숫자다. */
export const isValidInvoice = (value: string) => /^\d{10,14}$/.test(value);
