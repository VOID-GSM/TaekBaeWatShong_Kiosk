'use client';

import { PageHeader } from '@/components/PageHeader';
import { RequireSession } from '@/components/RequireSession';
import { useSessionStore } from '@/stores/session';

import { RegisterForm } from './_components/RegisterForm';

export default function DriverRegisterPage() {
  const session = useSessionStore((state) => state.session);
  const driver = session?.role === 'driver' ? session.driver : null;

  return (
    <>
      <PageHeader
        title="택배 등록"
        homeLabel="등록 끝내기"
        subtitle={driver && `${driver.deliveryCompany} ${driver.driverName} 기사님`}
      />
      <RequireSession role="driver" redirectTo="/driver/scan">
        {() => <RegisterForm />}
      </RequireSession>
    </>
  );
}
