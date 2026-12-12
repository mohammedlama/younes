export function FilmStripDefs() {
  return (
    <svg
      style={{ width: 0, height: 0, position: 'absolute' }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id="film-hole-mask">
          <rect width="100" height="80" fill="white" />
          <rect x="5" y="5" width="10" height="15" fill="black" rx="2" />
          <rect x="5" y="25" width="10" height="15" fill="black" rx="2" />
          <rect x="5" y="45" width="10" height="15" fill="black" rx="2" />
          <rect x="5" y="65" width="10" height="15" fill="black" rx="2" />
          <rect x="85" y="5" width="10" height="15" fill="black" rx="2" />
          <rect x="85" y="25" width="10" height="15" fill="black" rx="2" />
          <rect x="85" y="45" width="10" height="15" fill="black" rx="2" />
          <rect x="85" y="65" width="10" height="15" fill="black" rx="2" />
        </mask>
        <pattern id="film-pattern" width="100" height="80" patternUnits="userSpaceOnUse">
          <rect width="100" height="80" fill="#3A1412" mask="url(#film-hole-mask)" />
          <rect x="22" y="5" width="56" height="70" fill="#180706" rx="3" />
        </pattern>
        <pattern
          id="film-pattern-negative"
          width="100"
          height="80"
          patternUnits="userSpaceOnUse"
        >
          <rect width="100" height="80" fill="#8C3A21" mask="url(#film-hole-mask)" />
          <rect x="22" y="5" width="56" height="70" fill="#3A1208" rx="3" />
          <text
            x="50"
            y="45"
            fontFamily="monospace"
            fontSize="10"
            fill="#D38A4F"
            textAnchor="middle"
            transform="rotate(-90 50 40)"
            opacity="0.5"
          >
            35MM
          </text>
        </pattern>
      </defs>
    </svg>
  );
}
