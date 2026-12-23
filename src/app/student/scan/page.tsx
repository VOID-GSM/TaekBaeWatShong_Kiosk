'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isApiError } from '@/api/error';
import { scanClaimer } from '@/api/kiosk';
import { PageHeader } from '@/components/PageHeader';
import { ResultModal } from '@/components/ResultModal';
import { ScanScreen } from '@/components/ScanScreen';
import { useVoiceOnMount } from '@/hooks/useVoiceOnMount';
import { toErrorCopy } from '@/lib/errorMessage';
import { playVoice } from '@/lib/voice';
import { useSessionStore } from '@/stores/session';

/** 수령 QR 값은 UUID 다. 운송장 바코드를 여기서 찍어도 QR 로 착각하지 않게 모양을 확인한다. */
const QR_TOKEN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * 학생 수령 QR 인식. 서버가 QR 을 확인해 가져가는 사람의 세션을 열고 이름을 알려 준다.
 * QR 은 이때 폐기되므로, 세션이 이어지는 동안에는 택배가 여러 개여도 QR 을 다시 보여 주지 않는다.
 */
export default function StudentScanPage() {
  const router = useRouter();
  const startStudentSession = useSessionStore((state) => state.startStudentSession);
  const [isWrongCode, setIsWrongCode] = useState(false);
  useVoiceOnMount('qr_guide');

  useEffect(() => {
    if (!isWrongCode) return;
    const timer = window.setTimeout(() => setIsWrongCode(false), 3000);
    return () => window.clearTimeout(timer);
  }, [isWrongCode]);

  const scan = useMutation({
    mutationFn: scanClaimer,
    onSuccess: ({ sessionToken, claimer, greetingId }) => {
      startStudentSession({ sessionToken, claimerName: claimer.name, greetingId });
      router.push('/student/claim');
    },
    onError: (error) => {
      if (isApiError(error) && error.status === 400) playVoice('qr_fail');
    },
  });

  const error =
    scan.error &&
    toErrorCopy(scan.error, {
      400: {
        title: 'QR을 확인하지 못했어요',
        description: '시간이 지났거나 이미 쓴 QR이에요. 앱에서 수령 QR을 새로 띄워 주세요.',
      },
    });

  return (
    <>
      <PageHeader title="택배 회수" backHref="/" />
      <ScanScreen
        title={
          isWrongCode
            ? '수령 QR이 아니에요. 앱의 QR을 보여 주세요'
            : '앱에서 내 수령 QR을 보여 주세요'
        }
        steps={[
          {
            title: '택배왔숑 앱을 열어 주세요',
            detail: '내 학생 계정으로 로그인해 주세요.',
          },
          {
            title: '내 수령 QR을 띄워 주세요',
            detail: 'QR로 택배를 가져가는 사람이 누구인지 확인해요.',
          },
          {
            title: '휴대폰 화면을 카메라에 비춰 주세요',
            detail: 'QR이 네모 안에 들어오면 저절로 인식돼요.',
          },
          {
            title: '가져갈 택배의 바코드를 찍어 주세요',
            detail: '어떤 택배인지는 다음 화면에서 운송장 바코드로 확인해요.',
          },
        ]}
        tip="화면 밝기를 높이면 더 잘 읽혀요."
        // 성공한 뒤 화면을 옮기는 사이에 같은 QR 을 또 보내지 않게 계속 멈춰 둔다.
        isPending={scan.isPending || scan.isSuccess}
        paused={Boolean(error)}
        onScan={(qrToken) => {
          // 운송장 바코드처럼 QR 모양이 아니면 서버에 보내지 않는다 (보내면 QR 이 아닌 값으로 400 이 난다).
          if (!QR_TOKEN.test(qrToken)) return setIsWrongCode(true);
          scan.mutate({ qrToken });
        }}
      />
      {error && (
        <ResultModal
          type="error"
          title={error.title}
          description={error.description}
          actionLabel="다시 찍기"
          onAction={() => scan.reset()}
        />
      )}
    </>
  );
}
