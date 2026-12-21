'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { claimParcels, getClaimableParcels } from '@/api/kiosk';
import { Button, ButtonLink } from '@/components/Button';
import { ResultModal } from '@/components/ResultModal';
import { ShelfMap } from '@/components/ShelfMap';
import { Spinner } from '@/components/Spinner';
import { toErrorCopy } from '@/lib/errorMessage';
import { formatArrival, maskInvoice } from '@/lib/format';
import type { ClaimableParcel } from '@/types/api';

type ClaimListProps = { studentName: string };

export function ClaimList({ studentName }: ClaimListProps) {
  const router = useRouter();
  // 처음에는 모두 선택된 상태로 두고, 뺀 것만 기억한다.
  const [excluded, setExcluded] = useState<Set<number>>(new Set());

  const parcelsQuery = useQuery({
    queryKey: ['claimable-parcels'],
    queryFn: ({ signal }) => getClaimableParcels(signal),
  });
  const claim = useMutation({ mutationFn: claimParcels });

  const parcels = parcelsQuery.data?.parcels ?? [];
  const selected = parcels.filter((parcel) => !excluded.has(parcel.parcelId));
  const selectedZones = [...new Set(selected.map((parcel) => parcel.zone))].sort();

  const toggle = (parcelId: number) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(parcelId)) next.delete(parcelId);
      else next.add(parcelId);
      return next;
    });

  if (parcelsQuery.isPending) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8">
        <Spinner className="size-20" />
        <p className="text-3xl font-bold">{studentName} 님의 택배를 찾고 있어요</p>
      </main>
    );
  }

  if (parcelsQuery.isError) {
    const copy = toErrorCopy(parcelsQuery.error);
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <h2 className="font-display text-6xl">{copy.title}</h2>
        <p className="text-ink-secondary text-3xl">{copy.description}</p>
        <Button size="lg" onClick={() => parcelsQuery.refetch()}>
          다시 불러오기
        </Button>
      </main>
    );
  }

  if (parcels.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <h2 className="font-display text-6xl">{studentName} 님, 찾아갈 택배가 없어요</h2>
        <p className="text-ink-secondary text-3xl leading-snug">
          택배가 도착하면 앱 알림으로 알려 드려요.
        </p>
        <ButtonLink href="/" size="lg" variant="dark">
          처음으로
        </ButtonLink>
      </main>
    );
  }

  const claimError = claim.error && toErrorCopy(claim.error);

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[1.1fr_1fr] gap-12 px-14 py-10 portrait:grid-cols-1 portrait:grid-rows-[auto_1fr]">
      <section className="flex min-h-0 flex-col gap-6">
        <h2 className="font-display text-6xl leading-tight">
          {studentName} 님, 찾아갈 택배가 {parcels.length}개 있어요
        </h2>
        <ul className="-mr-4 flex min-h-0 flex-col gap-4 overflow-y-auto pr-4 portrait:max-h-[36rem]">
          {parcels.map((parcel) => (
            <ParcelRow
              key={parcel.parcelId}
              parcel={parcel}
              checked={!excluded.has(parcel.parcelId)}
              onToggle={() => toggle(parcel.parcelId)}
            />
          ))}
        </ul>
      </section>

      <section className="flex min-h-0 flex-col gap-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-3xl font-bold">택배 위치</h3>
          <p className="text-ink-secondary text-2xl">
            {selectedZones.length > 0 ? `${selectedZones.join(', ')}칸` : '고른 택배가 없어요'}
          </p>
        </div>
        <div className="min-h-0 flex-1">
          <ShelfMap mode="highlight" highlight={selectedZones} />
        </div>
        <Button
          size="xl"
          variant="dark"
          fullWidth
          disabled={selected.length === 0 || claim.isPending}
          onClick={() => claim.mutate({ parcelIds: selected.map((parcel) => parcel.parcelId) })}
        >
          {claim.isPending ? '처리하고 있어요' : `${selected.length}개 가져가기`}
        </Button>
      </section>

      {claim.isSuccess && (
        <ResultModal
          type="success"
          title="회수 처리를 마쳤어요"
          description={`${selectedZones.join(', ')}칸에서 택배 ${selected.length}개를 꺼내 가세요.`}
          actionLabel="처음으로"
          autoCloseSeconds={10}
          onAction={() => router.replace('/')}
        />
      )}
      {claimError && (
        <ResultModal
          type="error"
          title={claimError.title}
          description={claimError.description}
          actionLabel="다시 시도하기"
          onAction={() => {
            claim.reset();
            parcelsQuery.refetch();
          }}
        />
      )}
    </main>
  );
}

type ParcelRowProps = { parcel: ClaimableParcel; checked: boolean; onToggle: () => void };

function ParcelRow({ parcel, checked, onToggle }: ParcelRowProps) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onToggle}
        className={`flex w-full items-center gap-6 rounded-3xl border-4 p-6 text-left transition-colors ${
          checked ? 'border-brand-strong bg-brand-soft' : 'border-line bg-white'
        }`}
      >
        <span
          aria-hidden
          className={`flex size-12 shrink-0 items-center justify-center rounded-xl border-4 text-3xl font-black ${
            checked ? 'border-ink bg-ink text-white' : 'border-line-strong'
          }`}
        >
          {checked && '✓'}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-3xl font-bold">{parcel.alias}</span>
          <span className="text-ink-secondary text-xl tabular-nums">
            {parcel.deliveryCompany} {maskInvoice(parcel.invoiceNumber)} ・{' '}
            {formatArrival(parcel.arrivedAt)} 도착
          </span>
        </span>
        <span className="font-display bg-dark flex size-20 shrink-0 items-center justify-center rounded-2xl text-5xl text-white">
          {parcel.zone}
        </span>
      </button>
    </li>
  );
}
