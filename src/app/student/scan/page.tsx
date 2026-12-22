'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { ScanScreen } from '@/components/ScanScreen';
import { useVoiceOnMount } from '@/hooks/useVoiceOnMount';
import { useSessionStore } from '@/stores/session';

/** 수령 QR 값은 UUID 다. 운송장 바코드를 여기서 찍어도 QR 로 착각하지 않게 모양을 확인한다. */
const QR_TOKEN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * 학생 수령 QR 인식. QR 로 택배를 가져가는 학생이 누구인지 확인한다.
 * 서버에 QR 만 확인하는 API 가 없어서 여기서는 QR 값만 기억하고,
 * 다음 화면에서 운송장 번호와 함께 보낼 때 서버가 확인한다.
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
        isPending={false}
        onScan={(qrToken) => {
          if (!QR_TOKEN.test(qrToken)) return setIsWrongCode(true);
          startStudentSession(qrToken);
          router.push('/student/claim');
        }}
      />
    </>
  );
}
