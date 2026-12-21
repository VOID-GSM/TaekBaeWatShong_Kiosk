'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';

import { arriveParcel } from '@/api/kiosk';
import { MOCK_PENDING_INVOICES } from '@/api/mock';
import { Button } from '@/components/Button';
import { Keypad } from '@/components/Keypad';
import { ResultModal } from '@/components/ResultModal';
import { ShelfMap } from '@/components/ShelfMap';
import { env } from '@/lib/env';
import { toErrorCopy } from '@/lib/errorMessage';
import { groupDigits, maskInvoice } from '@/lib/format';
import { describeZone } from '@/lib/zone';
import type { ParcelArriveResponse, Zone } from '@/types/api';

const MAX_INVOICE_LENGTH = 14;

/** 국내 택배사 운송장 번호는 10~14자리 숫자다. */
const arriveSchema = z.object({
  invoiceNumber: z.string().regex(/^\d{10,14}$/),
  zone: z.enum(['A', 'B', 'C', 'D', 'E', 'F']),
});

export function RegisterForm() {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  // 기사님은 같은 구역에 여러 개를 놓는 경우가 많아, 등록 후에도 구역은 그대로 둔다.
  const [zone, setZone] = useState<Zone | null>(null);
  const [registered, setRegistered] = useState<ParcelArriveResponse[]>([]);

  const arrive = useMutation({
    mutationFn: arriveParcel,
    onSuccess: (parcel) => {
      setRegistered((list) => [parcel, ...list]);
      setInvoiceNumber('');
    },
  });

  const parsed = arriveSchema.safeParse({ invoiceNumber, zone });
  const latest = registered[0];

  const error =
    arrive.error &&
    toErrorCopy(arrive.error, {
      404: {
        title: '등록되지 않은 운송장이에요',
        description:
          '학생이 앱에서 먼저 등록한 택배만 도착 처리할 수 있어요. 번호를 다시 확인해 주세요.',
      },
      409: {
        title: '이미 도착 처리된 택배예요',
        description: '같은 택배를 두 번 등록하지 않았는지 확인해 주세요.',
      },
    });

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[1fr_1.15fr] gap-12 px-14 py-10 portrait:grid-cols-1 portrait:grid-rows-[auto_1fr]">
      {/* 운송장 번호 */}
      <section className="flex min-h-0 flex-col gap-5">
        <h2 className="text-3xl font-bold">운송장 번호</h2>
        <output
          aria-live="polite"
          className={`flex h-28 items-center rounded-3xl border-4 px-8 tabular-nums ${
            invoiceNumber
              ? 'border-ink text-5xl font-bold tracking-wide'
              : 'border-line text-ink-tertiary text-3xl'
          }`}
        >
          {invoiceNumber ? groupDigits(invoiceNumber) : '숫자를 눌러 입력해 주세요'}
        </output>
        <Keypad
          onDigit={(digit) =>
            setInvoiceNumber((value) => (value.length < MAX_INVOICE_LENGTH ? value + digit : value))
          }
          onBackspace={() => setInvoiceNumber((value) => value.slice(0, -1))}
          onClear={() => setInvoiceNumber('')}
        />
        {env.useMock && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-ink-tertiary text-lg font-bold">목업 운송장:</span>
            {MOCK_PENDING_INVOICES.map((invoice) => (
              <button
                key={invoice}
                type="button"
                onClick={() => setInvoiceNumber(invoice)}
                className="bg-subtle text-ink-secondary rounded-xl px-3 py-2 text-lg tabular-nums"
              >
                {invoice}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 보관 구역 + 결과 */}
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
          disabled={!parsed.success || arrive.isPending}
          onClick={() => parsed.success && arrive.mutate(parsed.data)}
        >
          {arrive.isPending ? '등록하고 있어요' : '도착 등록'}
        </Button>

        <div className="bg-subtle flex h-24 shrink-0 items-center gap-6 rounded-3xl px-8">
          {latest ? (
            <>
              <span className="font-display bg-brand flex size-16 shrink-0 items-center justify-center rounded-2xl text-4xl">
                {latest.zone}
              </span>
              <p className="min-w-0 flex-1 truncate text-2xl">
                <b>{latest.ownerName || latest.alias}</b> 님 택배를 {latest.zone}칸에 놓아 주세요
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
          onAction={() => arrive.reset()}
        />
      )}
    </main>
  );
}
