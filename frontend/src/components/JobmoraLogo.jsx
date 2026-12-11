export default function JobmoraLogo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="jmInlineBrandBg"
          x1="4"
          y1="4"
          x2="60"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="82%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
        <linearGradient
          id="jmInlineGlow"
          x1="12"
          y1="6"
          x2="44"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="17" fill="url(#jmInlineBrandBg)" />
      <rect x="3" y="3" width="58" height="58" rx="16" stroke="url(#jmInlineGlow)" strokeWidth="2" />

      <path
        d="M21.5 13.5L23.4 18.6L28.5 20.5L23.4 22.4L21.5 27.5L19.6 22.4L14.5 20.5L19.6 18.6L21.5 13.5Z"
        fill="#FFFFFF"
      />

      <path
        d="M17.5 36.5C17.5 44.5 25.5 49 32.2 43.2L46.5 19.5"
        stroke="#FFFFFF"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M34.5 19H47V31.5"
        stroke="#FFFFFF"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
