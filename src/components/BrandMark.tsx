interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 40 }: BrandMarkProps): JSX.Element {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22.25" fill="#0f2a37" stroke="#d5aa68" strokeWidth="1.1" />
      <circle cx="24" cy="24" r="17.5" stroke="#d5aa68" strokeOpacity="0.35" strokeWidth="0.7" strokeDasharray="1.2 3" />
      <path d="M24 5.5L26.6 21.4L42.5 24L26.6 26.6L24 42.5L21.4 26.6L5.5 24L21.4 21.4L24 5.5Z" fill="#e4bd80" />
      <path d="M24 11.5L25 23L36.5 24L25 25L24 36.5L23 25L11.5 24L23 23L24 11.5Z" fill="#102b38" />
      <path d="M24 17.4L25.2 22.8L30.6 24L25.2 25.2L24 30.6L22.8 25.2L17.4 24L22.8 22.8L24 17.4Z" fill="#f4d6a3" />
      <circle cx="24" cy="24" r="2" fill="#0d2430" />
      <path d="M24 2V5M24 43V46M2 24H5M43 24H46" stroke="#d5aa68" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}
