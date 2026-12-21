import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function DriverScanPage() {
  return (
    <>
      <PageHeader title="기사님 QR 인식" backHref="/" />
      <PagePlaceholder description="택배 기사님 QR 코드를 카메라에 보여 주세요" />
    </>
  );
}
