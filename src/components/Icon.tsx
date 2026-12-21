/** 앱(APP shared/assets)과 같은 22×22 선 아이콘. 색은 글자색(currentColor)을 따른다. */
const paths = {
  chevronLeft: <path d="M13.75 4.125L6.875 11L13.75 17.875" />,
  chevronRight: <path d="M8.25 4.125L15.125 11L8.25 17.875" />,
  scanBarcode: (
    <path d="M2.75 6.41667V4.58333C2.75 4.0971 2.94315 3.63079 3.28697 3.28697C3.63079 2.94315 4.0971 2.75 4.58333 2.75H6.41667M15.5833 2.75H17.4167C17.9029 2.75 18.3692 2.94315 18.713 3.28697C19.0568 3.63079 19.25 4.0971 19.25 4.58333V6.41667M19.25 15.5833V17.4167C19.25 17.9029 19.0568 18.3692 18.713 18.713C18.3692 19.0568 17.9029 19.25 17.4167 19.25H15.5833M6.41667 19.25H4.58333C4.0971 19.25 3.63079 19.0568 3.28697 18.713C2.94315 18.3692 2.75 17.9029 2.75 17.4167V15.5833M7.33333 6.41667V15.5833M11 6.41667V15.5833M14.6667 6.41667V15.5833" />
  ),
  check: <path d="M4.5 11.5L9 16L17.5 6.5" />,
  alert: (
    <>
      <path d="M11 6.5V12" />
      <path d="M11 15.5H11.01" />
    </>
  ),
  info: (
    <>
      <circle cx="11" cy="11" r="8.25" />
      <path d="M11 14.5V10.5M11 7.5H11.01" />
    </>
  ),
  backspace: (
    <>
      <path d="M19.25 4.58H7.33L1.83 11L7.33 17.42H19.25C19.74 17.42 20.2 17.22 20.55 16.88C20.89 16.53 21.08 16.07 21.08 15.58V6.42C21.08 5.93 20.89 5.47 20.55 5.12C20.2 4.78 19.74 4.58 19.25 4.58Z" />
      <path d="M16.5 8.25L11 13.75M11 8.25L16.5 13.75" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;

type IconProps = { name: IconName; className?: string; label?: string };

export function Icon({ name, className = 'size-5.5', label }: IconProps) {
  return (
    <svg
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {paths[name]}
    </svg>
  );
}
