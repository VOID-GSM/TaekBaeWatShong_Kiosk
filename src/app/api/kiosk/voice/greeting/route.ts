import { z } from 'zod';

import { getGreeting } from '@/server/greetings';
import { badRequest } from '@/server/proxy';

const schema = z.object({
  greetingId: z.uuid(),
});

/**
 * 수령 QR 확인 때 만들기 시작한 인사 음성(mp3)을 준다. 아직 만드는 중이면 끝날 때까지 기다린다.
 * 없거나 만료됐으면 404, 만들지 못했으면 502 — 브라우저는 이름 없는 안내를 튼다.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('인사 음성 id 가 올바르지 않습니다.');

  try {
    const audio = await getGreeting(parsed.data.greetingId);
    if (!audio) return Response.json({ message: '인사 음성이 없습니다.' }, { status: 404 });
    return new Response(audio, {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    });
  } catch {
    // 실패 원인은 만들기 시작할 때(prepareGreeting) 이미 로그로 남겼다.
    return Response.json({ message: '인사 음성을 만들지 못했습니다.' }, { status: 502 });
  }
}
