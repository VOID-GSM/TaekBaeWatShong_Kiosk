/** 앞에서 쓰던 쪽이 카메라를 다 닫으면 풀리는 약속 */
let released: Promise<void> = Promise.resolve();

/**
 * 카메라를 한 번에 하나만 열게 차례를 받는다.
 * previous 를 기다린 뒤 열고, 카메라를 완전히 닫은 다음 release 를 부른다.
 */
export function reserveCamera() {
  const previous = released;
  let release!: () => void;
  released = new Promise((resolve) => (release = resolve));
  return { previous, release };
}
