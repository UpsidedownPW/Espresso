// The espresso-cup-and-wires brand mark — same artwork as public/favicon.svg,
// inlined so it can be used as a React component (colors/gradients baked in,
// not a currentColor icon like the lucide glyphs it replaces).
export function EspressoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="espresso-mark-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5c4030" />
          <stop offset="1" stopColor="#2a170f" />
        </linearGradient>
        <radialGradient id="espresso-mark-sheen" cx="0.3" cy="0.18" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="espresso-mark-dot-blue" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#8fc0ff" />
          <stop offset="1" stopColor="#3b7de0" />
        </radialGradient>
        <radialGradient id="espresso-mark-dot-orange" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffd28f" />
          <stop offset="1" stopColor="#f2921c" />
        </radialGradient>
        <radialGradient id="espresso-mark-dot-purple" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#c9a8ff" />
          <stop offset="1" stopColor="#8b4fe0" />
        </radialGradient>
        <linearGradient id="espresso-mark-cup" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eee4da" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="14" fill="url(#espresso-mark-bg)" />
      <rect width="64" height="64" rx="14" fill="url(#espresso-mark-sheen)" />

      <ellipse cx="32" cy="51.5" rx="13.5" ry="2.2" fill="#000000" opacity="0.28" />

      <path d="M30.5,28.5 C27,24 23,22 19.5,17.5" fill="none" stroke="#e9d9c8" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M32,28 C32,22.5 32,17 32,10.5" fill="none" stroke="#e9d9c8" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M33.5,28.5 C37,24 41,22 44.5,17.5" fill="none" stroke="#e9d9c8" strokeWidth="1.8" strokeLinecap="round" />

      <circle cx="19.5" cy="15.3" r="3.6" fill="url(#espresso-mark-dot-blue)" />
      <circle cx="32" cy="8.3" r="3.6" fill="url(#espresso-mark-dot-orange)" />
      <circle cx="44.5" cy="15.3" r="3.6" fill="url(#espresso-mark-dot-purple)" />

      <path d="M46,35 C53,35 53,46 46,46" fill="none" stroke="url(#espresso-mark-cup)" strokeWidth="4" strokeLinecap="round" />

      <path d="M19,32 A13,3.4 0 0 1 45,32 C45,44.5 39,50.5 32,50.5 C25,50.5 19,44.5 19,32 Z" fill="url(#espresso-mark-cup)" />

      <ellipse cx="32" cy="32" rx="11.6" ry="2.5" fill="#432712" />
      <ellipse cx="32" cy="31.3" rx="11.6" ry="2.1" fill="#5a3418" />
    </svg>
  )
}
