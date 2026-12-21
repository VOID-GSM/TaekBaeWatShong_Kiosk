'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

import { type KioskSession, type SessionRole, useSessionStore } from '@/stores/session';

import { Spinner } from './Spinner';

type RequireSessionProps<R extends SessionRole> = {
  role: R;
  /** 세션이 없을 때 보낼 경로 (보통 해당 QR 인식 화면) */
  redirectTo: string;
  children: (session: Extract<KioskSession, { role: R }>) => ReactNode;
};

/**
 * QR 인증을 거친 사람만 화면을 볼 수 있게 막는다.
 * 세션이 없거나 역할이 다르면(학생 세션으로 기사 화면 등) redirectTo 로 보낸다.
 *
 * @example
 * <RequireSession role="driver" redirectTo="/driver/scan">
 *   {(session) => <RegisterForm driver={session.driver} />}
 * </RequireSession>
 */
export function RequireSession<R extends SessionRole>({
  role,
  redirectTo,
  children,
}: RequireSessionProps<R>) {
  const router = useRouter();
  const session = useSessionStore((state) => state.session);
  const allowed = session?.role === role;

  useEffect(() => {
    if (!allowed) router.replace(redirectTo);
  }, [allowed, redirectTo, router]);

  if (!allowed) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    );
  }
  return children(session as Extract<KioskSession, { role: R }>);
}
