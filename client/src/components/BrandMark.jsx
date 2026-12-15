export default function BrandMark({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="9" height="18" rx="2" fill="var(--text-primary)" />
      <rect x="13" y="5.5" width="9" height="13" rx="2" fill="var(--accent-default)" />
    </svg>
  );
}
