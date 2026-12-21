import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function DriverRegisterPage() {
  return (
    <>
      <PageHeader title="택배 등록" backHref="/driver/scan" />
      <PagePlaceholder description="운송장 번호를 스캔하고 보관 구역을 선택하는 화면입니다" />
    </>
  );
}
