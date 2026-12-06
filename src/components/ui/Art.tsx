/** Original SVG illustrations used for hero, editorial badges, empty states and the affiliate click-flow. */
export function DiscoveryArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 420" className={className} role="img" aria-label="Illustration of products being discovered under a warm light">
      <defs>
        <radialGradient id="g1" cx="50%" cy="38%" r="55%">
          <stop offset="0" stopColor="#f0a30a" stopOpacity=".58" />
          <stop offset="0.65" stopColor="#e4572e" stopOpacity=".14" />
          <stop offset="1" stopColor="#f0a30a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="g2" x1="0" x2="1">
          <stop offset="0" stopColor="#e4572e" />
          <stop offset="1" stopColor="#f0a30a" />
        </linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0a30a" stopOpacity=".32" />
          <stop offset="1" stopColor="#f0a30a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Warm spotlight halo & orbital ring */}
      <circle cx="240" cy="175" r="195" fill="url(#g1)" className="glow" style={{ transformOrigin: "240px 175px" }} />
      <circle
        cx="240"
        cy="205"
        r="168"
        fill="none"
        stroke="#c77d00"
        strokeWidth="1.2"
        strokeDasharray="5 8"
        opacity=".35"
        className="orbit-slow"
        style={{ transformOrigin: "240px 205px" }}
      />
      <path d="M195 30 L285 30 L345 215 L135 215 Z" fill="url(#beam)" opacity=".55" />

      {/* Main editorial product card */}
      <g className="floaty">
        <rect x="148" y="114" width="184" height="208" rx="28" fill="#15110e" />
        <rect x="166" y="132" width="148" height="96" rx="16" fill="#faf7f2" />
        <path d="M190 198a50 50 0 0 1 100 0" fill="url(#g2)" />
        <path d="M184 198h112" stroke="#15110e" strokeWidth="5" strokeLinecap="round" />
        <rect x="166" y="246" width="92" height="10" rx="5" fill="#faf7f2" opacity=".92" />
        <rect x="166" y="266" width="60" height="10" rx="5" fill="#faf7f2" opacity=".45" />
        <rect x="166" y="286" width="40" height="7" rx="3.5" fill="#f0a30a" opacity=".75" />
        <circle cx="290" cy="276" r="19" fill="#f0a30a" />
        <path d="M283 276l5 5 9-10" stroke="#15110e" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Left sage home-goods badge */}
      <g style={{ animation: "floaty 7s ease-in-out infinite", animationDelay: "-2s" }}>
        <rect x="46" y="206" width="86" height="86" rx="24" fill="#3f6b5a" />
        <path d="M71 260c0-14 8-26 18-26s18 12 18 26" fill="none" stroke="#faf7f2" strokeWidth="5" strokeLinecap="round" />
        <circle cx="89" cy="226" r="4" fill="#f0a30a" />
      </g>

      {/* Right ember quick-add / curated badge */}
      <g style={{ animation: "floaty 8s ease-in-out infinite", animationDelay: "-4s" }}>
        <rect x="350" y="92" width="82" height="82" rx="41" fill="#e4572e" />
        <path d="M377 133h28M391 119v28" stroke="#faf7f2" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* Sparkle stars */}
      <g fill="#f0a30a">
        <path d="M108 98l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" className="sparkle-pulse" />
        <path d="M402 258l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" className="sparkle-pulse" style={{ animationDelay: "-1.5s" }} />
        <circle cx="300" cy="56" r="4" />
        <circle cx="96" cy="322" r="3.5" opacity=".7" />
      </g>
    </svg>
  );
}

export function SparkleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.5L14.3 9.7L21.5 12L14.3 14.3L12 21.5L9.7 14.3L2.5 12L9.7 9.7L12 2.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function VerifiedSealSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#f0a30a" fillOpacity=".18" stroke="#c77d00" strokeWidth="1.5" />
      <path d="M11 16.5l3.2 3.2 6.8-7" stroke="#15110e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="80" cy="64" r="44" fill="#f2ede4" />
      <rect x="48" y="40" width="64" height="52" rx="12" fill="#fff" stroke="#e4ddd1" strokeWidth="2" />
      <path d="M60 78a20 20 0 0 1 40 0" fill="#f0a30a" opacity=".9" />
      <path d="M56 78h48" stroke="#15110e" strokeWidth="3" strokeLinecap="round" />
      <path d="M80 30v6M60 36l3 4M100 36l-3 4" stroke="#f0a30a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ClickFlowArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 120" className={className} role="img" aria-label="How LUMI works: you discover, click through to the retailer, and the retailer handles the purchase">
      {[["LUMI", 20, "#15110e", "#faf7f2"], ["Retailer", 380, "#faf7f2", "#15110e"]].map(([l, x, f, c]) => (
        <g key={l as string}>
          <rect x={x as number} y="30" width="120" height="60" rx="16" fill={f as string} stroke="#15110e" strokeWidth="2" />
          <text x={(x as number) + 60} y="66" textAnchor="middle" fontSize="16" fontWeight="600" fill={c as string}>{l}</text>
        </g>
      ))}
      <path d="M145 60H375" stroke="#c77d00" strokeWidth="3" fill="none" className="flow-line" strokeLinecap="round" />
      <path d="M368 52l10 8-10 8" stroke="#c77d00" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="260" cy="60" r="5" fill="#f0a30a" className="sparkle-pulse" />
      <text x="260" y="42" textAnchor="middle" fontSize="12" fill="#4a423b">affiliate link</text>
    </svg>
  );
}
