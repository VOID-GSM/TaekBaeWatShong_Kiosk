import { z } from 'zod';

import { badRequest, proxyToBackend, sessionTokenOf } from '@/server/proxy';

const schema = z.object({
  invoiceNumber: z.string().trim().min(1),
});

/** 수령자 세션으로 꺼낸 택배의 운송장 바코드를 찍어 회수 → PATCH /parcel/kiosk/claim/scan */
export async function PATCH(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('운송장 번호가 올바르지 않습니다.');
  return proxyToBackend('/parcel/kiosk/claim/scan', {
    method: 'PATCH',
    body: parsed.data,
    sessionToken: sessionTokenOf(request),
  });
}
