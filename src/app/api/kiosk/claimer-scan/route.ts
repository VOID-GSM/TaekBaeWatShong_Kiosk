import { z } from 'zod';

import { prepareGreeting } from '@/server/greetings';
import { badRequest, proxyToBackend } from '@/server/proxy';

const schema = z.object({
  qrToken: z.string().trim().min(1),
});

const claimerSchema = z.object({ claimer: z.object({ name: z.string() }) }).loose();

/**
 * 수령 QR 확인 → POST /parcel/kiosk/claimer/scan. QR 은 이 요청에서 폐기되고 사람 세션이 열린다.
 * 확인되면 그 사람의 이름을 넣은 인사 음성을 만들기 시작하고, 꺼내 갈 id 를 greetingId 로 붙여 준다.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('수령 QR 값이 올바르지 않습니다.');
  return proxyToBackend('/parcel/kiosk/claimer/scan', {
    method: 'POST',
    body: parsed.data,
    transform: (data) => {
      const scanned = claimerSchema.safeParse(data);
      if (!scanned.success) return data;
      return { ...scanned.data, greetingId: prepareGreeting(scanned.data.claimer.name) };
    },
  });
}
