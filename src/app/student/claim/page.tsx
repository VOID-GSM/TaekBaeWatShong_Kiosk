'use client';

import { PageHeader } from '@/components/PageHeader';
import { PagePlaceholder } from '@/components/PagePlaceholder';
import { RequireSession } from '@/components/RequireSession';

export default function StudentClaimPage() {
  return (
    <>
      <PageHeader title="택배 회수" backHref="/student/scan" />
      <RequireSession role="student" redirectTo="/student/scan">
        {({ student }) => (
          <PagePlaceholder
            description={`${student.name} 님, 도착한 택배를 골라 회수하는 화면입니다`}
          />
        )}
      </RequireSession>
    </>
  );
}
