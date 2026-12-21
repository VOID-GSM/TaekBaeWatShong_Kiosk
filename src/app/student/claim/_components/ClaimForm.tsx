'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { isApiError } from '@/api/error';
import { scanParcel } from '@/api/kiosk';
import { MOCK_INVOICES } from '@/api/mock';
import { Button } from '@/components/Button';
import { InvoiceInput, isValidInvoice } from '@/components/InvoiceInput';
import { ResultModal } from '@/components/ResultModal';
import { type ErrorCopy, toErrorCopy } from '@/lib/errorMessage';
import { useSessionStore } from '@/stores/session';
import type { ParcelResponse } from '@/types/api';

const STEPS = [
  '선반에서 내 택배를 꺼내요',
  '택배에 붙은 운송장 번호를 입력해요',
  '수령 처리를 눌러요',
];

/** 서버가 수령 처리 대신 다른 결과를 줬을 때 (QR 을 같이 보냈으므로 보통은 생기지 않는다) */
const NOT_CLAIMED: ErrorCopy = {
  title: '수령 처리가 되지 않았어요',
  description: '운송장 번호를 다시 확인해 주세요. 계속 안 되면 관리자에게 알려 주세요.',
};

type ClaimFormProps = { claimerQrToken: string };

export function ClaimForm({ claimerQrToken }: ClaimFormProps) {
  const router = useRouter();
  const clearSession = useSessionStore((state) => state.clearSession);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [claimed, setClaimed] = useState<ParcelResponse | null>(null);
  const [notice, setNotice] = useState<ErrorCopy | null>(null);

  const claim = useMutation({
    mutationFn: scanParcel,
    onSuccess: ({ action, parcel }) => {
      if (action === 'CLAIMED') setClaimed(parcel);
      else setNotice(NOT_CLAIMED);
    },
  });

  /** 수령 QR 은 한 번 쓰면 폐기되거나(성공) 만료돼(400) 다시 찍어야 한다. */
  const restartWithNewQr = () => {
    clearSession();
    router.replace('/student/scan');
  };
  // 세션은 메인에 도착하면 KioskSessionWatcher 가 지운다.
  const goHome = () => router.replace('/');

  const qrExpired = isApiError(claim.error) && claim.error.status === 400;
  const error =
    notice ??
    (claim.error &&
      toErrorCopy(claim.error, {
        400: {
          title: 'QR 시간이 지났어요',
          description: '앱에서 수령 QR을 새로 열어 다시 보여 주세요.',
        },
        403: {
          title: '가져갈 수 없는 택배예요',
          description: '택배 주인이나 주인이 지정한 대리 수령인만 가져갈 수 있어요.',
        },
        404: {
          title: '등록되지 않은 운송장이에요',
          description: '운송장 번호를 다시 확인해 주세요.',
        },
        409: { title: '수령할 수 없는 택배예요', description: claim.error.message },
      }));

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[1fr_1.1fr] gap-16 px-14 py-10 portrait:grid-cols-1 portrait:grid-rows-[auto_1fr] portrait:gap-10">
      <section className="flex flex-col justify-center gap-10">
        <h2 className="font-display text-6xl leading-tight">
          꺼낸 택배의 운송장 번호를 입력해 주세요
        </h2>
        <ol className="flex flex-col gap-6">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-5 text-3xl font-medium">
              <span className="bg-brand-soft text-brand-text font-display flex size-14 shrink-0 items-center justify-center rounded-full text-3xl">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="bg-subtle text-ink-secondary rounded-3xl px-8 py-6 text-2xl leading-snug">
          수령 QR 한 번에 택배 1개를 가져갈 수 있어요. 여러 개라면 하나씩 처리해 주세요.
        </p>
      </section>

      <section className="flex min-h-0 flex-col gap-5">
        <InvoiceInput
          value={invoiceNumber}
          onChange={setInvoiceNumber}
          mockInvoices={[...MOCK_INVOICES.arrived, MOCK_INVOICES.pending[0]]}
        />
        <Button
          size="xl"
          variant="dark"
          fullWidth
          disabled={!isValidInvoice(invoiceNumber) || claim.isPending}
          onClick={() => claim.mutate({ invoiceNumber, claimerQrToken })}
        >
          {claim.isPending ? '처리하고 있어요' : '수령 처리'}
        </Button>
      </section>

      {claimed && (
        <ResultModal
          type="success"
          title="수령 처리를 마쳤어요"
          description={`${claimed.ownerName ?? ''} 님의 ${claimed.alias} 택배예요. 다른 택배도 가져가려면 앱에서 새 수령 QR을 보여 주세요.`}
          actionLabel="처음으로"
          onAction={goHome}
          secondaryAction={{ label: '다른 택배 가져가기', onClick: restartWithNewQr }}
          autoCloseSeconds={15}
        />
      )}
      {error && (
        <ResultModal
          type="error"
          title={error.title}
          description={error.description}
          actionLabel={qrExpired ? 'QR 다시 보여 주기' : '다시 입력하기'}
          onAction={() => {
            if (qrExpired) return restartWithNewQr();
            setNotice(null);
            setInvoiceNumber('');
            claim.reset();
          }}
        />
      )}
    </main>
  );
}
