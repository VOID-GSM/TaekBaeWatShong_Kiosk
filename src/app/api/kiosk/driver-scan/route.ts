import { z } from 'zod';

import { badRequest, proxyToBackend } from '@/server/proxy';

const schema = z.object({ qrToken: z.string().trim().min(1) });

/** 기사 QR 확인 → POST /qr/scan */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('QR 값이 비어 있습니다.');
  return proxyToBackend('/qr/scan', { method: 'POST', body: parsed.data });
}
