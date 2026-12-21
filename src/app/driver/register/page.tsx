'use client';

import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';
import { RequireSession } from '@/components/RequireSession';

export default function DriverRegisterPage() {
  return (
    <>
      <PageHeader title="택배 등록" backHref="/driver/scan" />
      <RequireSession role="driver" redirectTo="/driver/scan">
        {({ driver }) => (
          <PagePlaceholder
            description={`${driver.deliveryCompany} ${driver.driverName} 기사님, 운송장 번호를 스캔하고 보관 구역을 선택하는 화면입니다`}
          />
        )}
      </RequireSession>
    </>
  );
}
