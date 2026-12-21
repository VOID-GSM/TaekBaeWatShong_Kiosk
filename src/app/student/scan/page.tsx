'use client';

import { useRouter } from 'next/navigation';

import { PageHeader } from '@/components/PageHeader';
import { ScanScreen } from '@/components/ScanScreen';
import { useVoiceOnMount } from '@/hooks/useVoiceOnMount';
import { useSessionStore } from '@/stores/session';

/**
 * 학생 수령 QR 인식. QR 로 택배를 가져가는 학생이 누구인지 확인한다.
 * 서버에 QR 만 확인하는 API 가 없어서 여기서는 QR 값만 기억하고,
 * 다음 화면에서 운송장 번호와 함께 보낼 때 서버가 확인한다.
 */
export default function StudentScanPage() {
  const router = useRouter();
  const startStudentSession = useSessionStore((state) => state.startStudentSession);
  useVoiceOnMount('qr_guide');

  return (
    <>
      <PageHeader title="택배 회수" backHref="/" />
      <ScanScreen
        title="앱에서 내 수령 QR을 보여 주세요"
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
        isPending={false}
        onScan={(qrToken) => {
          startStudentSession(qrToken);
          router.push('/student/claim');
        }}
      />
    </>
  );
}
