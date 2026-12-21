'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { scanParcel } from '@/api/kiosk';
import { MOCK_INVOICES } from '@/api/mock';
import { Button } from '@/components/Button';
import { InvoiceInput, isValidInvoice } from '@/components/InvoiceInput';
import { ResultModal } from '@/components/ResultModal';
import { ShelfMap } from '@/components/ShelfMap';
import { type ErrorCopy, toErrorCopy } from '@/lib/errorMessage';
import { maskInvoice } from '@/lib/format';
import { describeZone } from '@/lib/zone';
import type { ParcelResponse, Zone } from '@/types/api';

/** 이미 보관 중이라 도착 처리할 게 없을 때 (서버 action: CLAIMER_REQUIRED) */
const ALREADY_STORED: ErrorCopy = {
  title: '이미 보관 중인 택배예요',
  description: '도착 등록이 끝난 택배예요. 다른 택배의 운송장 번호를 입력해 주세요.',
};

export function RegisterForm() {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  // 기사님은 같은 구역에 여러 개를 놓는 경우가 많아, 등록 후에도 구역은 그대로 둔다.
  const [zone, setZone] = useState<Zone | null>(null);
  const [registered, setRegistered] = useState<ParcelResponse[]>([]);
  const [notice, setNotice] = useState<ErrorCopy | null>(null);

  const arrive = useMutation({
    mutationFn: scanParcel,
    onSuccess: ({ action, parcel }) => {
      if (action === 'ARRIVED') {
        setRegistered((list) => [parcel, ...list]);
        setInvoiceNumber('');
      } else {
        setNotice(ALREADY_STORED);
      }
    },
  });

  const canSubmit = isValidInvoice(invoiceNumber) && zone !== null && !arrive.isPending;
  const latest = registered[0];

  const error =
    notice ??
    (arrive.error &&
      toErrorCopy(arrive.error, {
        404: {
          title: '등록되지 않은 운송장이에요',
          description:
            '학생이 앱에서 먼저 등록한 택배만 도착 처리할 수 있어요. 번호를 다시 확인해 주세요.',
        },
        409: { title: '이미 가져간 택배예요', description: '수령이 끝난 택배예요.' },
      }));

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[1fr_1.15fr] gap-12 px-14 py-10 portrait:grid-cols-1 portrait:grid-rows-[auto_1fr]">
      <section className="flex min-h-0 flex-col gap-5">
        <h2 className="text-3xl font-bold">운송장 번호</h2>
        <InvoiceInput
          value={invoiceNumber}
          onChange={setInvoiceNumber}
          mockInvoices={[...MOCK_INVOICES.pending, ...MOCK_INVOICES.arrived.slice(0, 1)]}
        />
      </section>

      <section className="flex min-h-0 flex-col gap-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-3xl font-bold">놓을 칸</h2>
          <p className="text-ink-secondary text-2xl">
            {zone ? describeZone(zone) : '택배를 놓을 칸을 눌러 주세요'}
          </p>
        </div>
        <div className="min-h-0 flex-1">
          <ShelfMap mode="select" value={zone} onChange={setZone} />
        </div>

        <Button
          size="xl"
          fullWidth
          disabled={!canSubmit}
          onClick={() => zone && arrive.mutate({ invoiceNumber, zone })}
        >
          {arrive.isPending ? '등록하고 있어요' : '도착 등록'}
        </Button>

        <div className="bg-subtle flex h-24 shrink-0 items-center gap-6 rounded-3xl px-8">
          {latest ? (
            <>
              <span className="font-display bg-brand flex size-16 shrink-0 items-center justify-center rounded-2xl text-4xl">
                {latest.zone ?? zone}
              </span>
              <p className="min-w-0 flex-1 truncate text-2xl">
                <b>{latest.ownerName || latest.alias}</b> 님 택배를 {latest.zone ?? zone}칸에 놓아
                주세요
                <span className="text-ink-tertiary ml-3 tabular-nums">
                  {maskInvoice(latest.invoiceNumber)}
                </span>
              </p>
              <span className="text-ink-secondary shrink-0 text-2xl font-bold">
                {registered.length}개 등록
              </span>
            </>
          ) : (
            <p className="text-ink-tertiary text-2xl">등록한 택배가 여기에 표시돼요</p>
          )}
        </div>
      </section>

      {error && (
        <ResultModal
          type="error"
          title={error.title}
          description={error.description}
          actionLabel="다시 입력하기"
          onAction={() => {
            setNotice(null);
            setInvoiceNumber('');
            arrive.reset();
          }}
        />
      )}
    </main>
  );
}
