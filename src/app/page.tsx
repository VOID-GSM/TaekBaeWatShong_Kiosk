import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col gap-12 px-16 pt-14 pb-16">
      <header className="flex items-center gap-6">
        <Image src="/logo.png" alt="" width={96} height={96} priority className="rounded-3xl" />
        <div>
          <h1 className="font-display text-6xl">택배왔숑</h1>
          <p className="text-ink-secondary mt-1 text-2xl">할 일을 골라 주세요</p>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-2 gap-10 portrait:grid-cols-1">
        <Link
          href="/driver/scan"
          className="bg-brand active:bg-brand-strong flex flex-col justify-between rounded-[3rem] p-14 transition-colors"
        >
          <span className="text-3xl font-bold">택배 기사님</span>
          <span>
            <span className="font-display block text-[7rem] leading-none">택배 등록</span>
            <span className="mt-6 block text-3xl font-medium">QR 카드를 찍고 택배를 맡겨요</span>
          </span>
        </Link>

        <Link
          href="/student/scan"
          className="bg-dark flex flex-col justify-between rounded-[3rem] p-14 text-white transition-colors active:bg-black"
        >
          <span className="text-line-strong text-3xl font-bold">학생</span>
          <span>
            <span className="font-display block text-[7rem] leading-none">택배 회수</span>
            <span className="text-line-strong mt-6 block text-3xl font-medium">
              앱의 내 QR을 찍고 택배를 찾아가요
            </span>
          </span>
        </Link>
      </div>
    </main>
  );
}
