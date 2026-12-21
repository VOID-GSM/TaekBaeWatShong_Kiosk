'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isApiError } from '@/api/error';
import { claimByScan } from '@/api/kiosk';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InvoiceInput, isValidInvoice } from '@/components/InvoiceInput';
import { Mascot } from '@/components/Mascot';
import { ResultModal } from '@/components/ResultModal';
import { toErrorCopy } from '@/lib/errorMessage';
import { endKioskSession } from '@/lib/session';
import { playGreeting, playVoice, type VoiceLine } from '@/lib/voice';
import type { KioskSession } from '@/stores/session';
import type { ParcelResponse } from '@/types/api';

const STEPS = [
  '선반에서 내 택배를 꺼내요',
  '스캐너로 택배에 붙은 운송장 바코드를 찍어요',
  '바코드가 안 읽히면 번호를 눌러 입력해요',
];

/** 서버 오류에 맞는 음성 안내. 맞는 대본이 없으면 화면 안내만 한다. */
function errorVoice(error: Error): VoiceLine | null {
  if (!isApiError(error)) return null;
  switch (error.status) {
    case 401:
      // 세션이 끝나 QR 을 다시 보여 줘야 한다.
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

type ClaimFormProps = { session: KioskSession };

export function ClaimForm({ session }: ClaimFormProps) {
  const { sessionToken, claimerName, greetingId } = session;
  const router = useRouter();
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [claimed, setClaimed] = useState<ParcelResponse | null>(null);

  // QR 을 확인한 사람의 이름을 넣어 인사한다. 화면에 처음 들어왔을 때만 튼다.
  useEffect(() => {
    playGreeting(greetingId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const claim = useMutation({
    mutationFn: claimByScan,
    onSuccess: (parcel) => {
      setClaimed(parcel);
      playVoice('claim_done');
    },
    onError: (error) => {
      const line = errorVoice(error);
      if (line) playVoice(line);
    },
  });

  /** 세션이 끝났으면(401) 수령 QR 을 다시 보여 줘야 한다. */
  const restartWithNewQr = () => {
    endKioskSession();
    router.replace('/student/scan');
  };
  // 세션은 메인에 도착하면 KioskSessionWatcher 가 지운다.
  const goHome = () => router.replace('/');
  /** 세션이 이어지는 동안에는 QR 없이 다음 택배를 찍는다. */
  const scanNext = () => {
    setClaimed(null);
    setInvoiceNumber('');
    claim.reset();
  };

  const submit = (value: string) => claim.mutate({ invoiceNumber: value, sessionToken });
  const handleScan = (scanned: string) => {
    setInvoiceNumber(scanned);
    submit(scanned);
  };

  const sessionExpired = isApiError(claim.error) && claim.error.status === 401;
  const error =
    claim.error &&
    toErrorCopy(claim.error, {
      401: {
        title: '확인 시간이 지났어요',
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
    });

  return (
    <main className="wide:grid wide:grid-cols-[1fr_1.1fr] wide:grid-rows-[minmax(0,1fr)] wide:items-center wide:gap-10 wide:px-12 wide:pb-8 low:gap-3 low:pb-3 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-2 pb-6">
      <section className="wide:min-w-0 flex shrink-0 flex-col gap-5">
        <div className="flex items-end gap-4">
          <Mascot pose="sit" className="wide:w-36 low:hidden w-24 shrink-0" />
          <div className="low:pb-0 flex min-w-0 flex-col gap-1 pb-2">
            <p className="text-body-lg text-ink-secondary">
              어서오세요, <b className="text-brand-text">{claimerName}</b> 님
            </p>
            <h2 className="text-display font-bold">꺼낸 택배의 바코드를 찍어 주세요</h2>
          </div>
        </div>
        {/* 세로가 낮은 화면에서는 키패드를 크게 쓰도록 단계 안내를 숨긴다 (입력칸 문구와 음성이 같은 내용을 알려 준다). */}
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
          onClick={() => submit(invoiceNumber)}
        >
          {claim.isPending ? '처리하고 있어요' : '수령 처리'}
        </Button>
      </Card>

      {claimed && (
        <ResultModal
          type="success"
          title="수령 처리를 마쳤어요"
          description={`${claimed.ownerName ?? ''} 님의 ${claimed.alias} 택배예요. 다른 택배도 있으면 이어서 바코드를 찍어 주세요.`}
          actionLabel="처음으로"
          onAction={goHome}
          secondaryAction={{ label: '다른 택배 가져가기', onClick: scanNext }}
          autoCloseSeconds={15}
        />
      )}
      {error && (
        <ResultModal
          type="error"
          title={error.title}
          description={error.description}
          actionLabel={sessionExpired ? 'QR 다시 보여 주기' : '확인'}
          onAction={() => {
            if (sessionExpired) return restartWithNewQr();
            setInvoiceNumber('');
            claim.reset();
          }}
        />
      )}
    </main>
  );
}
