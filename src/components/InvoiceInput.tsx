'use client';

import { useEffect, useState } from 'react';

import { useKeyboardScanner } from '@/hooks/useKeyboardScanner';
import { groupDigits } from '@/lib/format';

import { CameraScanner } from './CameraScanner';
import { Icon } from './Icon';
import { Keypad } from './Keypad';

const MAX_INVOICE_LENGTH = 14;

type InputMode = 'barcode' | 'keypad';

type InvoiceInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** 운송장 바코드를 읽었을 때 (카메라 또는 USB 스캐너). 번호는 숫자만 남겨서 넘긴다. */
  onScan: (invoiceNumber: string) => void;
  /** false 면 바코드를 읽어도 무시한다 (처리 중이거나 안내 창이 떠 있을 때). */
  scanEnabled: boolean;
};

/**
 * 운송장 번호 입력. 기본은 바코드 스캔(웹캠·USB 스캐너)이고, 바코드가 읽히지 않으면 숫자 키패드로 입력한다.
 * USB 스캐너는 어느 방식이든 늘 받는다. 입력칸은 앱 TextField 모양이다.
 */
export function InvoiceInput({ value, onChange, onScan, scanEnabled }: InvoiceInputProps) {
  const [mode, setMode] = useState<InputMode>('barcode');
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

  const placeholder =
    mode === 'barcode'
      ? '운송장 바코드를 카메라에 비춰 주세요'
      : '숫자를 눌러 운송장 번호를 입력해 주세요';

  return (
    <div className="wide:flex-1 wide:min-h-0 flex flex-col gap-3">
      <output
        aria-live="polite"
        className={`flex h-20 shrink-0 items-center rounded-md border bg-white px-5 tabular-nums ${
          notInvoice
            ? 'border-danger text-body-lg text-danger border-2 font-semibold'
            : value
              ? 'border-brand-strong text-number border-2 font-bold'
              : 'border-line text-body-lg text-ink-tertiary'
        }`}
      >
        {notInvoice
          ? '운송장 바코드가 아니에요. 다른 바코드를 비춰 주세요'
          : value
            ? groupDigits(value)
            : placeholder}
      </output>

      {mode === 'barcode' ? (
        <CameraScanner
          kind="barcode"
          enabled={scanEnabled}
          onDetect={handleScan}
          hint="운송장 바코드를 네모 안에 맞춰 주세요"
          className="wide:flex-1 wide:min-h-0 wide:aspect-auto aspect-[4/3] w-full"
        />
      ) : (
        <Keypad
          onDigit={(digit) => value.length < MAX_INVOICE_LENGTH && onChange(value + digit)}
          onBackspace={() => onChange(value.slice(0, -1))}
          onClear={() => onChange('')}
        />
      )}

      <button
        type="button"
        onClick={() => setMode(mode === 'barcode' ? 'keypad' : 'barcode')}
        className="pressable bg-neutral-soft text-body text-ink-secondary flex h-14 shrink-0 items-center justify-center gap-2 rounded-md font-semibold"
      >
        {mode === 'barcode' ? (
          '바코드가 안 읽히면 번호 직접 입력하기'
        ) : (
          <>
            <Icon name="scanBarcode" className="size-6" />
            바코드로 찍기
          </>
        )}
      </button>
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
