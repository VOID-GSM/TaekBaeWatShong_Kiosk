import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function StudentScanPage() {
  return (
    <>
      <PageHeader title="학생 QR 인식" backHref="/" />
      <PagePlaceholder description="앱의 내 QR 코드를 카메라에 보여 주세요" />
    </>
  );
}
