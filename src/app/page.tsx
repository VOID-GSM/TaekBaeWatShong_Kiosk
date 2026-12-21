import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="from-brand-soft to-app flex flex-1 flex-col items-center justify-center gap-16 bg-linear-to-b p-12">
      <div className="flex flex-col items-center gap-6">
        <Image
          src="/logo.png"
          alt="택배왔숑"
          width={160}
          height={160}
          priority
          className="rounded-4xl"
        />
        <p className="text-ink-secondary text-3xl font-medium">원하는 작업을 눌러 주세요</p>
      </div>

      <div className="grid w-full max-w-5xl grid-cols-2 gap-10">
        <Link
          href="/driver/scan"
          className="bg-brand active:bg-brand-strong flex aspect-square flex-col items-center justify-center gap-4 rounded-[2.5rem] shadow-sm transition-colors"
        >
          <span className="text-7xl" aria-hidden>
            📦
          </span>
          <span className="text-6xl font-black">택배 등록</span>
          <span className="text-ink-secondary text-2xl font-medium">택배 기사님</span>
        </Link>

        <Link
          href="/student/scan"
          className="bg-dark flex aspect-square flex-col items-center justify-center gap-4 rounded-[2.5rem] text-white shadow-sm transition-colors active:bg-black"
        >
          <span className="text-7xl" aria-hidden>
            🙋
          </span>
          <span className="text-6xl font-black">택배 회수</span>
          <span className="text-line-strong text-2xl font-medium">학생</span>
        </Link>
      </div>
    </main>
  );
}
