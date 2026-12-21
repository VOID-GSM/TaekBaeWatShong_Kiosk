'use client';

import { PageHeader } from '@/components/PageHeader';
import { RequireSession } from '@/components/RequireSession';

import { ClaimList } from './_components/ClaimList';

export default function StudentClaimPage() {
  return (
    <>
      <PageHeader title="택배 회수" />
      <RequireSession role="student" redirectTo="/student/scan">
        {({ student, token }) => <ClaimList key={token} studentName={student.name} />}
      </RequireSession>
    </>
  );
}
