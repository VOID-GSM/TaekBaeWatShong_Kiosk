'use client';

import { useEffect, useState } from 'react';

import { useKeyboardScanner } from '@/hooks/useKeyboardScanner';
import { groupDigits } from '@/lib/format';

import { Keypad } from './Keypad';

const MAX_INVOICE_LENGTH = 14;

type InvoiceInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** 운송장 바코드를 읽었을 때 (USB 스캐너). 번호는 숫자만 남겨서 넘긴다. */
  onScan: (invoiceNumber: string) => void;
  /** false 면 바코드를 읽어도 무시한다 (처리 중이거나 안내 창이 떠 있을 때). */
  scanEnabled: boolean;
};

/**
 * 운송장 번호 입력. USB 스캐너로 바코드를 찍고, 읽히지 않으면 숫자 키패드로 입력한다.
 * 카메라로는 받지 않는다(키오스크 카메라는 초점이 고정이라 가는 운송장 바코드를 못 읽는다). 입력칸은 앱 TextField 모양이다.
 */
export function InvoiceInput({ value, onChange, onScan, scanEnabled }: InvoiceInputProps) {
  const [notInvoice, setNotInvoice] = useState(false);

  useEffect(() => {
    if (!notInvoice) return;
    const timer = window.setTimeout(() => setNotInvoice(false), 3000);
    return () => window.clearTimeout(timer);
  }, [notInvoice]);

  const handleScan = (text: string) => {
    const invoiceNumber = toInvoiceNumber(text);
    if (!invoiceNumber) return setNotInvoice(true);
    setNotInvoice(false);
    onScan(invoiceNumber);
  };

  useKeyboardScanner({ enabled: scanEnabled, onScan: handleScan, minLength: 8 });

  return (
    <div className="low:gap-2 flex flex-1 flex-col gap-3">
      <output
        aria-live="polite"
        className={`low:h-12 flex h-20 shrink-0 items-center rounded-md border bg-white px-5 tabular-nums ${
          notInvoice
            ? 'border-danger text-body-lg text-danger border-2 font-semibold'
            : value
              ? 'border-brand-strong text-number border-2 font-bold'
              : 'border-line text-body-lg text-ink-tertiary'
        }`}
      >
        {notInvoice
          ? '운송장 바코드가 아니에요. 다른 바코드를 찍어 주세요'
          : value
            ? groupDigits(value)
            : '스캐너로 운송장 바코드를 찍어 주세요'}
      </output>

      <Keypad
        onDigit={(digit) => value.length < MAX_INVOICE_LENGTH && onChange(value + digit)}
        onBackspace={() => onChange(value.slice(0, -1))}
        onClear={() => onChange('')}
      />
    </div>
  );
}

/** 국내 택배사 운송장 번호는 10~14자리 숫자다. */
export const isValidInvoice = (value: string) => /^\d{10,14}$/.test(value);

/** 바코드 값에서 공백·하이픈을 지운 운송장 번호. 운송장 번호가 아니면 null. */
function toInvoiceNumber(text: string) {
  const digits = text.replace(/[\s\-‐-―]/g, '');
  return isValidInvoice(digits) ? digits : null;
}
