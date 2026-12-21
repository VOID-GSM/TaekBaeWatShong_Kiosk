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

/** 운송장 번호 입력. 키보드가 없는 키오스크라서 숫자 키패드로 입력한다. */
export function InvoiceInput({ value, onChange, mockInvoices = [] }: InvoiceInputProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <output
        aria-live="polite"
        className={`flex h-28 shrink-0 items-center rounded-3xl border-4 px-8 tabular-nums ${
          value
            ? 'border-ink text-5xl font-bold tracking-wide'
            : 'border-line text-ink-tertiary text-3xl'
        }`}
      >
        {value ? groupDigits(value) : '숫자를 눌러 입력해 주세요'}
      </output>
      <Keypad
        onDigit={(digit) => value.length < MAX_INVOICE_LENGTH && onChange(value + digit)}
        onBackspace={() => onChange(value.slice(0, -1))}
        onClear={() => onChange('')}
      />
      {env.useMock && mockInvoices.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-ink-tertiary text-lg font-bold">목업 운송장:</span>
          {mockInvoices.map((invoice) => (
            <button
              key={invoice}
              type="button"
              onClick={() => onChange(invoice)}
              className="bg-subtle text-ink-secondary rounded-xl px-3 py-2 text-lg tabular-nums"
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
