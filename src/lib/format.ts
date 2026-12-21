/** 키오스크 화면은 여러 사람이 볼 수 있으므로 운송장 번호는 뒤 4자리만 보여 준다. */
export function maskInvoice(invoiceNumber: string) {
  return `•••• ${invoiceNumber.slice(-4)}`;
}

/** 운송장 번호를 4자리씩 띄어 읽기 쉽게 만든다. */
export function groupDigits(value: string) {
  return value.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** "오늘 14:20", "어제 09:05", "3일 전" */
export function formatArrival(iso: string, now = new Date()) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

  if (days <= 0) return `오늘 ${time}`;
  if (days === 1) return `어제 ${time}`;
  return `${days}일 전`;
}
