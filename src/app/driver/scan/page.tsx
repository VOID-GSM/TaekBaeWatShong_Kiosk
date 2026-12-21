'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { scanDriverQr } from '@/api/kiosk';
import { MOCK_DRIVER_QR } from '@/api/mock';
import { PageHeader } from '@/components/PageHeader';
import { ResultModal } from '@/components/ResultModal';
import { ScanScreen } from '@/components/ScanScreen';
import { toErrorCopy } from '@/lib/errorMessage';
import { useSessionStore } from '@/stores/session';

export default function DriverScanPage() {
  const router = useRouter();
  const startDriverSession = useSessionStore((state) => state.startDriverSession);

  const scan = useMutation({
    mutationFn: scanDriverQr,
    onSuccess: (response) => {
      startDriverSession(response);
      router.push('/driver/register');
    },
  });

  const error =
    scan.error &&
    toErrorCopy(scan.error, {
      404: {
        title: '등록되지 않은 QR이에요',
        description: '택배왔숑에서 발급한 기사님 QR 카드인지 확인해 주세요.',
      },
    });

  return (
    <>
      <PageHeader title="택배 등록" backHref="/" />
      <ScanScreen
        title="기사님 QR 카드를 보여 주세요"
        steps={['택배왔숑 기사님 QR 카드를 꺼내 주세요', '오른쪽 카메라에 QR을 비춰 주세요']}
        isPending={scan.isPending}
        onScan={(qrToken) => scan.mutate(qrToken)}
        mockScans={[
          { label: '기사님 QR 인식', qrToken: MOCK_DRIVER_QR },
          { label: '잘못된 QR', qrToken: 'invalid' },
        ]}
      />
      {error && (
        <ResultModal
          type="error"
          title={error.title}
          description={error.description}
          actionLabel="다시 인식하기"
          onAction={() => scan.reset()}
        />
      )}
    </>
  );
}
