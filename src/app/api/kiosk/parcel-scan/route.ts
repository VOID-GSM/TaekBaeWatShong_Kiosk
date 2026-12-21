import { z } from 'zod';

import { badRequest, proxyToBackend } from '@/server/proxy';

const schema = z.object({
  invoiceNumber: z.string().trim().min(1),
  claimerQrToken: z.string().trim().min(1),
});

/** 운송장 스캔으로 수령 처리 → PATCH /parcel/kiosk/scan */
export async function PATCH(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('운송장 번호나 수령 QR 값이 올바르지 않습니다.');
  return proxyToBackend('/parcel/kiosk/scan', { method: 'PATCH', body: parsed.data });
}
