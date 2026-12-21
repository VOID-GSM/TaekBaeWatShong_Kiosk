'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { scanParcel } from '@/api/kiosk';
import { MOCK_INVOICES } from '@/api/mock';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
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
    <main className="wide:grid wide:grid-cols-[1fr_1.1fr] wide:grid-rows-[minmax(0,1fr)] wide:gap-6 wide:px-8 wide:pb-8 wide:min-h-0 flex flex-1 flex-col gap-4 px-4 pt-2 pb-6">
      <Card className="wide:min-h-0 wide:min-w-0 flex flex-col gap-4">
        <h2 className="text-heading font-bold">운송장 번호</h2>
        <InvoiceInput
          value={invoiceNumber}
          onChange={setInvoiceNumber}
          mockInvoices={[...MOCK_INVOICES.pending, ...MOCK_INVOICES.arrived.slice(0, 1)]}
        />
      </Card>

      <Card className="wide:min-h-0 wide:min-w-0 flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-heading font-bold">놓을 칸</h2>
          <p
            className={`text-body font-semibold ${zone ? 'text-brand-text' : 'text-ink-tertiary'}`}
          >
            {zone ? `${zone}구역 · ${describeZone(zone)}` : '택배를 놓을 칸을 눌러 주세요'}
          </p>
        </div>
        <div className="wide:flex-1 wide:min-h-0">
          <ShelfMap value={zone} onChange={setZone} />
        </div>

        <Button
          size="xl"
          className="short:h-15"
          fullWidth
          disabled={!canSubmit}
          onClick={() => zone && arrive.mutate({ invoiceNumber, zone })}
        >
          {arrive.isPending ? '등록하고 있어요' : '도착 등록'}
        </Button>

        <div className="bg-subtle short:min-h-16 short:py-2 flex min-h-20 shrink-0 items-center gap-4 rounded-lg p-3">
          {latest ? (
            <>
              <span className="bg-brand-soft text-brand-text flex size-14 shrink-0 flex-col items-center justify-center rounded-md">
                <span className="text-heading leading-none font-bold">{latest.zone ?? zone}</span>
                <span className="text-caption leading-none">구역</span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-lg truncate">
                  <b>{latest.ownerName || latest.alias}</b> 님 택배를 {latest.zone ?? zone}칸에 놓아
                  주세요
                </span>
                <span className="text-caption text-ink-secondary truncate tabular-nums">
                  {latest.deliveryCompany} · {maskInvoice(latest.invoiceNumber)}
                </span>
              </span>
              <span className="bg-brand-soft text-brand-text text-body shrink-0 rounded-full px-3 py-1 font-semibold">
                {registered.length}개 등록
              </span>
            </>
          ) : (
            <p className="text-body text-ink-tertiary px-2">등록한 택배가 여기에 표시돼요</p>
          )}
        </div>
      </Card>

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
