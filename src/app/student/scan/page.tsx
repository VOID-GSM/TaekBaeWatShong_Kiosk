'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { scanStudentQr } from '@/api/kiosk';
import { MOCK_EMPTY_STUDENT_QR, MOCK_STUDENT_QR } from '@/api/mock';
import { PageHeader } from '@/components/PageHeader';
import { ResultModal } from '@/components/ResultModal';
import { ScanScreen } from '@/components/ScanScreen';
import { toErrorCopy } from '@/lib/errorMessage';
import { useSessionStore } from '@/stores/session';

export default function StudentScanPage() {
  const router = useRouter();
  const startStudentSession = useSessionStore((state) => state.startStudentSession);

  const scan = useMutation({
    mutationFn: scanStudentQr,
    onSuccess: (response) => {
      startStudentSession(response);
      router.push('/student/claim');
    },
  });

  const error =
    scan.error &&
    toErrorCopy(scan.error, {
      404: {
        title: 'QR을 확인하지 못했어요',
        description: '앱의 내 QR 화면을 새로 열어서 다시 보여 주세요.',
      },
      410: {
        title: 'QR 시간이 지났어요',
        description: '앱에서 새 QR이 나오면 다시 보여 주세요.',
      },
    });

  return (
    <>
      <PageHeader title="택배 회수" backHref="/" />
      <ScanScreen
        title="앱에서 내 QR을 보여 주세요"
        steps={['택배왔숑 앱에서 내 QR을 열어 주세요', '오른쪽 카메라에 휴대폰 화면을 비춰 주세요']}
        isPending={scan.isPending}
        onScan={(qrToken) => scan.mutate(qrToken)}
        mockScans={[
          { label: '홍길동 (택배 2개)', qrToken: MOCK_STUDENT_QR },
          { label: '김하늘 (택배 없음)', qrToken: MOCK_EMPTY_STUDENT_QR },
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
