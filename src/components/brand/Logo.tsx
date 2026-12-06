import { cn } from "@/lib/utils";

/** Original LUMI mark: a lamp-glow rising over a horizon line. */
export function LumiIcon({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const tile = tone === "light" ? "#15110e" : "#faf7f2";
  const base = tone === "light" ? "#faf7f2" : "#15110e";
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="LUMI">
      <rect width="48" height="48" rx="13" fill={tile} />
      <path d="M12 34h24" stroke={base} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15 34a9 9 0 0 1 18 0" fill="#f0a30a" />
      <g stroke="#f0a30a" strokeWidth="2.4" strokeLinecap="round">
        <path d="M24 12v4" />
        <path d="M13.5 17.5l2.8 2.8" />
        <path d="M34.5 17.5l-2.8 2.8" />
      </g>
    </svg>
  );
}

const LETTERS = ["M4 4V36H24", "M34 4V26a10 10 0 0 0 20 0V4", "M64 36V4L78 24L92 4V36", "M104 4V36"];

export function LumiWordmark({ className, tone = "light", animate = false }: { className?: string; tone?: "light" | "dark"; animate?: boolean }) {
  const stroke = tone === "light" ? "#15110e" : "#faf7f2";
  return (
    <svg viewBox="0 0 110 40" className={cn(animate && "logo-draw", className)} role="img" aria-label="LUMI">
      {LETTERS.map((d) => (
        <path key={d} d={d} fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

export function Logo({ tone = "light", animate = false, className }: { tone?: "light" | "dark"; animate?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LumiIcon tone={tone} className="h-8 w-8" />
      <LumiWordmark tone={tone} animate={animate} className="h-5 w-auto" />
    </span>
  );
}
