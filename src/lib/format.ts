/** 키오스크 화면은 여러 사람이 볼 수 있으므로 운송장 번호는 뒤 4자리만 보여 준다. */
export function maskInvoice(invoiceNumber: string) {
  return `•••• ${invoiceNumber.slice(-4)}`;
}

/** 운송장 번호를 4자리씩 띄어 읽기 쉽게 만든다. */
export function groupDigits(value: string) {
  return value.replace(/(\d{4})(?=\d)/g, '$1 ');
}
