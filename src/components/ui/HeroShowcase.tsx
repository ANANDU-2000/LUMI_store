"use client";

import { motion, useReducedMotion } from "framer-motion";
import { DiscoveryArt, SparkleGlyph, VerifiedSealSvg } from "@/components/ui/Art";

/**
 * Interactive hero right-column stage combining the custom DiscoveryArt SVG
 * with floating Framer Motion editorial callout cards.
 */
export function HeroShowcase() {
  const reduce = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <DiscoveryArt className="mx-auto w-full" />
      </motion.div>

      {/* Top-left floating editorial callout */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -6, 0] }}
        transition={
          reduce
            ? { duration: 0.3 }
            : {
                opacity: { duration: 0.5, delay: 0.25 },
                y: { duration: 5.5, repeat: Infinity, ease: "easeInOut" },
              }
        }
        className="absolute left-0 top-6 hidden items-center gap-2.5 rounded-2xl border border-line bg-white/90 px-3.5 py-2.5 shadow-md backdrop-blur-md sm:flex"
      >
        <VerifiedSealSvg className="h-7 w-7 shrink-0" />
        <div className="leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-deep">Hand-vetted</p>
          <p className="text-xs font-medium text-ink">Trusted retailers only</p>
        </div>
      </motion.div>

      {/* Bottom-right floating discovery metric */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, 6, 0] }}
        transition={
          reduce
            ? { duration: 0.3 }
            : {
                opacity: { duration: 0.5, delay: 0.4 },
                y: { duration: 6.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 },
              }
        }
        className="absolute bottom-4 right-0 hidden items-center gap-2 rounded-2xl border border-ink/10 bg-ink px-4 py-2.5 text-paper shadow-lg sm:flex"
      >
        <SparkleGlyph className="h-4 w-4 text-amber" />
        <span className="text-xs font-medium">Direct checkout · Zero markup</span>
      </motion.div>
    </div>
  );
}
