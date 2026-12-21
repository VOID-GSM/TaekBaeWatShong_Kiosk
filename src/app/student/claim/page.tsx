'use client';

import { PageHeader } from '@/components/PageHeader';
import { RequireSession } from '@/components/RequireSession';

import { ClaimForm } from './_components/ClaimForm';

export default function StudentClaimPage() {
  return (
    <>
      <PageHeader title="택배 회수" />
      <RequireSession role="student" redirectTo="/student/scan">
        {({ claimerQrToken }) => <ClaimForm key={claimerQrToken} claimerQrToken={claimerQrToken} />}
      </RequireSession>
    </>
  );
}
