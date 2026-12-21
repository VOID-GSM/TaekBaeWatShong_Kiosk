import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function StudentClaimPage() {
  return (
    <>
      <PageHeader title="택배 회수" backHref="/student/scan" />
      <PagePlaceholder description="도착한 내 택배를 골라 회수하는 화면입니다" />
    </>
  );
}
