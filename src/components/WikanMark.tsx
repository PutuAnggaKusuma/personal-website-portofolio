interface WikanMarkProps {
  tone?: "dark" | "light";
  size?: number;
  className?: string;
}

export default function WikanMark({
  tone = "dark",
  size = 28,
  className = "",
}: WikanMarkProps) {
  const bg = tone === "dark" ? "#111111" : "#FFFFFF";
  const fg = tone === "dark" ? "#FFFFFF" : "#111111";
  const gradId = `wikan-tail-${tone}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="40"
          y1="20"
          x2="48"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={fg} />
          <stop offset="100%" stopColor={fg} stopOpacity="0.32" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={bg} />
      <path
        d="M15.5 20.5L22.5 44L32 25.5L41.5 44"
        stroke={fg}
        strokeWidth="3.8"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M41.5 44L48.5 20.5"
        stroke={`url(#${gradId})`}
        strokeWidth="3.8"
        strokeLinecap="square"
      />
    </svg>
  );
}
