import { z } from 'zod';

import { badRequest, proxyToBackend } from '@/server/proxy';

const schema = z.object({
  invoiceNumber: z.string().trim().min(1),
  zone: z.enum(['A', 'B', 'C', 'D', 'E', 'F']).optional(),
  claimerQrToken: z.string().trim().min(1).optional(),
});

/** 운송장 스캔 (도착 처리 또는 수령 처리) → PATCH /parcel/kiosk/scan */
export async function PATCH(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('운송장 번호나 보관 구역 값이 올바르지 않습니다.');
  return proxyToBackend('/parcel/kiosk/scan', { method: 'PATCH', body: parsed.data });
}
