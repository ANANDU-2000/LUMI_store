/** Original SVG illustrations used for hero, empty states and the affiliate click-flow. */
export function DiscoveryArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 420" className={className} role="img" aria-label="Illustration of products being discovered under a warm light">
      <defs>
        <radialGradient id="g1" cx="50%" cy="38%" r="55%"><stop offset="0" stopColor="#f0a30a" stopOpacity=".55" /><stop offset="1" stopColor="#f0a30a" stopOpacity="0" /></radialGradient>
        <linearGradient id="g2" x1="0" x2="1"><stop offset="0" stopColor="#e4572e" /><stop offset="1" stopColor="#f0a30a" /></linearGradient>
      </defs>
      <circle cx="240" cy="170" r="190" fill="url(#g1)" className="glow" style={{ transformOrigin: "240px 170px" }} />
      <g className="floaty">
        <rect x="150" y="120" width="180" height="200" rx="26" fill="#15110e" />
        <rect x="168" y="138" width="144" height="92" rx="16" fill="#faf7f2" />
        <path d="M190 200a50 50 0 0 1 100 0" fill="url(#g2)" />
        <path d="M184 200h112" stroke="#15110e" strokeWidth="5" strokeLinecap="round" />
        <rect x="168" y="246" width="88" height="10" rx="5" fill="#faf7f2" opacity=".9" />
        <rect x="168" y="266" width="58" height="10" rx="5" fill="#faf7f2" opacity=".45" />
        <circle cx="290" cy="276" r="18" fill="#f0a30a" />
        <path d="M283 276l5 5 9-10" stroke="#15110e" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g style={{ animation: "floaty 7s ease-in-out infinite", animationDelay: "-2s" }}>
        <rect x="52" y="210" width="84" height="84" rx="22" fill="#3f6b5a" />
        <path d="M76 262c0-14 8-26 18-26s18 12 18 26" fill="none" stroke="#faf7f2" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g style={{ animation: "floaty 8s ease-in-out infinite", animationDelay: "-4s" }}>
        <rect x="350" y="96" width="80" height="80" rx="40" fill="#e4572e" />
        <path d="M376 136h28M390 122v28" stroke="#faf7f2" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g fill="#f0a30a"><circle cx="110" cy="110" r="5" /><circle cx="400" cy="270" r="6" /><circle cx="300" cy="60" r="4" /></g>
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
        <g key={l as string}><rect x={x as number} y="30" width="120" height="60" rx="16" fill={f as string} stroke="#15110e" strokeWidth="2" />
        <text x={(x as number) + 60} y="66" textAnchor="middle" fontSize="16" fontWeight="600" fill={c as string}>{l}</text></g>
      ))}
      <path d="M145 60H375" stroke="#c77d00" strokeWidth="3" fill="none" className="flow-line" strokeLinecap="round" />
      <path d="M368 52l10 8-10 8" stroke="#c77d00" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="260" y="44" textAnchor="middle" fontSize="12" fill="#4a423b">affiliate link</text>
    </svg>
  );
}
