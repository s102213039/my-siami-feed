export function HomeMark() {
  return (
    <svg
      className="home-mark mx-auto mb-6 h-24 w-full max-w-xl text-ink"
      viewBox="0 0 640 140"
      fill="none"
      role="img"
      aria-label="Siami Feed 主視覺"
    >
      <title>節點與上升曲線</title>
      <g className="home-mark-drift">
        <circle cx="88" cy="70" r="22" stroke="var(--cat-ai, currentColor)" strokeWidth="2" />
        <circle cx="150" cy="46" r="10" stroke="currentColor" strokeWidth="2" />
        <circle cx="168" cy="96" r="8" stroke="var(--accent, currentColor)" strokeWidth="2" />
        <path d="M108 62 L142 50 M106 82 L162 94" stroke="var(--muted, currentColor)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path
        className="home-mark-dash"
        d="M210 96 C280 96 300 40 370 48 C450 58 470 28 560 24"
        stroke="var(--accent, currentColor)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="560" cy="24" r="4" fill="var(--accent, currentColor)" />
      <rect x="430" y="70" width="150" height="48" rx="12" stroke="currentColor" strokeWidth="2" />
      <path d="M448 88 H540 M448 102 H510" stroke="var(--muted, currentColor)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
