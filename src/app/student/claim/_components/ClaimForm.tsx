'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { isApiError } from '@/api/error';
import { scanParcel } from '@/api/kiosk';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InvoiceInput, isValidInvoice } from '@/components/InvoiceInput';
import { Mascot } from '@/components/Mascot';
import { ResultModal } from '@/components/ResultModal';
import { useVoiceOnMount } from '@/hooks/useVoiceOnMount';
import { type ErrorCopy, toErrorCopy } from '@/lib/errorMessage';
import { playVoice, type VoiceLine } from '@/lib/voice';
import { useSessionStore } from '@/stores/session';
import type { ParcelResponse } from '@/types/api';

const STEPS = [
  '선반에서 내 택배를 꺼내요',
  '택배에 붙은 운송장 바코드를 카메라에 비춰요',
  '바코드가 읽히면 바로 수령 처리돼요',
];

/** 서버가 수령 처리 대신 다른 결과를 줬을 때 (QR 을 같이 보냈으므로 보통은 생기지 않는다) */
const NOT_CLAIMED: ErrorCopy = {
  title: '수령 처리가 되지 않았어요',
  description: '운송장 번호를 다시 확인해 주세요. 계속 안 되면 관리자에게 알려 주세요.',
};

/** 서버 오류에 맞는 음성 안내. 맞는 대본이 없으면 화면 안내만 한다. */
function errorVoice(error: Error): VoiceLine | null {
  if (!isApiError(error)) return null;
  switch (error.status) {
    case 400:
      return 'qr_fail';
    case 403:
      return 'not_owner';
    case 404:
      return 'not_found';
    case 409:
      // 409 는 이미 수령한 택배와 도착 처리 전인 택배 둘 다라서, 이미 수령한 경우만 읽는다.
      return error.message.includes('이미') ? 'already' : null;
    default:
      return null;
  }
}

type ClaimFormProps = { claimerQrToken: string };

export function ClaimForm({ claimerQrToken }: ClaimFormProps) {
  const router = useRouter();
  const clearSession = useSessionStore((state) => state.clearSession);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [claimed, setClaimed] = useState<ParcelResponse | null>(null);
  const [notice, setNotice] = useState<ErrorCopy | null>(null);

  useVoiceOnMount('qr_ok');

  const claim = useMutation({
    mutationFn: scanParcel,
    onSuccess: ({ action, parcel }) => {
      if (action === 'CLAIMED') {
        setClaimed(parcel);
        playVoice('claim_done');
      } else setNotice(NOT_CLAIMED);
    },
    onError: (error) => {
      const line = errorVoice(error);
      if (line) playVoice(line);
    },
  });

  /** 수령 QR 은 한 번 쓰면 폐기되거나(성공) 만료돼(400) 다시 찍어야 한다. */
  const restartWithNewQr = () => {
    clearSession();
    router.replace('/student/scan');
  };
  // 세션은 메인에 도착하면 KioskSessionWatcher 가 지운다.
  const goHome = () => router.replace('/');

  const handleScan = (scanned: string) => {
    setInvoiceNumber(scanned);
    claim.mutate({ invoiceNumber: scanned, claimerQrToken });
  };

  const qrExpired = isApiError(claim.error) && claim.error.status === 400;
  const error =
    notice ??
    (claim.error &&
      toErrorCopy(claim.error, {
        400: {
          title: 'QR 시간이 지났어요',
          description: '앱에서 수령 QR을 다시 띄워 보여 주세요.',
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
    <main className="wide:grid wide:grid-cols-[1fr_1.1fr] wide:grid-rows-[minmax(0,1fr)] wide:items-center wide:gap-10 wide:px-12 wide:pb-8 low:gap-3 low:pb-3 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-2 pb-6">
      <section className="wide:min-w-0 flex shrink-0 flex-col gap-5">
        <div className="flex items-end gap-4">
          <Mascot pose="sit" className="wide:w-36 low:hidden w-24 shrink-0" />
          <h2 className="text-display low:pb-0 pb-2 font-bold">꺼낸 택배의 바코드를 찍어 주세요</h2>
        </div>
        {/* 세로가 낮은 화면에서는 카메라를 크게 쓰도록 단계 안내를 숨긴다 (카메라 안내 문구와 음성이 같은 내용을 알려 준다). */}
        <Card className="cramped:hidden flex flex-col gap-4">
          <ol className="flex flex-col gap-4">
            {STEPS.map((step, index) => (
              <li key={step} className="text-body-lg flex items-center gap-4">
                <span className="bg-brand-soft text-brand-text text-body flex size-10 shrink-0 items-center justify-center rounded-full font-bold">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <Card className="wide:h-full wide:min-h-0 wide:min-w-0 low:gap-2 low:p-3 flex flex-1 flex-col gap-4">
        <InvoiceInput
          value={invoiceNumber}
          onChange={setInvoiceNumber}
          onScan={handleScan}
          scanEnabled={!claim.isPending && !claimed && !error}
        />
        <Button
          size="xl"
          fullWidth
          className="low:h-12"
          disabled={!isValidInvoice(invoiceNumber) || claim.isPending}
          onClick={() => claim.mutate({ invoiceNumber, claimerQrToken })}
        >
          {claim.isPending ? '처리하고 있어요' : '수령 처리'}
        </Button>
      </Card>

      {claimed && (
        <ResultModal
          type="success"
          title="수령 처리를 마쳤어요"
          description={`${claimed.ownerName ?? ''} 님의 ${claimed.alias} 택배예요. 다른 택배도 가져가려면 앱에서 수령 QR을 다시 보여 주세요.`}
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
          actionLabel={qrExpired ? 'QR 다시 보여 주기' : '확인'}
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
