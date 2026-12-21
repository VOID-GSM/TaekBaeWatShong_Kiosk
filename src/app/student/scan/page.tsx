'use client';

import { useRouter } from 'next/navigation';

import { MOCK_STUDENTS, mockClaimQr } from '@/api/mock';
import { PageHeader } from '@/components/PageHeader';
import { ScanScreen } from '@/components/ScanScreen';
import { useSessionStore } from '@/stores/session';

/**
 * 학생 수령 QR 인식. 서버에 QR 만 확인하는 API 가 없어서 여기서는 QR 값만 기억하고,
 * 다음 화면에서 운송장 번호와 함께 보낼 때 서버가 확인한다.
 */
export default function StudentScanPage() {
  const router = useRouter();
  const startStudentSession = useSessionStore((state) => state.startStudentSession);

  return (
    <>
      <PageHeader title="택배 회수" backHref="/" />
      <ScanScreen
        title="앱에서 수령 QR을 보여 주세요"
        steps={[
          '택배왔숑 앱에서 수령 QR을 열어 주세요',
          '오른쪽 카메라에 휴대폰 화면을 비춰 주세요',
        ]}
        isPending={false}
        onScan={(qrToken) => {
          startStudentSession(qrToken);
          router.push('/student/claim');
        }}
        mockScans={[
          ...MOCK_STUDENTS.map(({ userId, name }) => ({
            label: `${name} 수령 QR`,
            qrToken: () => mockClaimQr(userId),
          })),
          { label: '만료된 QR', qrToken: 'invalid' },
        ]}
      />
    </>
  );
}
