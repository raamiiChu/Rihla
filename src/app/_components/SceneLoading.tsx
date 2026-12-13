"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Shown while the Scene chunk loads: a ring drawn over and over, the journey's
 * one line closing on itself. Its look only: the real loading screen will
 * cover the shader warm-up too and draw the ring to the actual progress.
 * With reduced motion the ring stays whole.
 */
const SceneLoading = () => {
  const t = useTranslations("home");
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      {/* Turned so the ring starts drawing from the top. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="size-24 -rotate-90 text-gold"
      >
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.15}
        />
        <motion.circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth={1.5}
          initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
          animate={prefersReducedMotion ? undefined : { pathLength: 1 }}
          transition={{
            duration: 2.4,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
            repeatType: "reverse",
          }}
        />
      </svg>

      <p lang="en" className="text-4xl italic">
        Rihla
      </p>
      <p role="status" className="text-sm text-muted-foreground">
        {t("loading")}
      </p>
    </div>
  );
};

export default SceneLoading;
